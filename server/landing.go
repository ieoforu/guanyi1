package main

import (
	"regexp"
	"slices"
	"strings"
)

// Match a directed claim, not two isolated mentions of a star and a palace.
// The optional origin and destination may carry branch labels as in flight.text.
const palacePattern = "(?:命|兄弟|夫妻|子女|财帛|疾厄|迁移|交友|官禄|田宅|福德|父母)宫"
const branchPattern = "(?:[（(]([" + branches + "])[）)])?"

var compactClaim = strings.NewReplacer(" ", "", "　", "", "\t", "", "*", "")

var landingClaim = regexp.MustCompile(
	"(?:(?:(" + palacePattern + ")" + branchPattern + ")?([" + stems + "])干(?:的|使|引动|→|->)?|(" + palacePattern + ")的)?" +
		"([一-龥]{2})(?:星|（[庙旺得利平闲陷不]）)?(生年|本命|大限|本限|流年|今年)?化([禄权科忌])" +
		"[，,]?(?:飞入|飞到|飞向|落入|落在|落于|落到|进入|在|入|→|->)了?(?:你的)?(本命|大限|本限|流年|今年)?(" + palacePattern + ")" + branchPattern)

func (s *readingStream) wrongLanding(sentence string) bool {
	if s.refs == nil || !strings.Contains(sentence, "化") {
		return false
	}
	plain := compactClaim.Replace(sentence)
	for _, m := range landingClaim.FindAllStringSubmatch(plain, -1) {
		from, branch, stem, star, kind := m[1], m[2], m[3], m[5], m[7]
		if from == "" {
			from = m[4]
		}
		// A named palace stem must actually produce this transformation.
		if s.board != nil && (from != "" || stem != "") {
			if from != "" {
				room := s.board.rooms[palaceKey(from)]
				if branch != "" && room.branch != branch || stem != "" && room.stem != stem {
					return true
				}
				stem = room.stem
			}
			if contract.Teaching[stem][slices.Index(kinds, kind)] != star {
				return true
			}
		}
		layer, destination, targetBranch := m[8], m[9], m[10]
		if layer == "" {
			layer = m[6]
		}
		switch layer {
		case "", "生年":
			layer = "本命"
		case "今年":
			layer = "流年"
		case "本限":
			layer = "大限"
		}
		// Use the physical occupant, never the star borrowed by an empty palace.
		found := false
		for key, p := range s.refs {
			if !strings.Contains(p.occupants(), star) {
				continue
			}
			if targetBranch != "" && targetBranch != key {
				return true
			}
			for _, role := range p.roles {
				if strings.TrimSuffix(role, "〔身宫〕") == layer+destination {
					found = true
				}
			}
		}
		if !found {
			return true
		}
	}
	return false
}

func palaceKey(label string) string {
	if label == "命宫" {
		return label
	}
	return strings.TrimSuffix(label, "宫")
}

// Old archives remain intact. Recheck only the assistant text copied into the
// model request, keeping practical advice even when a neighbouring claim fails.
func (s *readingStream) historyBody(text string) string {
	if strings.HasPrefix(text, careerPrefix) {
		_, text, _ = strings.Cut(text, "\n\n")
	}
	var body strings.Builder
	for line := range strings.SplitSeq(text, "\n") {
		for sentence := range strings.SplitAfterSeq(line, "。") {
			if !s.wrongLanding(sentence) {
				body.WriteString(sentence)
			}
		}
		body.WriteByte('\n')
	}
	if clean := strings.TrimSpace(body.String()); clean != "" {
		return clean
	}
	return "上轮回答未通过盘面核对，请直接依据命盘回答。"
}
