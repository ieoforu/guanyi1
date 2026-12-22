package main

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
)

const dailyLimit = 2000000
const totalLimit = 20000000
const usageSQL = "SELECT COALESCE(SUM(CASE WHEN stamp>=? THEN amount ELSE 0 END),0),COALESCE(SUM(amount),0) FROM charges"

func dayStart() int64 { return (now()+28800)/86400*86400 - 28800 }
func (a *app) me(c *gin.Context) {
	u := who(c)
	reply := gin.H{"user": u, "ai": a.ai.client != nil}
	if u.Role == "admin" {
		var today, total int64
		if e := a.db.QueryRow(usageSQL, dayStart()).Scan(&today, &total); e != nil {
			internal(c)
			return
		}
		reply["budget"] = gin.H{"today": today, "total": total, "dayLimit": dailyLimit, "limit": totalLimit}
	}
	c.JSON(200, reply)
}
func (a *app) listReadings(c *gin.Context) {
	rows, e := a.db.Query("SELECT id,title,created,COALESCE(until,0) FROM readings WHERE uid=? ORDER BY rowid DESC", who(c).ID)
	if e != nil {
		internal(c)
		return
	}
	defer rows.Close()
	out := []gin.H{}
	for rows.Next() {
		var id, title string
		var created, until int64
		if rows.Scan(&id, &title, &created, &until) != nil {
			internal(c)
			return
		}
		out = append(out, gin.H{"id": id, "title": title, "created": created, "until": until})
	}
	if rows.Err() != nil {
		internal(c)
		return
	}
	c.JSON(200, out)
}

type record struct {
	ID           string    `json:"id"`
	Title        string    `json:"title"`
	Facts        string    `json:"facts"`
	Conversation []message `json:"conversation"`
	Until        int64     `json:"until"`
	Excerpt      string    `json:"excerpt"`
}

func (a *app) find(id, uid string) (r record, e error) {
	var history string
	e = a.db.QueryRow("SELECT id,title,facts,conversation,COALESCE(until,0),COALESCE(excerpt,'') FROM readings WHERE id=? AND uid=?", id, uid).Scan(&r.ID, &r.Title, &r.Facts, &history, &r.Until, &r.Excerpt)
	if e == nil {
		e = json.Unmarshal([]byte(history), &r.Conversation)
	}
	return
}
func missing(c *gin.Context) { fail(c, 404, "没有这份记录，或链接已失效") }
func (a *app) reading(c *gin.Context) {
	r, e := a.find(c.Param("id"), who(c).ID)
	if e != nil {
		missing(c)
		return
	}
	c.JSON(200, r)
}

// A local title is never sent to the model or included in shared excerpts.
func (a *app) rename(c *gin.Context) {
	var req struct{ Title string }
	if c.ShouldBindJSON(&req) != nil || strings.TrimSpace(req.Title) == "" || utf8.RuneCountInString(req.Title) > 48 {
		fail(c, 400, "标题需为 1 到 48 字")
		return
	}
	result, e := a.db.Exec("UPDATE readings SET title=? WHERE id=? AND uid=?", strings.TrimSpace(req.Title), c.Param("id"), who(c).ID)
	if e != nil {
		internal(c)
		return
	}
	if n, _ := result.RowsAffected(); n != 1 {
		missing(c)
		return
	}
	c.JSON(200, gin.H{"ok": true})
}
func (a *app) remove(c *gin.Context) {
	res, e := a.db.Exec("DELETE FROM readings WHERE id=? AND uid=?", c.Param("id"), who(c).ID)
	if e != nil {
		internal(c)
		return
	}
	if n, _ := res.RowsAffected(); n != 1 {
		missing(c)
		return
	}
	c.JSON(200, gin.H{"ok": true})
}

// A share is a frozen, explicitly reviewed excerpt. Chat history is never public.
func (a *app) share(c *gin.Context) {
	var req struct {
		Text   string
		Revoke bool
	}
	if c.ShouldBindJSON(&req) != nil || len(req.Text) > 40000 || (!req.Revoke && strings.TrimSpace(req.Text) == "") {
		fail(c, 400, "请核对分享正文")
		return
	}
	var link, excerpt any
	var key string
	var until int64
	if !req.Revoke {
		key = token()
		link = hash(key)
		excerpt = req.Text
		until = now() + 7*86400
	}
	res, e := a.db.Exec("UPDATE readings SET link=?,until=?,excerpt=? WHERE id=? AND uid=? AND EXISTS (SELECT 1 FROM users WHERE id=uid AND disabled=0)", link, until, excerpt, c.Param("id"), who(c).ID)
	if e != nil {
		internal(c)
		return
	}
	if n, _ := res.RowsAffected(); n != 1 {
		missing(c)
		return
	}
	c.JSON(200, gin.H{"token": key, "until": until})
}
func (a *app) shared(c *gin.Context) {
	var excerpt string
	if a.db.QueryRow("SELECT excerpt FROM readings JOIN users ON users.id=uid WHERE link=? AND readings.until>? AND disabled=0", hash(c.GetHeader("X-Guanyi-Share")), now()).Scan(&excerpt) != nil {
		missing(c)
		return
	}
	c.JSON(200, gin.H{"text": excerpt})
}

var errLimit = errors.New("budget limit")

func (a *app) reserve(uid string, ceiling int64) (string, error) {
	tx, e := a.db.Begin()
	if e != nil {
		return "", e
	}
	defer tx.Rollback()
	var today, total int64
	if e = tx.QueryRow(usageSQL, dayStart()).Scan(&today, &total); e != nil {
		return "", e
	}
	if today+ceiling > dailyLimit || total+ceiling > totalLimit {
		return "", errLimit
	}
	id := token()
	_, e = tx.Exec("INSERT INTO charges(id,uid,stamp,amount) VALUES(?,?,?,?)", id, uid, now(), ceiling)
	if e != nil {
		return "", e
	}
	return id, tx.Commit()
}

type question struct{ ID, Title, Facts, Question string }

func event(c *gin.Context, v gin.H) error {
	data, _ := json.Marshal(v)
	_, err := fmt.Fprintf(c.Writer, "data: %s\n\n", data)
	c.Writer.Flush()
	return err
}
func (a *app) analyze(c *gin.Context) {
	uid := who(c).ID
	if !a.allow("ask:"+uid, 5) {
		fail(c, 429, "每分钟最多提交 5 次")
		return
	}
	if _, busy := a.busy.LoadOrStore(uid, true); busy {
		fail(c, 409, "已有解读正在生成")
		return
	}
	defer a.busy.Delete(uid)
	var req question
	if c.ShouldBindJSON(&req) != nil || len(req.Facts) > 18000 || utf8.RuneCountInString(req.Question) > 500 || utf8.RuneCountInString(req.Title) > 48 || strings.TrimSpace(req.Question) == "" {
		fail(c, 400, "请检查命盘和问题长度")
		return
	}
	p := a.ai
	var r record
	var e error
	tag := ""
	if req.ID != "" {
		r, e = a.find(req.ID, uid)
		if e != nil {
			missing(c)
			return
		}
		if len(r.Conversation) >= 20 {
			fail(c, 400, "本次解读已满十轮，请另开一份")
			return
		}
	} else {
		if !strings.HasPrefix(req.Facts, "十二宫") || req.Title == "" {
			fail(c, 400, "缺少命盘")
			return
		}
		r = record{ID: token(), Title: req.Title, Facts: req.Facts}
	}
	lastQuestion := ""
	if n := len(r.Conversation); n >= 2 {
		lastQuestion = r.Conversation[n-2].Content
	}
	base, note := careerContext(r.Facts, req.Question, lastQuestion)
	refs := chartReferences(base)
	if refs == nil {
		note = ""
	}
	guide := readingGuide(base, req.ID != "")
	if note != "" {
		guide += "\n" + careerGuide
	}
	comparison := strings.Contains(note, "对照：教学表取")
	if comparison {
		guide += "\n" + careerComparisonGuide
	}
	if req.ID == "" {
		tag = hash(guide + "\x00" + p.model + "\x00" + req.Facts + "\x00" + req.Question)
		var id string
		e = a.db.QueryRow("SELECT id FROM readings WHERE uid=? AND cache=?", uid, tag).Scan(&id)
		if e == nil {
			c.Header("Content-Type", "text/event-stream")
			event(c, gin.H{"id": id, "cached": true})
			return
		}
		if !errors.Is(e, sql.ErrNoRows) {
			internal(c)
			return
		}
	}
	if p.client == nil {
		fail(c, 503, "深度解盘尚未启用，基础解盘可正常使用")
		return
	}
	r.Conversation = append(r.Conversation, message{"user", req.Question})
	messages := append([]message{{"system", guide}}, r.Conversation...)
	// Earlier answers remain conversational context; their selected paths
	// belong to those turns and must not become new reference rows.
	for i, m := range messages {
		if m.Role == "assistant" && strings.HasPrefix(m.Content, careerPrefix) {
			if _, body, ok := strings.Cut(m.Content, "\n\n"); ok {
				messages[i].Content = body
			}
		}
	}
	messages[1].Content = "命盘资料\n" + base + "\n提问\n" + messages[1].Content
	if note != "" {
		last := len(messages) - 1
		messages[last].Content += "\n" + note
	}
	payload, _ := json.Marshal(gin.H{"model": p.model, "messages": messages, "max_tokens": maxOutput, "stream": true, "stream_options": gin.H{"include_usage": true}, "thinking": gin.H{"type": "disabled"}})
	if len(payload) > 56000 {
		fail(c, 400, "对话过长，请重新开始一次解读")
		return
	}
	// Reserve at the uncached price, one input token per byte plus framing.
	charge, e := a.reserve(uid, int64(len(payload)+1024)*p.input+maxOutput*p.output)
	if errors.Is(e, errLimit) {
		fail(c, 429, "剩余额度不足以完成这次解读")
		return
	}
	if e != nil {
		internal(c)
		return
	}
	c.Header("Content-Type", "text/event-stream; charset=utf-8")
	c.Header("X-Accel-Buffering", "no")
	stream := readingStream{
		refs: refs, careerNote: note, comparison: comparison, question: req.Question, follow: req.ID != "",
		seen: make(map[string]bool),
		emit: func(delta string) error { return event(c, gin.H{"delta": delta}) },
	}
	cost, e := p.generate(c.Request.Context(), payload, stream.write)
	if e == nil {
		e = stream.flush()
	}
	if e != nil {
		event(c, gin.H{"error": "解读中断，未保存。暂保留本次预扣额度，请核对后再试。"})
		return
	}
	if _, e = a.db.Exec("UPDATE charges SET amount=?,settled=1 WHERE id=?", cost, charge); e != nil {
		event(c, gin.H{"error": "额度结算失败，请联系管理员"})
		return
	}
	if stream.answer.Len() == 0 {
		event(c, gin.H{"error": "本次回答未通过盘面核对，未保存。已按实际用量结算。"})
		return
	}
	r.Conversation = append(r.Conversation, message{"assistant", stream.answer.String()})
	history, _ := json.Marshal(r.Conversation)
	var result sql.Result
	if req.ID == "" {
		result, e = a.db.Exec("INSERT INTO readings(id,uid,created,title,facts,conversation,cache) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND disabled=0)", r.ID, uid, time.Now().Unix(), r.Title, r.Facts, string(history), tag, uid)
	} else {
		result, e = a.db.Exec("UPDATE readings SET conversation=? WHERE uid=? AND id=? AND EXISTS (SELECT 1 FROM users WHERE id=uid AND disabled=0)", string(history), uid, r.ID)
	}
	if e == nil {
		if n, _ := result.RowsAffected(); n == 1 {
			event(c, gin.H{"id": r.ID})
			return
		}
	}
	event(c, gin.H{"error": "未能写入档案，可能已删除或权限已变更"})
}
