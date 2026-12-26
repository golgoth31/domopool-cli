package cmd

import "testing"

func TestStaticAssetOrSPA(t *testing.T) {
	exists := map[string]bool{
		"bundle.js":   true,
		"index.html":  true,
		"favicon.ico": true,
	}
	fileExists := func(name string) bool { return exists[name] }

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
		{path: "/../secret", wantSPA: true},
	}

	for _, tc := range cases {
		gotFile, spa := staticAssetOrSPA(tc.path, fileExists)
		if spa != tc.wantSPA || gotFile != tc.wantFile {
			t.Fatalf("%s: got file=%q spa=%v, want file=%q spa=%v", tc.path, gotFile, spa, tc.wantFile, tc.wantSPA)
		}
	}
}
