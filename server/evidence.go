package main

import (
	"regexp"
	"strings"
	"unicode/utf8"
)

// These are references into the submitted chartSummary, never an independent
// calculation. A borrowed major star must not become an occupant of this branch.
const branches = "子丑寅卯辰巳午未申酉戌亥"

var (
	roomRow   = regexp.MustCompile("^([一-龥]{1,2}宫)（([" + branches + "])）(〔身宫〕)?$")
	changeRow = regexp.MustCompile("^([一-龥]{2,3})（([" + branches + "])） ((?:生年|大限|流年)化[禄权科忌](?: → (?:大限|流年)化[禄权科忌]){0,2})$")
	roleName  = regexp.MustCompile("^(流年|大限)[一-龥]{1,2}宫$")
)

type placement struct {
	roles   []string
	primary string
	support string
	minor   []string
	changes []string
}

func chartReferences(facts string) map[string]*placement {
	rooms := map[string]*placement{}
	section := ""
	for _, line := range strings.Split(facts, "\n") {
		if strings.HasPrefix(line, "【") {
			section = line
			continue
		}
		parts := strings.Split(line, " · ")
		switch section {
		case "【本命盘面】":
			m := roomRow.FindStringSubmatch(parts[0])
			if m == nil || len(parts) < 2 {
				continue
			}
			if rooms[m[2]] != nil || !(strings.HasPrefix(parts[1], "实坐 ") || strings.HasPrefix(parts[1], "无主星，仅借看对宫")) {
				return nil
			}
			p := &placement{roles: []string{"本命" + m[1] + m[3]}, primary: parts[1]}
			for _, part := range parts[2:] {
				if s, ok := strings.CutPrefix(part, "辅星 "); ok {
					p.support = s
				}
				if s, ok := strings.CutPrefix(part, "杂曜 "); ok {
					p.minor = strings.Split(s, "、")
				}
			}
			rooms[m[2]] = p
		case "【同一地支的宫位与运限星曜】":
			p := rooms[parts[0]]
			if p == nil || len(parts) < 4 {
				return nil
			}
			// The client lists the shortest time scale first.
			for i := len(parts) - 1; i > 0; i-- {
				if roleName.MatchString(parts[i]) {
					p.roles = append(p.roles, parts[i])
				}
			}
		case "【四化按原星归位】":
			if m := changeRow.FindStringSubmatch(parts[0]); m != nil {
				if p := rooms[m[2]]; p != nil {
					p.changes = append(p.changes, m[1]+m[3])
				}
			}
		}
	}
	if len(rooms) != 12 {
		return nil
	}
	return rooms
}

func (p *placement) cite(branch, context string) string {
	primary := strings.Replace(p.primary, "实坐 ", "实坐", 1)
	fields := []string{branch + " · " + strings.Join(p.roles, "／"), primary}
	if p.support != "" {
		fields = append(fields, p.support)
	}
	for _, s := range p.minor {
		name, _, _ := strings.Cut(s, "（")
		if name != "" && strings.Contains(context, name) {
			fields = append(fields, s)
		}
	}
	if len(p.changes) > 0 {
		fields = append(fields, strings.Join(p.changes, "、"))
	}
	return strings.Join(fields, " · ")
}

// Check explicit, locally identifiable contradictions. Ambiguous prose cannot
// be verified mechanically. Keep normal discussions of borrowing and brightness.
var (
	directStar    = regexp.MustCompile("([一-龥]{2})(?:（([庙旺得利平闲陷不])）|(?:落在|坐守|位于|在)([" + branches + "])(?:宫|支|[，。；、 ]|$))")
	citation      = regexp.MustCompile("^【([" + branches + "]{1,3})】")
	positionClaim = regexp.MustCompile("(?:^|宫[在落于（(]?|对宫|落在|在)([" + branches + "])(?:[宫支）)]|[，、 ]|的|都|均)|([" + branches + "])宫")
	changeClaim   = regexp.MustCompile("([一-龥]{2})(?:（[庙旺得利平闲陷不]）)?(?:在|有|又|为|带)?(生年|本命|大限|本限|流年|今年)化?([禄权科忌])")
	contrary      = regexp.MustCompile("(不见|没有)(其他|同宫)*(助手星|辅星|助星)|[禄权科忌]{2}.{0,4}(对调|互换)|(这十年|本限|今年)仍(是|然)?化[禄权科忌]|【|】")
)

func (p *placement) occupants() string {
	main := ""
	if strings.HasPrefix(p.primary, "实坐") {
		main = p.primary
	}
	return main + "、" + p.support + "、" + strings.Join(p.minor, "、")
}

func (s *readingStream) contradicts(sentence string) bool {
	if contrary.MatchString(sentence) || s.wrongLanding(sentence) {
		return true
	}
	for _, match := range directStar.FindAllStringSubmatch(sentence, -1) {
		star, level, branch := match[1], match[2], match[3]
		for key, p := range s.refs {
			names := p.occupants()
			if !strings.Contains(names, star) {
				continue
			}
			if branch != "" && branch != key {
				return true
			}
			if level != "" && !strings.Contains(names, star+"（"+level+"）") {
				return true
			}
		}
	}
	for _, match := range changeClaim.FindAllStringSubmatch(sentence, -1) {
		star, layer, kind := match[1], match[2], match[3]
		switch layer {
		case "本命":
			layer = "生年"
		case "本限":
			layer = "大限"
		case "今年":
			layer = "流年"
		}
		for _, room := range s.refs {
			if !strings.Contains(room.occupants(), star) {
				continue
			}
			found := false
			for _, chain := range room.changes {
				if strings.HasPrefix(chain, star) && strings.Contains(chain, layer+"化"+kind) {
					found = true
				}
			}
			if !found {
				return true
			}
		}
	}
	for _, clause := range strings.FieldsFunc(sentence, func(r rune) bool { return strings.ContainsRune("；。？！", r) }) {
		indices := positionClaim.FindAllStringSubmatchIndex(clause, -1)
		for i, m := range indices {
			start, end := m[2], m[3]
			if start < 0 {
				start, end = m[4], m[5]
			}
			room := s.refs[clause[start:end]]
			to := len(clause)
			if i+1 < len(indices) {
				to = indices[i+1][0]
			}
			tail := strings.TrimLeft(clause[m[1]:to], "，、 的")
			empty := strings.HasPrefix(room.primary, "无主星")
			if empty && (strings.HasPrefix(tail, "实坐") || strings.HasPrefix(tail, "有主星") || strings.HasPrefix(tail, "为实坐") || strings.HasPrefix(tail, "是实坐")) {
				return true
			}
			if !empty && (strings.HasPrefix(tail, "无主星") || strings.HasPrefix(tail, "为空宫") || strings.HasPrefix(tail, "借看")) {
				return true
			}
			for _, prefix := range []string{"实坐", "有", "坐守", "见"} {
				tail = strings.TrimPrefix(tail, prefix)
			}
			if t := []rune(tail); len(t) >= 2 {
				star := string(t[:2])
				if !strings.Contains(room.occupants(), star) {
					for _, p := range s.refs {
						if strings.Contains(p.occupants(), star) {
							return true
						}
					}
				}
			}
		}
	}
	return false
}

type readingStream struct {
	board      *flightBoard
	careerNote string
	comparison bool
	pure       bool
	refs       map[string]*placement
	question   string
	follow     bool
	pending    strings.Builder
	received   int
	answer     strings.Builder
	seen       map[string]bool
	emit       func(string) error
}

func (s *readingStream) write(delta string) error {
	s.received += len(delta)
	if s.received > 40000 {
		return errStream
	}
	if s.refs == nil {
		return s.send(delta)
	}
	for len(delta) > 0 {
		part, rest, ok := strings.Cut(delta, "\n")
		s.pending.WriteString(part)
		if !ok {
			break
		}
		if err := s.flush(); err != nil {
			return err
		}
		delta = rest
	}
	return nil
}

func (s *readingStream) send(text string) error {
	if s.answer.Len()+len(text) > 40000 {
		return errStream
	}
	s.answer.WriteString(text)
	return s.emit(text)
}

func (s *readingStream) flush() error {
	line := strings.TrimSpace(s.pending.String())
	s.pending.Reset()
	if line == "" || s.refs == nil {
		return nil
	}
	// Flash sometimes places several references on one line. Separate the
	// cited paragraphs only after their streamed fragments have been assembled.
	for part := range strings.SplitSeq(strings.ReplaceAll(line, "【", "\n【"), "\n") {
		if part != "" {
			if err := s.paragraph(strings.TrimSpace(part)); err != nil {
				return err
			}
		}
	}
	return nil
}

func (s *readingStream) paragraph(line string) error {
	limit, maxRefs := 450, 3
	if s.follow {
		limit, maxRefs = 230, 1
	}
	// The verified, bounded appendix is additional to the model prose budget.
	if s.careerNote != "" {
		limit += utf8.RuneCountInString(s.careerNote) + 2
	}
	keys := ""
	if match := citation.FindStringSubmatch(line); match != nil {
		keys = match[1]
		line = strings.TrimSpace(line[len(match[0]):])
	}
	if s.comparison || s.pure {
		keys = ""
	}
	// Leave room for the practical conclusion after the cited paragraphs.
	if keys != "" && !s.follow {
		limit -= 55
	}
	var block []string
	if s.answer.Len() == 0 && s.careerNote != "" {
		block = append(block, s.careerNote+"\n")
	}
	for _, key := range keys {
		b := string(key)
		if s.seen[b] || len(s.seen) >= maxRefs {
			continue
		}
		s.seen[b] = true
		block = append(block, s.refs[b].cite(b, s.question+line))
	}
	if keys != "" {
		line = strings.TrimLeft(line, "：: ")
	}
	// Bound the entire answer at sentence boundaries, including quoted facts.
	remaining := limit - utf8.RuneCountInString(s.answer.String()) - utf8.RuneCountInString(strings.Join(block, "\n")) - 3
	var body strings.Builder
	for sentence := range strings.SplitAfterSeq(line, "。") {
		if ((s.comparison || s.pure) && comparisonClaim.MatchString(sentence)) || s.contradicts(sentence) {
			continue
		}
		remaining -= utf8.RuneCountInString(sentence)
		if remaining < 0 {
			break
		}
		body.WriteString(sentence)
	}
	if body.Len() == 0 {
		return nil
	}
	block = append(block, body.String())
	text := strings.Join(block, "\n")
	if s.answer.Len() > 0 {
		text = "\n\n" + text
	}
	if utf8.RuneCountInString(s.answer.String())+utf8.RuneCountInString(text) > limit {
		return nil
	}
	return s.send(text)
}
