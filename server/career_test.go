package main

import (
	"encoding/json"
	"net/http"
	"os"
	"strings"
	"testing"
)

const dutyEdge = "官禄宫（巳）辛干 → 太阳化权 → 命宫（丑）"
const payEdge = "官禄宫（巳）辛干 → 文曲化科 → 财帛宫（酉）"

func sampleFacts(t *testing.T, date string) string {
	t.Helper()
	b, err := os.ReadFile("testdata/" + date + ".txt")
	if err != nil {
		t.Fatal(err)
	}
	return strings.TrimSpace(string(b))
}

func TestCareerContext(t *testing.T) {
	sample := sampleFacts(t, "1990-06-15")
	want, _, _ := strings.Cut(sample, "\n"+careerHeading)
	for _, v := range []struct {
		q, prior  string
		duty, pay bool
	}{
		{"升职后谁能拍板？", "", true, false}, {"待遇能兑现吗？", "", false, true}, {"晋升会提高收入吗？", "", true, true},
		{"那收入呢？", "岗位职责有变化吗？", false, true}, {"投资收入呢？", "岗位职责有变化吗？", false, false},
		{"夫妻关系呢？", "奖金", false, false}, {"投资能赚多少？", "", false, false},
		{"家庭分工合适吗？", "升职后能拍板吗？", false, false},
		{"钱先不谈，我只是多干活了吗？", "升职后能拍板吗？", true, false},
		{"不问升职，只想知道加薪", "", false, true},
		{"退休待遇呢？", "升职后能拍板吗？", false, false},
		{"不问升职只关心加薪", "", false, true},
		{"先不谈工资只关心能否升职", "", true, false},
		{"我在家怎么分工？", "上次升职", false, false},
		{"我只想问涨工资的事，跟升职无关。", "", false, true},
		{"我不想升职，只想加薪。", "", false, true},
		{"我不想加薪，只想增加决策权。", "", true, false},
		{"我工资涨了，怎么分配家务？", "", false, false},
		{"在家办公，团队怎么分工？", "", true, false},
		{"工资会不会涨？家务怎么分工？", "", false, true},
		{"我不想了解职级，只看奖金。", "", false, true},
		{"不谈工资想了解能否升职", "", true, false},
		{"在家办公时团队分工", "", true, false},
		{"公司给我涨工资了，怎么分配家务？", "", false, false},
		{"我在家怎么分工？工作会加薪吗？", "", false, true},
	} {
		base, n := careerContext(sample, v.q, v.prior)
		if base != want || strings.Contains(n, dutyEdge) != v.duty || strings.Contains(n, payEdge) != v.pay {
			t.Fatal(v, n)
		}
	}
	common := sampleFacts(t, "1990-05-03")
	_, note := careerContext(common, "升职加薪", "")
	if strings.Count(note, "武曲化权 → 财帛宫") != 1 || !strings.Contains(note, "廉贞化禄 → 官禄宫") {
		t.Fatal(note)
	}
	for _, change := range [][2]string{
		{"太阳化权 → 命宫（丑）", "太阳化权 → 财帛宫（酉）"},
		{"辛干 → 太阳", "甲干 → 太阳"}, {"职责｜", "报酬｜"}, {"生年干 庚", "生年干 辛"},
		{"教学表 v2", "教学表 v1"}, {"太阳化权", "太阴化权"}, {"太阳化权", "太阳化科"},
		{"专业实践", "绩效激励"}, {"实坐 太阳", "实坐 太阴"}, {"转录表", "软件表"},
		{"天梁化权", "太阳化权"}, {"命宫（丑）\n报酬", "命宫（丑），本宫自化\n报酬"},
	} {
		bad := strings.Replace(sample, change[0], change[1], 1)
		base, note := careerContext(bad, "升职加薪", "")
		if bad == sample || note != "" || strings.Contains(base, "飞星参考") {
			t.Fatal(change, note)
		}
	}
	for _, facts := range []string{fixtureChart, sample + "\n正文｜未识别的内容"} {
		if _, note := careerContext(facts, "升职加薪", ""); note != "" {
			t.Fatal(note)
		}
	}
}
func TestCareerReadingAndFollowUp(t *testing.T) {
	a := testApp(t)
	sid := loginFixture(t, a, "sample", "member")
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
	ask := func(q question) string {
		b, _ := json.Marshal(q)
		return request(t, a, sid, "readings", string(b), 200).Body.String()
	}
	first := question{Title: "样盘", Facts: sampleFacts(t, "1990-06-15"), Question: "升职后我的职责怎么变？"}
	ans := ask(first)
	if !strings.Contains(ans, dutyEdge) || strings.Contains(ans, payEdge) || !strings.Contains(ask(first), `"cached":true`) {
		t.Fatal(ans)
	}
	var id string
	if err := a.db.QueryRow("SELECT id FROM readings").Scan(&id); err != nil {
		t.Fatal(err)
	}
	resp := ask(question{ID: id, Question: "那收入呢？"})
	if !strings.Contains(resp, payEdge) || strings.Contains(resp, dutyEdge) {
		t.Fatal(resp)
	}
	ask(question{ID: id, Question: "家人最近怎么样？"})
	if len(calls) != 3 {
		t.Fatal(len(calls))
	}
	for i, msgs := range calls {
		latest := msgs[len(msgs)-1].Content
		for _, m := range msgs {
			if m.Role == "assistant" && strings.Contains(m.Content, careerPrefix) {
				t.Fatal("prior reference repeated")
			}
		}
		if strings.Contains(msgs[1].Content, careerHeading) || strings.Contains(latest, dutyEdge) != (i == 0) || strings.Contains(latest, payEdge) != (i == 1) || strings.Contains(msgs[0].Content, careerGuide) != (i < 2) {
			t.Fatal(i, latest)
		}
	}
	r, err := a.find(id, "sample")
	if err != nil || r.Facts != first.Facts || r.Conversation[0].Content != first.Question || !strings.Contains(r.Conversation[3].Content, payEdge) {
		t.Fatal("archive")
	}
}

func TestCareerTableComparisonKeepsComputedPaths(t *testing.T) {
	const diff = "官禄宫庚干化科对照：教学表取太阴在子女宫（酉），当前排盘表取天府在财帛宫（申）。仅当前排盘表此项直接连通官财。"
	_, note := careerContext(sampleFacts(t, "1990-05-08"), "调薪看哪张表？", "")
	if !strings.Contains(note, diff) {
		t.Fatal(note)
	}
	s := readingStream{refs: chartReferences(fixtureChart), careerNote: note, comparison: true, seen: map[string]bool{}, emit: func(string) error { return nil }}
	if err := s.paragraph("【酉】教学表的武曲化科按此方向看，联系落在子女宫。请核实调薪的生效日与审批人。"); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(s.answer.String(), "武曲化科按此方向") || !strings.Contains(s.answer.String(), diff) || !strings.Contains(s.answer.String(), "生效日") {
		t.Fatal(s.answer.String())
	}
}
