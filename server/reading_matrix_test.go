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
	turns, modes := 0, 0
	for i, s := range samples {
		_, b := splitFlights(s.Facts)
		if b == nil {
			t.Fatalf("unverified client record %d", i)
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
	t.Logf("%d charts / %d question filters / %d topic-mode pairs", len(samples), turns, modes)
}
