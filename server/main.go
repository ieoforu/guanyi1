package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"sync"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-webauthn/webauthn/webauthn"
	"github.com/joho/godotenv"
	_ "github.com/mattn/go-sqlite3"
)

type app struct {
	db     *sql.DB
	wa     *webauthn.WebAuthn
	origin string
	secure bool
	mu     sync.Mutex
	busy   sync.Map
	minute int64
	counts map[string]int
	ai     provider
}

func randomBytes() []byte  { b := make([]byte, 32); rand.Read(b); return b }
func token() string        { return base64.RawURLEncoding.EncodeToString(randomBytes()) }
func hash(s string) string { return fmt.Sprintf("%x", sha256.Sum256([]byte(s))) }
func now() int64           { return time.Now().Unix() }
func env(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}
func open(origin, path string) (*app, error) {
	u, e := url.Parse(origin)
	if e != nil || u.Hostname() == "" || u.User != nil || origin != u.Scheme+"://"+u.Host || (u.Scheme != "https" && !(u.Scheme == "http" && u.Hostname() == "localhost")) {
		return nil, errors.New("GUANYI_ORIGIN must be an HTTPS origin or http://localhost with optional port")
	}
	wa, e := webauthn.New(&webauthn.Config{RPDisplayName: "观易", RPID: u.Hostname(), RPOrigins: []string{origin}})
	if e != nil {
		return nil, e
	}
	abs, e := filepath.Abs(path)
	if e != nil {
		return nil, e
	}
	if e = os.MkdirAll(filepath.Dir(abs), 0700); e != nil {
		return nil, e
	}
	uri := url.URL{Scheme: "file", Path: abs, RawQuery: "_foreign_keys=on&_busy_timeout=5000&_journal_mode=WAL&_txlock=immediate"}
	db, e := sql.Open("sqlite3", uri.String())
	if e != nil {
		return nil, e
	}
	db.SetMaxOpenConns(1)
	_, e = db.Exec(schema)
	if e != nil {
		db.Close()
		return nil, e
	}
	return &app{db: db, wa: wa, origin: origin, secure: u.Scheme == "https"}, nil
}
func main() {
	syscall.Umask(0077)
	if err := godotenv.Load(); err != nil && !os.IsNotExist(err) {
		log.Fatal("invalid .env")
	}
	a, err := open(env("GUANYI_ORIGIN", "http://localhost:5173"), env("GUANYI_DB", "data/guanyi.db"))
	if err != nil {
		log.Fatal(err)
	}
	defer a.db.Close()
	if len(os.Args) > 1 {
		var code string
		switch os.Args[1] {
		case "init-admin":
			code, err = a.issue("管理员", "admin")
		case "reset-key":
			if len(os.Args) != 3 {
				log.Fatal("reset-key <account ID>")
			}
			code, err = a.reset(os.Args[2])
		default:
			log.Fatal("expected init-admin or reset-key")
		}
		if err != nil {
			log.Fatal(err)
		}
		fmt.Println(code)
		return
	}
	a.ai, err = configureProvider()
	if err != nil {
		log.Fatal(err)
	}
	srv := &http.Server{Addr: "127.0.0.1:8787", Handler: a.routes(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 12 * time.Second, WriteTimeout: 150 * time.Second, IdleTimeout: 60 * time.Second, MaxHeaderBytes: 16384}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	done := make(chan struct{})
	go func() {
		defer close(done)
		<-ctx.Done()
		deadline, cancel := context.WithTimeout(context.Background(), 125*time.Second)
		defer cancel()
		srv.Shutdown(deadline)
	}()
	log.Print("观易 API listening on ", srv.Addr)
	if err = srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
	<-done
}

func fail(c *gin.Context, status int, msg string) { c.AbortWithStatusJSON(status, gin.H{"error": msg}) }
func internal(c *gin.Context)                     { fail(c, 500, "暂时无法保存，请稍后重试") }
func deny(c *gin.Context)                         { fail(c, 403, "验证未通过，请重新开始") }
func (a *app) allow(key string, max int) bool {
	a.mu.Lock()
	defer a.mu.Unlock()
	if m := now() / 60; m != a.minute {
		a.minute = m
		a.counts = map[string]int{}
	}
	if a.counts[key] >= max || len(a.counts) > 10000 {
		return false
	}
	a.counts[key]++
	return true
}
func (a *app) guard(c *gin.Context) {
	c.Header("Cache-Control", "no-store")
	c.Header("X-Content-Type-Options", "nosniff")
	c.Header("Cross-Origin-Resource-Policy", "same-origin")
	r := c.Request
	if r.Method != "GET" && (r.Header.Get("Origin") != a.origin || c.ContentType() != "application/json") {
		deny(c)
		return
	}
	if s := r.Header.Get("Sec-Fetch-Site"); s != "" && s != "same-origin" && s != "none" {
		deny(c)
		return
	}
	ip := c.ClientIP()
	if !a.allow("all:"+ip, 180) || (strings.HasPrefix(r.URL.Path, "/api/auth/") && !a.allow("auth:"+ip, 24)) {
		fail(c, 429, "请求过于频繁，请稍后再试")
		return
	}
	r.Body = http.MaxBytesReader(c.Writer, r.Body, 96<<10)
	c.Next()
}
func (a *app) routes() *gin.Engine {
	gin.SetMode(gin.ReleaseMode)
	r := gin.New()
	r.SetTrustedProxies([]string{"127.0.0.1"})
	r.RemoteIPHeaders = []string{"X-Real-IP"}
	r.Use(gin.CustomRecoveryWithWriter(nil, func(c *gin.Context, _ any) { internal(c) }), a.guard)
	r.GET("/api/health", func(c *gin.Context) { c.JSON(200, gin.H{"ok": true}) })
	r.POST("/api/auth/start", a.begin)
	r.POST("/api/auth/finish", a.finish)
	r.POST("/api/logout", a.logout)
	r.GET("/api/share", a.shared)
	private := r.Group("/api", a.requireUser)
	private.GET("/me", a.me)
	private.GET("/readings", a.listReadings)
	private.POST("/readings", a.analyze)
	private.GET("/readings/:id", a.reading)
	private.POST("/readings/:id/share", a.share)
	private.POST("/readings/:id/remove", a.remove)
	private.POST("/readings/:id/title", a.rename)
	admin := private.Group("/admin", func(c *gin.Context) {
		if who(c).Role != "admin" {
			deny(c)
		}
	})
	admin.GET("/users", a.users)
	admin.POST("/invite", a.invite)
	admin.POST("/disable", a.disable)
	return r
}
