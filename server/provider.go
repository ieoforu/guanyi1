package main

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"
)

type message struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}
type provider struct {
	client        *http.Client
	model, key    string
	input, output int64 // integer micro-yuan per token (round prices up)
}

const maxOutput = 3200
const defaultModel = "deepseek-flash"

func configureProvider() (provider, error) {
	if os.Getenv("GUANYI_AI") != "on" {
		return provider{}, nil
	}
	p := provider{client: &http.Client{Timeout: 110 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}, model: os.Getenv("DEEPSEEK_MODEL"), key: os.Getenv("DEEPSEEK_API_KEY")}
	if p.model == "" {
		p.model = defaultModel
	}
	p.input, _ = strconv.ParseInt(os.Getenv("INPUT_MICRO_CNY"), 10, 64)
	p.output, _ = strconv.ParseInt(os.Getenv("OUTPUT_MICRO_CNY"), 10, 64)
	if p.key == "" || p.input < 1 || p.input > 1000 || p.output < 1 || p.output > 1000 {
		return provider{}, errors.New("AI requires API key and conservative integer token prices")
	}
	return p, nil
}

var errStream = errors.New("incomplete model response")

// Retain the reservation on any ambiguous response, including interrupted streams.
func (p provider) generate(ctx context.Context, payload []byte, emit func(string) error) (int64, error) {
	req, e := http.NewRequestWithContext(ctx, "POST", "https://api.deepseek.com/chat/completions", bytes.NewReader(payload))
	if e != nil {
		return 0, e
	}
	req.Header.Set("Authorization", "Bearer "+p.key)
	req.Header.Set("Content-Type", "application/json")
	res, e := p.client.Do(req)
	if e != nil {
		return 0, e
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return 0, errStream
	}
	var cost int64
	var complete bool
	lines := bufio.NewScanner(io.LimitReader(res.Body, 4<<20))
	for lines.Scan() {
		if !strings.HasPrefix(lines.Text(), "data:") {
			continue
		}
		part := strings.TrimSpace(strings.TrimPrefix(lines.Text(), "data:"))
		if part == "[DONE]" {
			if cost > 0 && complete {
				return cost, nil
			}
			return 0, errStream
		}
		var frame struct {
			Choices []struct {
				Delta  message
				Finish string `json:"finish_reason"`
			}
			Usage *struct {
				Input  int64 `json:"prompt_tokens"`
				Output int64 `json:"completion_tokens"`
			}
		}
		if json.Unmarshal([]byte(part), &frame) != nil {
			return 0, errStream
		}
		if us := frame.Usage; us != nil {
			if us.Input <= 0 || us.Input > 1000000 || us.Output <= 0 || us.Output > 1000000 {
				return 0, errStream
			}
			cost = us.Input*p.input + us.Output*p.output
		}
		for _, x := range frame.Choices {
			if x.Finish == "stop" {
				complete = true
			}
			if x.Delta.Content != "" {
				if e = emit(x.Delta.Content); e != nil {
					return 0, e
				}
			}
		}
	}
	return 0, errStream
}
