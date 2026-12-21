package main

import (
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"strings"
	"testing"
)

type transport func(*http.Request) (*http.Response, error)

func (t transport) RoundTrip(r *http.Request) (*http.Response, error) { return t(r) }
func simulated() provider {
	return provider{client: &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
		const answer = `data: {"choices":[{"delta":{"content":"示例解读。"}}]}

data: {"choices":[{"delta":{},"finish_reason":"stop"}]}

data: {"choices":[],"usage":{"prompt_tokens":120,"completion_tokens":30}}

data: [DONE]

`
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(answer))}, nil
	})}, model: "local-test", key: "dummy", input: 2, output: 4}
}
func testApp(t *testing.T) *app {
	t.Helper()
	a, e := open("http://localhost:5173", t.TempDir()+"/test.db")
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(func() { a.db.Close() })
	a.ai = simulated()
	return a
}

// The separate Vite preview proxies /api to this temporary, loopback-only test instance.
func TestBrowser(t *testing.T) {
	if os.Getenv("GUANYI_BROWSER_TEST") != "1" {
		t.Skip("requires preview on localhost:5173 and Python Playwright")
	}
	a := testApp(t)
	code, e := a.issue("管理员", "admin")
	if e != nil {
		t.Fatal(e)
	}
	listener, e := net.Listen("tcp", "127.0.0.1:8787")
	if e != nil {
		t.Fatal(e)
	}
	srv := http.Server{Handler: a.routes()}
	defer srv.Close()
	go srv.Serve(listener)
	cmd := exec.Command("python3", "../scripts/guanyi-passkey.py")
	cmd.Stdin = strings.NewReader(code + "\n")
	if out, e := cmd.CombinedOutput(); e != nil {
		t.Fatal(string(out), e)
	} else {
		t.Log(string(out))
	}
}
