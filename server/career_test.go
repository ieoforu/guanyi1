package main

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
)

const dutyEdge = "官禄宫（巳）辛干 → 太阳化权 → 命宫（丑）"
const payEdge = "官禄宫（巳）辛干 → 文曲化科 → 财帛宫（酉）"
const appendix = "\n" + careerHeading + "\n职责｜" + dutyEdge + "\n报酬｜" + payEdge

func TestCareerContext(t *testing.T) {
	for _, v := range []struct {
		q, prior  string
		duty, pay bool
	}{
		{"升职后谁能拍板？", "", true, false}, {"待遇能兑现吗？", "", false, true}, {"晋升会提高收入吗？", "", true, true},
		{"那收入呢？", "岗位职责有变化吗？", false, true}, {"投资收入呢？", "岗位职责有变化吗？", false, false},
		{"夫妻关系呢？", "奖金", false, false}, {"投资能赚多少？", "", false, false},
	} {
		base, n := careerContext(fixtureChart+appendix, v.q, v.prior)
		if base != fixtureChart || strings.Contains(n, dutyEdge) != v.duty || strings.Contains(n, payEdge) != v.pay {
			t.Fatal(v, n)
		}
	}
	common := fixtureChart + "\n" + careerHeading + "\n职责+报酬｜" + dutyEdge
	_, note := careerContext(common, "升职加薪", "")
	if strings.Count(note, dutyEdge) != 1 {
		t.Fatal(note)
	}
	for _, facts := range []string{fixtureChart, fixtureChart + appendix + "\n正文｜未识别的内容"} {
		_, note = careerContext(facts, "升职加薪", "")
		if note != "" {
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
	first := question{Title: "样盘", Facts: fixtureChart + appendix, Question: "升职后我的职责怎么变？"}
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
	_, note := careerContext(fixtureChart+appendix+"\n报酬｜"+diff, "调薪看哪张表？", "")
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
