package main

import (
	"regexp"
	"slices"
	"strings"
)

const careerHeading = "【梁氏飞星参考 · 张世贤教学表 v2 · 本命宫干】"
const careerGuide = "本轮另附张世贤课件口径的本命宫干飞化。保留每条正反方向，同宫异星不合并，不按数量评分。首句结合方向解释它怎样改变对本题的判断。程序会单列原文，省略重复抄录。职责看授权、决策范围；报酬看合同、调薪生效或发放条件。逆向飞化保留方向。教学表与当前排盘表有分歧时只说明这条官财联系在哪张表成立，不能从落宫名称联想家庭、制度或任何具体事件；课件待核处只引位置。无直接联系时回到原盘。生年、大限、流年与宫干分开，同星同路只用一次。止于直接落点，不续飞，不据此断言晋升、金额或年份。"
const careerComparisonGuide = "本轮存在两表分歧。对照原文及哪项直接连通由程序展示。跳过地支标记和盘面分析，只用一两句回答用户可以怎样核实其关心的现实条件。"
const careerPrefix = "飞星参考（张世贤教学表，本命宫干）\n"

// The two tables have distinct directed edges. On comparison turns the
// reference supplies those claims verbatim; Flash contributes practical prose.
var comparisonClaim = regexp.MustCompile("宫|飞化|四化|化[禄权科忌]|[甲乙丙丁戊己庚辛壬癸]干|落点|落入|连通|飞入|官财|官禄|财帛|两表|两张表|教学表|排盘表|口径|这张表|那张表|两种表")

var (
	dutyQuestion   = regexp.MustCompile("升职|晋升|升迁|升任|提拔|职级|职权|职责|职务|授权|权责|权限|决策权|拍板|带团队|带人|管理岗|分工|多干活|多做事|工作量|加活")
	payQuestion    = regexp.MustCompile("加薪|涨薪|调薪|薪水|薪资|薪酬|工资|奖金|提成|待遇|报酬|绩效奖")
	workQuestion   = regexp.MustCompile("工作|岗位|事业|职业|职位|职场|上班|办公|劳动|接单|公司|老板|同事")
	returnQuestion = regexp.MustCompile("收入|回报|兑现|钱呢")
	otherContext   = regexp.MustCompile("家庭|家务|家庭分工|夫妻|家人|父母|孩子|家里|退休|养老|社保|补贴|股票|房租|投资|基金|债券|股息|租金")
	skipQuestion   = regexp.MustCompile("不问|不谈|不说|不看|不想|别提|别说|不关心|不考虑|先放|不用(问|管|分析)|暂不|先不|无关|没关系")
	splitQuestion  = regexp.MustCompile("[，。？！；,!?;\\n]|只想|只关心|只问|只看|而是|想了解|但想问")
	homeQuestion   = regexp.MustCompile("家务|家庭分工|在家.{0,6}分工|家里.{0,6}分工")
	askedDirectly  = regexp.MustCompile("吗|呢|怎么|怎样|如何|是否|能否|多少|何时|什么时候|会不会|问|关心|想知道|想了解")
)

func householdTopic(text string) bool {
	return homeQuestion.MatchString(text) && !workQuestion.MatchString(text)
}

func careerIntent(question, previous string) (duty, pay bool) {
	// A salary change may just set the scene for a household question.
	// Keep separate, explicit work questions and distinguish remote work.
	context := !otherContext.MatchString(previous) && !householdTopic(previous) &&
		(workQuestion.MatchString(previous) || dutyQuestion.MatchString(previous) || payQuestion.MatchString(previous))
	// Preserve the negative before splitting on a new “想了解” request.
	clauses := splitQuestion.Split(strings.ReplaceAll(question, "不想了解", "不想问"), -1)
	home := slices.ContainsFunc(clauses, householdTopic)
	for _, clause := range clauses {
		if skipQuestion.MatchString(clause) || otherContext.MatchString(clause) || householdTopic(clause) {
			continue
		}
		if home && !askedDirectly.MatchString(clause) {
			continue
		}
		isDuty := dutyQuestion.MatchString(clause)
		context = context || workQuestion.MatchString(clause) || isDuty
		duty = duty || isDuty
		pay = pay || payQuestion.MatchString(clause) || returnQuestion.MatchString(clause) && (isDuty || context && len([]rune(clause)) <= 18)
	}
	return
}

func (b *flightBoard) careerNote(question, previous string) string {
	duty, pay := careerIntent(question, previous)
	if b == nil || !duty && !pay {
		return ""
	}
	var rows []string
	for _, line := range b.careerRows() {
		tag, row, _ := strings.Cut(line, "｜")
		if duty && strings.Contains(tag, "职责") || pay && strings.Contains(tag, "报酬") {
			rows = append(rows, row)
		}
	}
	return careerPrefix + strings.Join(rows, "\n")
}

func careerContext(facts, question, lastQuestion string) (base, note string) {
	base, board := splitFlights(facts)
	return base, board.careerNote(question, lastQuestion)
}
