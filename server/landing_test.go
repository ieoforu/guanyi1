package main

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"testing"
)

func TestFlightLanding(t *testing.T) {
	plan, ok := prepareReading(sampleFacts(t, "1990-06-15"), "升职", "", false)
	if !ok || plan.board == nil {
		t.Fatal("missing verified chart")
	}
	s := readingStream{refs: plan.refs, board: plan.board}
	for _, line := range []string{
		"官禄宫辛干的太阳化权飞入财帛宫。",
		"太阳化权落入财帛宫。",
		"**太阳化权** → 迁移宫。", // 借看，不是实坐
		"太阳化权入命宫（酉）。",
		"官禄宫（午）辛干 → 太阳化权 → 命宫（丑）",
		"官禄宫甲干的太阳化权落在命宫。",
		"官禄宫辛干的太阴化权飞入命宫。",
		"太阳化权入命宫，文曲化科入命宫。",
	} {
		if !s.wrongLanding(line) {
			t.Errorf("missed %s", line)
		}
	}
	for _, line := range []string{dutyEdge, payEdge, "太阳化权入命宫。", "官禄宫辛干的太阳化权飞入命宫。", "太阳生年化禄在本命命宫。", "太阳化权和财帛宫要分别核对。"} {
		if s.contradicts(line) {
			t.Errorf("rejected %s", line)
		}
	}
	s = readingStream{refs: chartReferences(fixtureChart)}
	for _, line := range []string{"天机大限化忌入财帛宫。", "太阴流年化忌入流年子女宫。", "太阴生年化科入本命福德宫。"} {
		if s.contradicts(line) {
			t.Errorf("rejected %s", line)
		}
	}
	if !s.contradicts("太阴流年化忌入大限子女宫。") {
		t.Fatal("wrong layer")
	}
}

// Exercise the actual streaming, archive and cache boundaries. Keep an older
// answer with the same bad sentence to verify follow-ups without rewriting it.
func TestFlightLandingArchive(t *testing.T) {
	const wrong = "官禄宫辛干的太阳化权飞入财帛宫。"
	const advice = "请核实签字权限。"
	for _, scope := range []string{"随提问", "事业与职业"} {
		t.Run(scope, func(t *testing.T) {
			a := testApp(t)
			sid := loginFixture(t, a, "sample", "member")
			first := question{Title: "样盘", Facts: sampleFacts(t, "1990-06-15") + "\n" + modeMarker + combinedMode + "｜" + scope + "｜不指定", Question: "升职能拍板吗？"}
			plan, valid := prepareReading(first.Facts, first.Question, "", false)
			if !valid || !strings.Contains(plan.note, dutyEdge) {
				t.Fatal("fixture")
			}
			legacy := plan.note + "\n\n" + wrong + advice
			history, _ := json.Marshal([]message{{"user", first.Question}, {"assistant", legacy}})
			oldTag := hash(plan.guide + "\x00" + a.ai.model + "\x00" + first.Facts + "\x00" + first.Question)
			_, err := a.db.Exec("INSERT INTO readings(id,uid,created,title,facts,conversation,cache) VALUES ('old','sample',0,'old',?,?,?)", first.Facts, string(history), oldTag)
			if err != nil {
				t.Fatal(err)
			}
			mock := a.ai.client.Transport
			calls := 0
			a.ai.client.Transport = transport(func(r *http.Request) (*http.Response, error) {
				var in struct{ Messages []message }
				if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
					t.Fatal(err)
				}
				calls++
				if calls == 1 && !strings.Contains(in.Messages[1].Content, dutyEdge) {
					t.Fatal("missing proof")
				}
				if calls > 1 && (len(in.Messages) != 4 || in.Messages[2].Content != advice) {
					t.Fatal("unsafe or missing follow-up context")
				}
				res, err := mock.RoundTrip(r)
				if err != nil {
					return nil, err
				}
				body, err := io.ReadAll(res.Body)
				res.Body.Close()
				if err != nil {
					t.Fatal(err)
				}
				res.Body = io.NopCloser(strings.NewReader(strings.Replace(string(body), "示例解读。", wrong+advice, 1)))
				return res, nil
			})
			ask := func(q question) string {
				body, _ := json.Marshal(q)
				return request(t, a, sid, "readings", string(body), 200).Body.String()
			}
			out := ask(first)
			if strings.Contains(out, wrong) || !strings.Contains(out, dutyEdge) || !strings.Contains(out, advice) {
				t.Fatal(out)
			}
			var id string
			if err := a.db.QueryRow("SELECT id FROM readings WHERE id!='old'").Scan(&id); err != nil {
				t.Fatal(err)
			}
			if cached := ask(first); !strings.Contains(cached, id) || !strings.Contains(cached, `"cached":true`) || calls != 1 {
				t.Fatal(cached)
			}
			for _, key := range []string{id, "old"} {
				ask(question{ID: key, Question: "怎么核实？"})
				r, err := a.find(key, "sample")
				if err != nil || len(r.Conversation) != 4 || strings.Contains(r.Conversation[3].Content, wrong) || !strings.HasSuffix(r.Conversation[3].Content, advice) {
					t.Fatal("follow-up", err)
				}
				want := plan.note + "\n\n" + advice
				if key == "old" {
					want = legacy
				}
				if r.Conversation[1].Content != want {
					t.Fatal("archive mismatch")
				}
			}
		})
	}
}

func TestLandingFragments(t *testing.T) {
	var sent strings.Builder
	s := readingStream{refs: chartReferences(sampleFacts(t, "1990-06-15")), seen: map[string]bool{}, emit: func(part string) error { sent.WriteString(part); return nil }}
	for _, part := range []string{"太阳化", "权落入了你的财", "帛宫。\n"} {
		if err := s.write(part); err != nil {
			t.Fatal(err)
		}
	}
	if sent.Len() != 0 || s.answer.Len() != 0 {
		t.Fatal("unverified fragment escaped")
	}
	if err := s.write("请核实授权范围。\n"); err != nil || sent.String() != "请核实授权范围。" {
		t.Fatal("unrelated advice lost", err)
	}
}
