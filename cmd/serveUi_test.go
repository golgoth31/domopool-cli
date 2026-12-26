package cmd

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/go-resty/resty/v2"
	domopool_proto "github.com/golgoth31/domopool-proto/v2"
	"google.golang.org/protobuf/proto"
)

func testAssets() fstest.MapFS {
	return fstest.MapFS{
		"index.html": {Data: []byte("<html>{{ .DomopoolBoxHost }}</html>")},
		"bundle.js":  {Data: []byte("console.log(1)")},
	}
}

func serve(t *testing.T, boxURL, method, path, body string) *httptest.ResponseRecorder {
	t.Helper()
	server, err := newUIServer(testAssets(), resty.New().SetBaseURL(boxURL), "api/v1/config", &IndexTemplate{DomopoolBoxHost: "box"})
	if err != nil {
		t.Fatal(err)
	}
	rec := httptest.NewRecorder()
	server.ServeHTTP(rec, httptest.NewRequest(method, path, strings.NewReader(body)))
	return rec
}

func boxServer(t *testing.T, handler http.HandlerFunc) string {
	t.Helper()
	box := httptest.NewServer(handler)
	t.Cleanup(box.Close)
	return box.URL
}

func deadBox(t *testing.T) string {
	t.Helper()
	box := httptest.NewServer(http.NotFoundHandler())
	box.Close()
	return box.URL
}

func TestConfigIsProxied(t *testing.T) {
	want, err := proto.Marshal(&domopool_proto.Config{States: &domopool_proto.States{}})
	if err != nil {
		t.Fatal(err)
	}
	url := boxServer(t, func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write(want) })

	rec := serve(t, url, http.MethodGet, "/api/v1/config", "")

	if rec.Code != http.StatusOK || rec.Body.String() != string(want) {
		t.Fatalf("got %d %q", rec.Code, rec.Body.String())
	}
}

func TestConfigFailuresAnswerBadGateway(t *testing.T) {
	cases := map[string]string{
		"box unreachable": deadBox(t),
		"box error": boxServer(t, func(w http.ResponseWriter, _ *http.Request) {
			w.WriteHeader(http.StatusInternalServerError)
		}),
		"not protobuf": boxServer(t, func(w http.ResponseWriter, _ *http.Request) {
			_, _ = io.WriteString(w, "<!DOCTYPE html><html>login</html>")
		}),
		"empty body": boxServer(t, func(http.ResponseWriter, *http.Request) {}),
	}
	for name, url := range cases {
		t.Run(name, func(t *testing.T) {
			if rec := serve(t, url, http.MethodGet, "/api/v1/config", ""); rec.Code != http.StatusBadGateway {
				t.Errorf("got %d %q, want 502", rec.Code, rec.Body.String())
			}
		})
	}
}

func TestCommandIsForwardedOnce(t *testing.T) {
	calls := 0
	var gotPath, gotBody string
	url := boxServer(t, func(w http.ResponseWriter, r *http.Request) {
		calls++
		body, _ := io.ReadAll(r.Body)
		gotPath, gotBody = r.URL.Path, string(body)
		w.WriteHeader(http.StatusConflict)
		_, _ = io.WriteString(w, "relay busy")
	})

	rec := serve(t, url, http.MethodPost, "/api/v1/relay", "\x08\x01")

	if rec.Code != http.StatusConflict || rec.Body.String() != "relay busy" {
		t.Errorf("got %d %q, want the box answer", rec.Code, rec.Body.String())
	}
	if calls != 1 || gotPath != "/api/v1/relay" || gotBody != "\x08\x01" {
		t.Errorf("box got calls=%d path=%q body=%q", calls, gotPath, gotBody)
	}
}

func TestCommandToDeadBoxAnswersBadGateway(t *testing.T) {
	if rec := serve(t, deadBox(t), http.MethodPost, "/api/v1/relay", "x"); rec.Code != http.StatusBadGateway {
		t.Fatalf("got %d, want 502", rec.Code)
	}
}

func TestStaticRoutes(t *testing.T) {
	cases := []struct {
		path string
		code int
		body string
	}{
		{"/", http.StatusOK, "<html>box</html>"},
		{"/config", http.StatusOK, "<html>box</html>"},
		{"/bundle.js", http.StatusOK, "console.log(1)"},
		{"/missing.js", http.StatusNotFound, ""},
	}
	for _, tc := range cases {
		t.Run(tc.path, func(t *testing.T) {
			rec := serve(t, "http://unused", http.MethodGet, tc.path, "")
			if rec.Code != tc.code || (tc.body != "" && rec.Body.String() != tc.body) {
				t.Errorf("got %d %q", rec.Code, rec.Body.String())
			}
		})
	}
}

func TestCrossOriginCommandsAreRejected(t *testing.T) {
	cases := []struct {
		name    string
		headers map[string]string
		code    int
	}{
		{"cross-site fetch", map[string]string{"Sec-Fetch-Site": "cross-site"}, http.StatusForbidden},
		{"foreign origin over plain HTTP", map[string]string{"Origin": "http://evil.test"}, http.StatusForbidden},
		{"same origin", map[string]string{"Origin": "http://example.com"}, http.StatusOK},
		{"non-browser client", nil, http.StatusOK},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			calls := 0
			url := boxServer(t, func(http.ResponseWriter, *http.Request) { calls++ })
			server, err := newUIServer(testAssets(), resty.New().SetBaseURL(url), "api/v1/config", &IndexTemplate{})
			if err != nil {
				t.Fatal(err)
			}
			// httptest requests carry Host: example.com.
			req := httptest.NewRequest(http.MethodPost, "/api/v1/relay", strings.NewReader("x"))
			for key, value := range tc.headers {
				req.Header.Set(key, value)
			}
			rec := httptest.NewRecorder()

			server.ServeHTTP(rec, req)

			if rec.Code != tc.code || (calls == 1) != (tc.code == http.StatusOK) {
				t.Errorf("got %d with %d box calls, want %d", rec.Code, calls, tc.code)
			}
		})
	}
}
