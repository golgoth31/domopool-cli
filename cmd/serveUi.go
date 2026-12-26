/*
Copyright © 2020 NAME HERE <EMAIL ADDRESS>

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

	http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/
package cmd

import (
	"fmt"
	"io"
	"io/fs"
	"mime"
	"net/http"
	"path"
	"text/template"

	"github.com/golgoth31/domopool-cli/internal/domoClient"
	"github.com/golgoth31/domopool-cli/internal/domoConfig"
	logger "github.com/golgoth31/domopool-cli/internal/log"
	"github.com/labstack/echo/v5"
	"github.com/spf13/cobra"
	"github.com/spf13/viper"
	"google.golang.org/protobuf/proto"
)

// serveUiCmd represents the serveUi command
var serveUiCmd = &cobra.Command{
	Use:   "serveUi",
	Short: "Server mode to access web UI.",
	Run: func(cmd *cobra.Command, args []string) {
		port, _ := cmd.Flags().GetInt("port")
		e := echo.New()
		templateString, err := web.ReadFile("web/build/index.html")
		if err != nil {
			logger.StdLog.Fatal().Err(err).Msg("Unable to template index.html")
		}

		box := &IndexTemplate{
			DomopoolBoxHost:   viper.GetString("boxHost"),
			DomopoolBoxPort:   viper.GetInt("boxPort"),
			DomopoolBoxScheme: viper.GetString("boxScheme"),
		}
		t := &Template{
			templates: template.Must(template.New("index").Parse(string(templateString))),
		}
		e.Renderer = t
		web2root, err := fs.Sub(web, "web/build")
		if err != nil {
			logger.StdLog.Fatal().Err(err).Msg("Unable to read sub path")
		}
		e.GET(
			"/api/*",
			func(c *echo.Context) error {
				config := domoConfig.GetConfig()
				body, _ := proto.Marshal(config)
				return c.Blob(http.StatusOK, "text/plain", body)
			},
		)
		e.POST(
			"/api/*",
			func(c *echo.Context) error {
				client := domoClient.NewClient()
				resp := client.Post(c.Request().URL.RequestURI(), c.Request().Body)
				if resp.StatusCode() != 200 {
					return c.String(resp.StatusCode(), resp.Status())
				}
				contentType := resp.Header().Get("Content-Type")
				if contentType == "" {
					contentType = "text/plain"
				}
				return c.Blob(http.StatusOK, contentType, resp.Body())
			},
		)
		serveIndex := func(c *echo.Context) error {
			return c.Render(http.StatusOK, "index", box)
		}
		e.GET("/", serveIndex)
		e.GET(
			"/*",
			func(c *echo.Context) error {
				fileName, spa := staticAssetOrSPA(c.Request().URL.Path, func(name string) bool {
					file, err := web2root.Open(name)
					if err != nil {
						return false
					}
					defer file.Close()
					info, err := file.Stat()
					return err == nil && !info.IsDir()
				})
				if spa {
					return serveIndex(c)
				}
				data, err := fs.ReadFile(web2root, fileName)
				if err != nil {
					return serveIndex(c)
				}
				contentType := mime.TypeByExtension(path.Ext(fileName))
				if contentType == "" {
					contentType = http.DetectContentType(data)
				}
				return c.Blob(http.StatusOK, contentType, data)
			},
		)

		if err := e.Start(fmt.Sprintf(":%d", port)); err != nil {
			logger.StdLog.Fatal().Err(err).Msg("Unable to start UI server")
		}
	},
}

type IndexTemplate struct {
	DomopoolBoxHost   string
	DomopoolBoxPort   int
	DomopoolBoxScheme string
}
type Template struct {
	templates *template.Template
}

func (t *Template) Render(c *echo.Context, w io.Writer, name string, data any) error {
	return t.templates.ExecuteTemplate(w, name, data)
}

func init() {
	rootCmd.AddCommand(serveUiCmd)
	serveUiCmd.Flags().IntP("port", "p", 8080, "port to listen on")
}
