package main

import (
	"regexp"
	"strings"
)

const careerHeading = "【梁氏飞星参考 · 张世贤教学表 v1 · 本命宫干】"
const careerGuide = "本轮另附张世贤课件口径的本命宫干飞化。首句结合这条方向解释它怎样改变对本题的判断。程序会单列原文，省略重复抄录。职责看授权、决策范围；报酬看合同、调薪生效或发放条件。逆向飞化保留方向。教学表与当前排盘表有分歧时只说明这条官财联系在哪张表成立，不能从落宫名称联想家庭、制度或任何具体事件；课件待核处只引位置。无直接联系时回到原盘。生年、大限、流年与宫干分开，同星同路只用一次。止于直接落点，不续飞，不据此断言晋升、金额或年份。"
const careerComparisonGuide = "本轮存在两表分歧。对照原文及哪项直接连通由程序展示。跳过地支标记和盘面分析，只用一两句回答用户可以怎样核实其关心的现实条件。"
const careerPrefix = "飞星参考（张世贤教学表，本命宫干）\n"

// The two tables have distinct directed edges. On comparison turns the
// reference supplies those claims verbatim; Flash contributes practical prose.
var comparisonClaim = regexp.MustCompile("宫|飞化|四化|化[禄权科忌]|[甲乙丙丁戊己庚辛壬癸]干|落点|落入|连通|飞入|官财|官禄|财帛|两表|两张表|教学表|排盘表|口径|这张表|那张表|两种表")

var (
	careerGloss    = regexp.MustCompile("^课件释义：[一-龥，]{6,28}。$")
	dutyQuestion   = regexp.MustCompile("升职|晋升|升迁|升任|提拔|职级|职权|职责|职务|授权|权责|权限|决策权|拍板|带团队|带人|管理岗|分工")
	payQuestion    = regexp.MustCompile("加薪|涨薪|调薪|薪水|薪资|薪酬|工资|奖金|提成|待遇|报酬")
	workQuestion   = regexp.MustCompile("工作|岗位|事业|职业|职位|职场|上班|劳动|接单")
	returnQuestion = regexp.MustCompile("收入|回报|兑现")
	careerPalace   = "(?:命|兄弟|夫妻|子女|财帛|疾厄|迁移|交友|官禄|田宅|福德|父母)宫"
	careerBranch   = "（[" + branches + "]）"
	careerStem     = "[甲乙丙丁戊己庚辛壬癸]干"
	careerEdge     = regexp.MustCompile("^(?:官禄|财帛)宫" + careerBranch + careerStem + " → [一-龥]{2}化[禄权科忌] → " + careerPalace + careerBranch + "(?:，本宫自化)?$")
	careerDiff     = regexp.MustCompile("^(?:官禄|财帛)宫" + careerStem + "化[禄权科忌]对照：教学表取[一-龥]{2}在" + careerPalace + careerBranch + "，当前排盘表取[一-龥]{2}在" + careerPalace + careerBranch + "。(?:仅教学表此项直接连通官财|仅当前排盘表此项直接连通官财|两表均直接连通官财)。$")
)

// The archive retains both topics for subsequent questions. Only the current
// selection enters the model request and the user-visible reference.
func careerContext(facts, question, lastQuestion string) (base, note string) {
	base, appendix, ok := strings.Cut(facts, "\n"+careerHeading+"\n")
	if !ok || len(appendix) > 2000 {
		return base, ""
	}
	duty := dutyQuestion.MatchString(question)
	pay := payQuestion.MatchString(question)
	if returnQuestion.MatchString(question) {
		pay = pay || duty || workQuestion.MatchString(question) ||
			(len([]rune(question)) <= 12 && !strings.ContainsAny(question, "股债租投") &&
				(dutyQuestion.MatchString(lastQuestion) || payQuestion.MatchString(lastQuestion) || workQuestion.MatchString(lastQuestion)))
	}
	if !duty && !pay {
		return base, ""
	}
	var rows []string
	seen := map[string]bool{}
	for line := range strings.SplitSeq(appendix, "\n") {
		tag, row, ok := strings.Cut(line, "｜")
		if !ok || (tag != "职责" && tag != "报酬" && tag != "职责+报酬") ||
			!(careerEdge.MatchString(row) || careerDiff.MatchString(row) || careerGloss.MatchString(row) || row == "官禄与财帛另有直接飞化，本轮仅列一条。" || row == "此盘官禄与财帛之间未见直接宫干飞化。" || row == "课件对该落宫的文字有分歧，只引用位置。") {
			return base, ""
		}
		if !seen[row] && ((duty && strings.Contains(tag, "职责")) || (pay && strings.Contains(tag, "报酬"))) {
			rows = append(rows, row)
			seen[row] = true
		}
	}
	if len(rows) == 0 || len([]rune(strings.Join(rows, "\n"))) > 195 {
		return base, ""
	}
	return base, careerPrefix + strings.Join(rows, "\n")
}
