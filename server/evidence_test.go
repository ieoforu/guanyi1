package main

import (
	"strings"
	"testing"
	"unicode/utf8"
)

// Synthetic positions cover the distinction between an empty branch, a
// reference to its opposite, and real occupants carrying transformations.
const fixtureChart = `十二宫 · 流年
【本命盘面】
命宫（子） · 实坐 天同（平），不借星 · 辅星 地劫（平） · 杂曜 华盖（平）、天厨
兄弟宫（亥） · 实坐 破军（庙），不借星
夫妻宫（戌） · 实坐 廉贞（利）、七杀（庙），不借星
子女宫（酉） · 实坐 紫微（庙），不借星
财帛宫（申） · 无主星，仅借看对宫寅的天机（得）、太阴（旺）
疾厄宫（未） · 无主星，仅借看对宫丑的天府（庙） · 辅星 天钺（旺）
迁移宫（午） · 实坐 天梁（庙），不借星
交友宫（巳） · 实坐 太阳（旺），不借星
官禄宫（辰） · 实坐 巨门（旺），不借星
田宅宫（卯） · 实坐 贪狼（旺），不借星
福德宫（寅）〔身宫〕 · 实坐 天机（得）、太阴（旺），不借星
父母宫（丑） · 实坐 天府（庙），不借星 · 辅星 天魁（旺）
【同一地支的宫位与运限星曜】
寅 · 流年子女宫 · 大限财帛宫 · 本命福德宫 · 实坐 天机（得）、太阴（旺），不借星
【四化按原星归位】
天机（寅） 大限化忌 → 流年化禄 · 本命福德宫／大限财帛宫／流年子女宫
太阴（寅） 生年化科 → 大限化权 → 流年化忌 · 本命福德宫／大限财帛宫／流年子女宫
太阳（巳） 生年化忌 · 本命交友宫
【本地规则参考，非盘面事实或实际经历】
太阴（寅） 大限化忌 · 不得引用本行`

func TestChartClaims(t *testing.T) {
	s := readingStream{refs: chartReferences(fixtureChart)}
	if len(s.refs) != 12 {
		t.Fatal("reference index")
	}
	for _, line := range []string{
		"大限命宫在未，天魁（旺）与大限迁移宫丑的天钺（旺）会照。",
		"天魁在未宫。", "太阴（陷）容易多想。", "本宫和对宫申都为实坐、不借星。",
		"申宫实坐天机。", "丑宫借看对宫。", "太阳在大限化忌。", "太阴大限化忌。",
		"天机与太阴的禄忌正好对调。"} {
		if !s.contradicts(line) {
			t.Errorf("missed %s", line)
		}
	}
	for _, line := range []string{"丑宫天魁与未宫天钺相照。", "申宫无主星，仅借看对宫寅的天机、太阴。", "太阴（旺）大限化权。", "天机今年化禄，太阴流年化忌。", "太阳生年化忌不等于大限再次触发。", "核对实际分工。"} {
		if s.contradicts(line) {
			t.Errorf("false positive %s", line)
		}
	}
}

func TestEvidenceStream(t *testing.T) {
	var sent strings.Builder
	s := readingStream{refs: chartReferences(fixtureChart), seen: map[string]bool{}, question: "华盖呢？", emit: func(d string) error { sent.WriteString(d); return nil }}
	for _, delta := range []string{"先看分工。【", "寅】天机先规划。\n【寅】太阴大限化", "忌。太阴重细节。\n【丑未】核对支援。", "\n申宫实坐天机。", "最后查账单。"} {
		if e := s.write(delta); e != nil {
			t.Fatal(e)
		}
	}
	if e := s.flush(); e != nil {
		t.Fatal(e)
	}
	text := sent.String()
	if text != s.answer.String() || strings.Contains(text, "【") || strings.Contains(text, "太阴大限化忌") || strings.Contains(text, "申宫实坐") {
		t.Fatal(text)
	}
	for _, want := range []string{"先看分工。", "本命福德宫〔身宫〕／大限财帛宫／流年子女宫", "太阴生年化科 → 大限化权 → 流年化忌", "太阴重细节。", "天魁（旺）", "天钺（旺）", "最后查账单。"} {
		if strings.Count(text, want) != 1 {
			t.Errorf("expected %s in %s", want, text)
		}
	}
	star := s.refs["子"].cite("子", s.question)
	if !strings.Contains(star, "华盖（平）") || strings.Contains(star, "天厨") {
		t.Fatal(star)
	}
}

func TestEvidenceLimitsAndLegacy(t *testing.T) {
	for _, follow := range []bool{true, false} {
		s := readingStream{refs: chartReferences(fixtureChart), follow: follow, seen: map[string]bool{}, emit: func(string) error { return nil }}
		if e := s.write(strings.Repeat("【申丑未】检查实际条件。\n", 60)); e != nil {
			t.Fatal(e)
		}
		limit := 450
		if follow {
			limit = 230
		}
		if utf8.RuneCountInString(s.answer.String()) > limit || !strings.HasSuffix(s.answer.String(), "。") {
			t.Fatal(s.answer.String())
		}
	}
	if chartReferences("十二宫") != nil || chartReferences(strings.Replace(fixtureChart, "命宫（子）", "命宫（辰）", 1)) != nil {
		t.Fatal("invented index")
	}
	if !strings.Contains(readingGuide(fixtureChart, false), citedGuide) || strings.Contains(readingGuide(fixtureChart, true), "不得引用本行") {
		t.Fatal("bad scope")
	}
}
