package main

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
)

func TestFlashConfig(t *testing.T) {
	t.Setenv("GUANYI_AI", "off")
	t.Setenv("DEEPSEEK_API_KEY", "dummy")
	t.Setenv("DEEPSEEK_MODEL", "")
	t.Setenv("INPUT_MICRO_CNY", "2")
	t.Setenv("OUTPUT_MICRO_CNY", "4")
	if p, err := configureProvider(); err != nil || p.client != nil {
		t.Fatal("paid generation must remain opt-in")
	}
	t.Setenv("GUANYI_AI", "on")
	if p, err := configureProvider(); err != nil || p.model != "deepseek-flash" {
		t.Fatal("expected Flash default")
	}
	t.Setenv("OUTPUT_MICRO_CNY", "")
	if _, err := configureProvider(); err == nil {
		t.Fatal("missing price must block generation")
	}
}

func TestGuideScope(t *testing.T) {
	for header, expected := range map[string]string{
		"十二宫 · 本命单宫": "解读中心指定的宫位",
		"十二宫 · 本命格局": "命宫和身宫",
		"十二宫 · 大限":   "选定十年",
		"十二宫 · 流年":   "同一地支对齐",
		"十二宫":        "旧版摘要",
	} {
		for _, followUp := range []bool{false, true} {
			guide := readingGuide(header+"\nprivate text", followUp)
			if !strings.Contains(guide, expected) || strings.Contains(guide, "private text") {
				t.Errorf("unexpected scope for %s", header)
			}
			if strings.Contains(guide, firstAnswer) == followUp || strings.Contains(guide, followUpAnswer) != followUp {
				t.Errorf("wrong answer instructions for %s, followUp=%t", header, followUp)
			}
			if !strings.HasSuffix(guide, finalCheck) {
				t.Errorf("missing consistency check for %s", header)
			}
		}
	}
}

func TestFocusCacheAndFollowUp(t *testing.T) {
	a := testApp(t)
	sid := loginFixture(t, a, "reader", "member")
	type input struct {
		Model    string
		Messages []message
		Thinking struct{ Type string }
	}
	var calls []input
	mock := a.ai.client.Transport
	a.ai.model = defaultModel
	a.ai.client.Transport = transport(func(r *http.Request) (*http.Response, error) {
		var in input
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			t.Fatal(err)
		}
		if in.Model != "deepseek-flash" || in.Thinking.Type != "disabled" {
			t.Fatal("unexpected provider options")
		}
		for _, m := range in.Messages {
			if strings.Contains(m.Content, "本地私名") {
				t.Fatal("sent private title")
			}
		}
		calls = append(calls, in)
		return mock.RoundTrip(r)
	})
	ask := func(name string) string {
		body, _ := json.Marshal(question{Title: "本地私名", Facts: "十二宫 · 本命单宫\n解读中心 " + name, Question: "这个宫最需要注意什么？"})
		return request(t, a, sid, "readings", string(body), 200).Body.String()
	}
	ask("夫妻宫")
	var id string
	if err := a.db.QueryRow("SELECT id FROM readings").Scan(&id); err != nil {
		t.Fatal(err)
	}
	ask("官禄宫")
	if !strings.Contains(ask("夫妻宫"), `"cached":true`) || len(calls) != 2 {
		t.Fatal("expected two distinct generations and one cache hit")
	}
	for i, name := range []string{"夫妻宫", "官禄宫"} {
		msg := calls[i].Messages
		if len(msg) != 2 || msg[0].Role != "system" || !strings.Contains(msg[1].Content, name) || strings.Contains(msg[0].Content, name) {
			t.Fatal("missing or misplaced focus")
		}
	}
	body, _ := json.Marshal(question{ID: id, Facts: "十二宫 · 流年", Question: "怎样判断？"})
	request(t, a, sid, "readings", string(body), 200)
	if len(calls) != 3 {
		t.Fatal("missing follow-up")
	}
	msg := calls[2].Messages
	if len(msg) != 4 || !strings.Contains(msg[0].Content, "追问") || !strings.Contains(msg[0].Content, "解读中心指定的宫位") ||
		msg[1] != calls[0].Messages[1] || msg[2].Role != "assistant" || msg[3].Content != "怎样判断？" {
		t.Fatal("follow-up lost original scope or history")
	}
}
