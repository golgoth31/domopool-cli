package cmd

import (
	"path"
	"strings"
)

// staticAssetOrSPA maps a URL path to an embedded file, or reports that the
// dashboard page must be served. A missing path with an extension is neither.
func staticAssetOrSPA(urlPath string, fileExists func(string) bool) (string, bool) {
	// Cleaning a rooted path removes every "..".
	rel := strings.TrimPrefix(path.Clean("/"+urlPath), "/")
	if rel == "" || rel == "index.html" {
		return "", true
	}
	if fileExists(rel) {
		return rel, false
	}
	return "", path.Ext(rel) == ""
}
