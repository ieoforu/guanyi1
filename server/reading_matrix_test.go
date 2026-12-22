package main

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
)

func TestReadingMatrix(t *testing.T) {
	path := os.Getenv("GUANYI_TEST_SAMPLES")
	if path == "" {
		t.Skip("node scripts/check-ziwei-readings.mjs supplies synthetic snapshots")
	}
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	var samples []struct {
		Facts string
		Edges int
	}
	if json.Unmarshal(raw, &samples) != nil || len(samples) != 112 {
		t.Fatal("incomplete matrix")
	}
	turns, modes, edges := 0, 0, 0
	for i, s := range samples {
		_, b := splitFlights(s.Facts)
		if b == nil {
			t.Fatalf("unverified client record %d", i)
		}
		// Every genuine path must survive. Changing just the destination
		// (without a branch hint) must be caught across both chart tables.
		stream := readingStream{board: b, refs: chartReferences(s.Facts)}
		for _, origin := range contract.Palaces {
			for k := range kinds {
				edge := b.edge(origin, k, contract.Teaching)
				wrong := "命宫"
				if edge.to.label() == wrong {
					wrong = "财帛宫"
				}
				claim := edge.star + "化" + edge.kind + "飞入"
				if stream.contradicts(edge.text()) || stream.contradicts(claim+edge.to.label()) || !stream.contradicts(claim+wrong) {
					t.Fatalf("record %d landing %s", i, edge.text())
				}
				edges++
			}
		}
		for _, q := range []string{"升职后，哪些变化说明我有了实际决策权？", "岗位调整后，怎样判断加薪能否兑现？", "升职加薪", "感情如何？"} {
			plan, ok := prepareReading(s.Facts, q, "", false)
			if !ok || plan.refs == nil || strings.Contains(plan.base, careerHeading) || (q == "感情如何？") != (plan.note == "") {
				t.Fatalf("record %d %s", i, q)
			}
			if strings.HasPrefix(q, "岗位") && strings.Count(plan.note, " → ") != s.Edges*2 {
				t.Fatal("lost path", i)
			}
			turns++
		}
		for _, mode := range []string{combinedMode, chartMode, flightMode} {
			for topic := range contract.Topics {
				plan, ok := prepareReading(s.Facts+"\n"+modeMarker+mode+"｜"+topic+"｜不指定", "看这个专题", "", false)
				if !ok || strings.Contains(plan.base, "【本命盘面】") != (mode != flightMode) || (plan.note != "") != (mode != chartMode) {
					t.Fatal(i, mode, topic)
				}
				modes++
			}
		}
	}
	t.Logf("%d charts / %d question filters / %d topic-mode pairs / %d paired landing checks", len(samples), turns, modes, edges)
}
