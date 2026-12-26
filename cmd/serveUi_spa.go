package cmd

import (
	"path"
	"strings"
)

func staticAssetOrSPA(urlPath string, fileExists func(string) bool) (string, bool) {
	cleaned := path.Clean("/" + urlPath)
	if cleaned == "/" || cleaned == "/index.html" {
		return "", true
	}

	rel := strings.TrimPrefix(cleaned, "/")
	if rel == "." || strings.HasPrefix(rel, "..") {
		return "", true
	}
	if fileExists(rel) {
		return rel, false
	}
	return "", true
}
