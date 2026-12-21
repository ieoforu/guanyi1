package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
)

func loginFixture(t *testing.T, a *app, uid, role string) string {
	t.Helper()
	sid := token()
	if _, err := a.db.Exec("INSERT INTO users(id,name,role,credential) VALUES (?,?,?,?)", uid, "测试", role, []byte("{}")); err != nil {
		t.Fatal(err)
	}
	if _, err := a.db.Exec("INSERT INTO sessions VALUES (?,?,?)", hash(sid), uid, now()+60); err != nil {
		t.Fatal(err)
	}
	return sid
}
func request(t *testing.T, a *app, sid, path, body string, status int) *httptest.ResponseRecorder {
	t.Helper()
	method := "GET"
	if body != "" {
		method = "POST"
	}
	r := httptest.NewRequest(method, "/api/"+path, bytes.NewBufferString(body))
	if sid != "" {
		r.AddCookie(&http.Cookie{Name: a.cookieName("sid"), Value: sid})
	}
	r.Header.Set("Origin", a.origin)
	r.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	a.routes().ServeHTTP(w, r)
	if w.Code != status || w.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("%s %d wanted %d", path, w.Code, status)
	}
	return w
}
func TestAccess(t *testing.T) {
	a := testApp(t)
	admin := loginFixture(t, a, "owner", "admin")
	member := loginFixture(t, a, "friend", "member")
	request(t, a, "", "readings", "{}", 401)
	request(t, a, member, "admin/users", "", 403)
	request(t, a, member, "admin/invite", `{"name":"bad"}`, 403)
	request(t, a, admin, "admin/disable", `{"id":"owner"}`, 403)
	request(t, a, admin, "admin/invite", `{"name":"reader","role":"admin"}`, 200)
	var role string
	if err := a.db.QueryRow("SELECT role FROM users WHERE invite IS NOT NULL").Scan(&role); err != nil || role != "member" {
		t.Fatal("invite privilege")
	}
	r := httptest.NewRequest("POST", "/api/logout", strings.NewReader("{}"))
	r.Header.Set("Origin", "https://other.example")
	r.Header.Set("Content-Type", "application/json")
	r.AddCookie(&http.Cookie{Name: a.cookieName("sid"), Value: admin})
	w := httptest.NewRecorder()
	a.routes().ServeHTTP(w, r)
	if w.Code != 403 {
		t.Fatal("unexpected origin")
	}
	request(t, a, admin, "me", "", 200)
	if _, e := a.reset("admin"); e != nil {
		t.Fatal(e)
	}
	request(t, a, admin, "me", "", 401)
	request(t, a, member, "logout", "{}", 200)
	request(t, a, member, "me", "", 401)
}
func TestInvitationExpiry(t *testing.T) {
	a := testApp(t)
	code, e := a.issue("管理员", "admin")
	if e != nil {
		t.Fatal(e)
	}
	if _, e = a.issue("重复", "admin"); e == nil {
		t.Fatal("second admin")
	}
	w := request(t, a, "", "auth/start", `{"code":"`+code+`"}`, 200)
	if !strings.Contains(w.Body.String(), `"userVerification":"required"`) || strings.Contains(w.Body.String(), code) {
		t.Fatal("expected user verification and no invite")
	}
	a.db.Exec("UPDATE users SET until=?", now()-1)
	request(t, a, "", "auth/start", `{"code":"`+code+`"}`, 403)
}
func TestReadingPrivacyAndCache(t *testing.T) {
	a := testApp(t)
	sid := loginFixture(t, a, "reader", "member")
	other := loginFixture(t, a, "owner", "admin")
	payload := `{"question":"private","facts":"十二宫测试","title":"test"}`
	request(t, a, sid, "readings", payload, 200)
	w := request(t, a, sid, "readings", payload, 200)
	if !strings.Contains(w.Body.String(), `"cached":true`) {
		t.Fatal("expected cache hit")
	}
	var n, cost int
	if e := a.db.QueryRow("SELECT COUNT(*),SUM(amount) FROM charges").Scan(&n, &cost); e != nil || n != 1 || cost != 360 {
		t.Fatal(n, cost, e)
	}
	var id string
	if e := a.db.QueryRow("SELECT id FROM readings").Scan(&id); e != nil {
		t.Fatal(e)
	}
	path := "readings/" + id
	request(t, a, other, path, "", 404)
	request(t, a, other, path+"/remove", "{}", 404)
	request(t, a, other, path+"/share", `{"text":"abc"}`, 404)
	request(t, a, other, "readings", `{"id":"`+id+`","question":"abc"}`, 404)
	w = request(t, a, sid, path+"/share", `{"text":"edited"}`, 200)
	var share struct{ Token string }
	if json.Unmarshal(w.Body.Bytes(), &share) != nil || len(share.Token) < 40 {
		t.Fatal("share token missing")
	}
	check := func(status int) {
		r := httptest.NewRequest("GET", "/api/share", nil)
		r.Header.Set("X-Guanyi-Share", share.Token)
		w := httptest.NewRecorder()
		a.routes().ServeHTTP(w, r)
		if w.Code != status || status == 200 && w.Body.String() != `{"text":"edited"}` {
			t.Fatal("share privacy", w.Code)
		}
	}
	check(200)
	request(t, a, sid, path+"/share", `{"revoke":true}`, 200)
	check(404)
	request(t, a, sid, path+"/remove", "{}", 200)
	request(t, a, sid, path, "", 404)
}
func TestAtomicBudget(t *testing.T) {
	a := testApp(t)
	loginFixture(t, a, "one", "admin")
	var group sync.WaitGroup
	for i := 0; i < 10; i++ {
		group.Add(1)
		go func() {
			defer group.Done()
			if _, e := a.reserve("one", dailyLimit/2); e != nil && e != errLimit {
				t.Error(e)
			}
		}()
	}
	group.Wait()
	var sum int64
	if e := a.db.QueryRow("SELECT SUM(amount) FROM charges").Scan(&sum); e != nil || sum != dailyLimit {
		t.Fatal(sum, e)
	}
	a.db.Exec("UPDATE charges SET stamp=0,amount=?", totalLimit/2)
	if _, e := a.reserve("one", 1); e != errLimit {
		t.Fatal("lifetime cap")
	}
}
func TestUnavailable(t *testing.T) {
	a := testApp(t)
	s := loginFixture(t, a, "friend", "member")
	a.ai = provider{}
	request(t, a, s, "readings", `{"title":"test","facts":"十二宫","question":"?"}`, 503)
	var n int
	if e := a.db.QueryRow("SELECT COUNT(*) FROM charges").Scan(&n); e != nil || n != 0 {
		t.Fatal("unexpected charge")
	}
}
