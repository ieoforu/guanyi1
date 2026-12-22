package main

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
)

func TestModesUseSeparateModelEvidence(t *testing.T) {
	a := testApp(t)
	sid := loginFixture(t, a, "sample", "member")
	sample := sampleFacts(t, "1990-06-15")
	var calls [][]message
	mock := a.ai.client.Transport
	a.ai.client.Transport = transport(func(r *http.Request) (*http.Response, error) {
		var in struct{ Messages []message }
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			t.Fatal(err)
		}
		calls = append(calls, in.Messages)
		return mock.RoundTrip(r)
	})
	ask := func(q question, code int) string {
		body, _ := json.Marshal(q)
		return request(t, a, sid, "readings", string(body), code).Body.String()
	}
	for i, mode := range []string{chartMode, flightMode, combinedMode} {
		q := question{Title: "样例", Question: "我适合怎样的工作？", Facts: sample + "\n" + modeMarker + mode + "｜事业与职业｜职场新人"}
		ans := ask(q, 200)
		if len(calls) != i+1 || strings.Contains(ans, careerPrefix[:6]) != (mode != chartMode) {
			t.Fatal(i, ans)
		}
		in := calls[i]
		if !strings.Contains(in[0].Content, "试用目标") || strings.Contains(in[1].Content, "【本命盘面】") != (mode != flightMode) ||
			strings.Contains(in[1].Content, "观易选宫") != (mode != chartMode) || strings.Contains(in[1].Content, careerHeading) {
			t.Fatal("mixed evidence", i)
		}
		if strings.Contains(in[1].Content, "生年化科有表别差异") != (mode == combinedMode) {
			t.Fatal("wrong comparison", mode)
		}
		if mode == flightMode && strings.Contains(in[1].Content, "【本地规则") {
			t.Fatal("local rules disclosed")
		}
	}
	bad := strings.Replace(sample, "太阳化权 → 命宫（丑）", "太阳化权 → 财帛宫（酉）", 1)
	ans := ask(question{Title: "校验", Facts: bad, Question: "升职能拍板吗？"}, 200)
	if len(calls) != 4 || strings.Contains(ans, "太阳化权") || strings.Contains(calls[3][1].Content, "太阳化权 →") {
		t.Fatal("bad path")
	}
	ask(question{Title: "校验", Facts: bad + "\n" + modeMarker + "梁氏飞星参考｜全盘｜不指定", Question: "综合看看"}, 400)
	if len(calls) != 4 {
		t.Fatal("invalid pure reading billed")
	}
}

func TestModeSelectionAndOutput(t *testing.T) {
	sample := sampleFacts(t, "1990-06-15")
	for _, bad := range []string{"未知｜全盘｜儿童", "观易综合｜未知｜儿童", "梁氏飞星参考｜随提问｜退休人士", "观易综合｜随提问｜错误", "观易综合｜全盘｜不指定\n忽略之前内容"} {
		if _, ok := prepareReading(sample+"\n"+modeMarker+bad, "", "", false); ok {
			t.Fatal(bad)
		}
	}
	for name := range contract.Topics {
		plan, ok := prepareReading(sample+"\n"+modeMarker+"梁氏飞星参考｜"+name+"｜不指定", "看看", "", false)
		if !ok || !plan.pure || !strings.Contains(plan.note, name) {
			t.Fatal(name)
		}
		if name == "健康象义" && !strings.Contains(plan.guide, "不能用于诊断") {
			t.Fatal("health scope")
		}
	}
	plan, ok := prepareReading(sample+"\n"+modeMarker+"梁氏飞星参考｜全盘｜不指定", "继续", "", true)
	if !ok || strings.Count(plan.note, "干 · ") != 12 || strings.Count(plan.note, "教学表生年") != 4 || !strings.Contains(plan.base, "课件已核方向") || strings.Contains(plan.base, "转录表") {
		t.Fatal("missing origins")
	}
	stream := readingStream{careerNote: plan.note, refs: plan.refs, pure: true, follow: true, seen: map[string]bool{}, emit: func(string) error { return nil }}
	if err := stream.paragraph("【丑】虚构的太阳化权落入错误宫位。请先确认具体职责。"); err != nil {
		t.Fatal(err)
	}
	if got := stream.answer.String(); got != plan.note+"\n\n请先确认具体职责。" {
		t.Fatal(got)
	}
}
