package cmd

import (
	"strings"
	"testing"
)

func TestStaticAssetOrSPA(t *testing.T) {
	exists := map[string]bool{
		"bundle.js":   true,
		"index.html":  true,
		"favicon.ico": true,
		"secret":      true,
	}
	fileExists := func(name string) bool {
		if strings.Contains(name, "..") {
			t.Errorf("looked up unclean name %q", name)
		}
		return exists[name]
	}

	cases := []struct {
		path     string
		wantFile string
		wantSPA  bool
	}{
		{path: "/", wantSPA: true},
		{path: "/config", wantSPA: true},
		{path: "/alarms", wantSPA: true},
		{path: "/bundle.js", wantFile: "bundle.js"},
		{path: "/favicon.ico", wantFile: "favicon.ico"},
		{path: "/index.html", wantSPA: true},
		{path: "/../secret", wantFile: "secret"},
		// A missing asset is neither a file nor a page: the caller answers 404.
		{path: "/missing.js"},
		{path: "/static/missing.css"},
	}

	for _, tc := range cases {
		t.Run(tc.path, func(t *testing.T) {
			gotFile, spa := staticAssetOrSPA(tc.path, fileExists)
			if spa != tc.wantSPA || gotFile != tc.wantFile {
				t.Errorf("got file=%q spa=%v, want file=%q spa=%v", gotFile, spa, tc.wantFile, tc.wantSPA)
			}
		})
	}
}
