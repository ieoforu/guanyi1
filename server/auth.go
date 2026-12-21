package main

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/go-webauthn/webauthn/protocol"
	"github.com/go-webauthn/webauthn/webauthn"
)

type account struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Role string `json:"role"`
	pass webauthn.Credential
}

func (u account) WebAuthnID() []byte          { return []byte(u.ID) }
func (u account) WebAuthnName() string        { return u.Name }
func (u account) WebAuthnDisplayName() string { return u.Name }
func (u account) WebAuthnCredentials() []webauthn.Credential {
	if u.pass.ID == nil {
		return nil
	}
	return []webauthn.Credential{u.pass}
}

func (a *app) issue(name, role string) (string, error) {
	code := token()
	_, err := a.db.Exec("INSERT INTO users(id,name,role,invite,until) VALUES(?,?,?,?,?)", token(), name, role, hash(code), now()+900)
	return code, err
}

// Only the server operator can recover a lost key. Invalidate access before re-enrolment.
func (a *app) reset(id string) (string, error) {
	tx, e := a.db.Begin()
	if e != nil {
		return "", e
	}
	defer tx.Rollback()
	code := token()
	if e = tx.QueryRow("UPDATE users SET invite=?,until=?,credential=NULL WHERE (id=? OR (role='admin' AND ?='admin')) AND disabled=0 RETURNING id", hash(code), now()+900, id, id).Scan(&id); e != nil {
		return "", e
	}
	if _, e = tx.Exec("DELETE FROM sessions WHERE uid=?", id); e != nil {
		return "", e
	}
	return code, tx.Commit()
}
func (a *app) cookieName(k string) string {
	if a.secure {
		return "__Host-guanyi-" + k
	}
	return "guanyi-dev-" + k
}
func (a *app) cookie(c *gin.Context, k, v string, seconds int) {
	http.SetCookie(c.Writer, &http.Cookie{Name: a.cookieName(k), Value: v, MaxAge: seconds, Secure: a.secure, HttpOnly: true, SameSite: http.SameSiteStrictMode, Path: "/"})
}
func (a *app) lookup(c *gin.Context, k string) string {
	raw, _ := c.Cookie(a.cookieName(k))
	return hash(raw)
}
func (a *app) pending(code string) (u account, err error) {
	err = a.db.QueryRow("SELECT id,name,role FROM users WHERE invite=? AND until>? AND credential IS NULL AND disabled=0", code, now()).Scan(&u.ID, &u.Name, &u.Role)
	return
}
func (a *app) begin(c *gin.Context) {
	var req struct{ Code string }
	if c.ShouldBindJSON(&req) != nil {
		deny(c)
		return
	}
	var opts any
	var session *webauthn.SessionData
	var e error
	invite := ""
	if code := strings.TrimSpace(req.Code); code != "" {
		invite = hash(code)
		u, err := a.pending(invite)
		if err != nil {
			fail(c, 403, "邀请码无效、已使用或已过期")
			return
		}
		opts, session, e = a.wa.BeginRegistration(u, webauthn.WithAuthenticatorSelection(protocol.AuthenticatorSelection{UserVerification: protocol.VerificationRequired}), webauthn.WithResidentKeyRequirement(protocol.ResidentKeyRequirementRequired))
	} else {
		opts, session, e = a.wa.BeginDiscoverableLogin(webauthn.WithUserVerification(protocol.VerificationRequired))
	}
	if e != nil {
		internal(c)
		return
	}
	raw, e := json.Marshal(session)
	if e != nil {
		internal(c)
		return
	}
	id := token()
	a.db.Exec("DELETE FROM ceremonies WHERE expires<=?", now())
	a.db.Exec("DELETE FROM sessions WHERE expires<=?", now())
	_, e = a.db.Exec("INSERT INTO ceremonies VALUES (?,?,?,?)", hash(id), invite, raw, now()+180)
	if e != nil {
		internal(c)
		return
	}
	a.cookie(c, "flow", id, 180)
	c.JSON(200, opts)
}

func (a *app) finish(c *gin.Context) {
	var raw, prior []byte
	var invite string
	var session webauthn.SessionData
	e := a.db.QueryRow("DELETE FROM ceremonies WHERE id=? AND expires>? RETURNING invite,data", a.lookup(c, "flow"), now()).Scan(&invite, &raw)
	a.cookie(c, "flow", "", -1)
	if e != nil || json.Unmarshal(raw, &session) != nil {
		deny(c)
		return
	}
	var u account
	var pass *webauthn.Credential
	if invite != "" {
		u, e = a.pending(invite)
		if e == nil {
			pass, e = a.wa.FinishRegistration(u, session, c.Request)
		}
	} else {
		_, pass, e = a.wa.FinishPasskeyLogin(func(id, handle []byte) (webauthn.User, error) {
			err := a.db.QueryRow("SELECT id,name,role,credential FROM users WHERE id=? AND disabled=0", string(handle)).Scan(&u.ID, &u.Name, &u.Role, &prior)
			if err != nil || json.Unmarshal(prior, &u.pass) != nil || !bytes.Equal(id, u.pass.ID) {
				return nil, errors.New("unknown credential")
			}
			return u, nil
		}, session, c.Request)
	}
	if e != nil || pass == nil || pass.Authenticator.CloneWarning || !pass.Flags.UserVerified {
		deny(c)
		return
	}
	data, e := json.Marshal(pass)
	if e != nil {
		internal(c)
		return
	}
	tx, e := a.db.Begin()
	if e != nil {
		internal(c)
		return
	}
	defer tx.Rollback()
	var res sql.Result
	if invite != "" {
		res, e = tx.Exec("UPDATE users SET credential=?,invite=NULL,until=NULL WHERE id=? AND invite=? AND until>? AND disabled=0", data, u.ID, invite, now())
	} else {
		res, e = tx.Exec("UPDATE users SET credential=? WHERE id=? AND credential=? AND disabled=0", data, u.ID, prior)
	}
	if e != nil {
		internal(c)
		return
	}
	if n, _ := res.RowsAffected(); n != 1 {
		deny(c)
		return
	}
	const ttl = 30 * 86400
	key := token()
	if _, e = tx.Exec("DELETE FROM sessions WHERE id=?", a.lookup(c, "sid")); e != nil {
		internal(c)
		return
	}
	if _, e = tx.Exec("INSERT INTO sessions VALUES(?,?,?)", hash(key), u.ID, now()+ttl); e != nil || tx.Commit() != nil {
		internal(c)
		return
	}
	a.cookie(c, "sid", key, ttl)
	c.JSON(200, u)
}
func (a *app) requireUser(c *gin.Context) {
	var u account
	e := a.db.QueryRow("SELECT u.id,u.name,u.role FROM sessions s JOIN users u ON s.uid=u.id WHERE s.id=? AND s.expires>? AND u.disabled=0 AND u.credential IS NOT NULL", a.lookup(c, "sid"), now()).Scan(&u.ID, &u.Name, &u.Role)
	if e != nil {
		fail(c, 401, "请使用通行密钥解锁")
		return
	}
	c.Set("account", u)
}
func who(c *gin.Context) account { return c.MustGet("account").(account) }
func (a *app) logout(c *gin.Context) {
	if _, e := a.db.Exec("DELETE FROM sessions WHERE id=?", a.lookup(c, "sid")); e != nil {
		internal(c)
		return
	}
	a.cookie(c, "sid", "", -1)
	c.JSON(200, gin.H{"ok": true})
}
func (a *app) users(c *gin.Context) {
	rows, e := a.db.Query("SELECT id,name,CASE WHEN disabled THEN '已停用' WHEN credential IS NOT NULL THEN '已激活' WHEN until>? THEN '待激活' ELSE '已过期' END FROM users WHERE role='member' ORDER BY rowid DESC", now())
	if e != nil {
		internal(c)
		return
	}
	defer rows.Close()
	out := []gin.H{}
	for rows.Next() {
		var id, name, state string
		if rows.Scan(&id, &name, &state) != nil {
			internal(c)
			return
		}
		out = append(out, gin.H{"id": id, "name": name, "state": state})
	}
	if rows.Err() != nil {
		internal(c)
		return
	}
	c.JSON(200, out)
}
func (a *app) invite(c *gin.Context) {
	var req struct{ Name string }
	if c.ShouldBindJSON(&req) != nil || strings.TrimSpace(req.Name) == "" || utf8.RuneCountInString(req.Name) > 24 {
		fail(c, 400, "请输入 1 到 24 字的称呼")
		return
	}
	code, e := a.issue(strings.TrimSpace(req.Name), "member")
	if e != nil {
		internal(c)
		return
	}
	c.JSON(200, gin.H{"code": code})
}
func (a *app) disable(c *gin.Context) {
	var req struct{ ID string }
	if c.ShouldBindJSON(&req) != nil {
		deny(c)
		return
	}
	tx, e := a.db.Begin()
	if e != nil {
		internal(c)
		return
	}
	defer tx.Rollback()
	var id string
	if tx.QueryRow("UPDATE users SET disabled=1,invite=NULL,credential=NULL WHERE id=? AND role='member' RETURNING id", req.ID).Scan(&id) != nil {
		deny(c)
		return
	}
	if _, e = tx.Exec("DELETE FROM sessions WHERE uid=?", id); e != nil {
		internal(c)
		return
	}
	if _, e = tx.Exec("UPDATE readings SET link=NULL,until=NULL WHERE uid=?", id); e != nil || tx.Commit() != nil {
		internal(c)
		return
	}
	c.JSON(200, gin.H{"ok": true})
}
