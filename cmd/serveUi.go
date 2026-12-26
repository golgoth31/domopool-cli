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

	"github.com/go-resty/resty/v2"
	"github.com/golgoth31/domopool-cli/internal/domoClient"
	logger "github.com/golgoth31/domopool-cli/internal/log"
	domopool_proto "github.com/golgoth31/domopool-proto/v2"
	"github.com/labstack/echo/v5"
	"github.com/labstack/echo/v5/middleware"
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
		assets, err := fs.Sub(web, "web/build")
		if err != nil {
			logger.StdLog.Fatal().Err(err).Msg("Unable to read sub path")
		}
		e, err := newUIServer(
			assets,
			domoClient.NewProxyClient(),
			fmt.Sprintf("api/%s/%s", viper.GetString("api.version"), viper.GetString("api.path.config")),
			&IndexTemplate{
				DomopoolBoxHost:   viper.GetString("boxHost"),
				DomopoolBoxPort:   viper.GetInt("boxPort"),
				DomopoolBoxScheme: viper.GetString("boxScheme"),
			},
		)
		if err != nil {
			logger.StdLog.Fatal().Err(err).Msg("Unable to template index.html")
		}
		if err := e.Start(fmt.Sprintf(":%d", port)); err != nil {
			logger.StdLog.Fatal().Err(err).Msg("Unable to start UI server")
		}
	},
}

// newUIServer serves the embedded dashboard and proxies /api/* to the box.
// A box failure is answered with an error status and never stops the server.
func newUIServer(assets fs.FS, box *resty.Client, configPath string, index *IndexTemplate) (*echo.Echo, error) {
	templateString, err := fs.ReadFile(assets, "index.html")
	if err != nil {
		return nil, err
	}
	parsed, err := template.New("index").Parse(string(templateString))
	if err != nil {
		return nil, err
	}

	e := echo.New()
	e.Use(middleware.Recover())
	e.Renderer = &Template{templates: parsed}

	e.GET("/api/*", func(c *echo.Context) error {
		resp, err := box.R().SetContext(c.Request().Context()).Get(configPath)
		if err != nil {
			return badGateway(c, "Unable to reach domopool box", err)
		}
		if resp.StatusCode() != http.StatusOK {
			return badGateway(c, "Domopool box answered "+resp.Status(), nil)
		}
		body := resp.Body()
		if len(body) == 0 {
			return badGateway(c, "Domopool box sent an empty configuration", nil)
		}
		if err := proto.Unmarshal(body, &domopool_proto.Config{}); err != nil {
			return badGateway(c, "Domopool box sent an invalid configuration", err)
		}
		return c.Blob(http.StatusOK, "application/octet-stream", body)
	})

	// Another web page must not be able to drive the relays through this proxy.
	crossOrigin := http.NewCrossOriginProtection()
	e.POST("/api/*", func(c *echo.Context) error {
		if err := crossOrigin.Check(c.Request()); err != nil {
			logger.StdLog.Warn().Err(err).Str("origin", c.Request().Header.Get("Origin")).Msg("Command rejected")
			return c.String(http.StatusForbidden, "Cross-origin command rejected")
		}
		body, err := io.ReadAll(io.LimitReader(c.Request().Body, maxCommandSize))
		if err != nil {
			return c.String(http.StatusBadRequest, "Unable to read command")
		}
		uri := c.Request().URL.RequestURI()
		resp, err := box.R().SetContext(c.Request().Context()).SetBody(body).Post(uri)
		if err != nil {
			return badGateway(c, "Unable to reach domopool box, command state unknown", err)
		}
		logger.StdLog.Info().Str("path", uri).Int("status", resp.StatusCode()).Msg("Command sent to box")

		contentType := resp.Header().Get("Content-Type")
		if contentType == "" {
			contentType = "text/plain"
		}
		return c.Blob(resp.StatusCode(), contentType, resp.Body())
	})

	serveIndex := func(c *echo.Context) error {
		return c.Render(http.StatusOK, "index", index)
	}
	e.GET("/", serveIndex)
	e.GET("/*", func(c *echo.Context) error {
		fileName, spa := staticAssetOrSPA(c.Request().URL.Path, func(name string) bool {
			info, err := fs.Stat(assets, name)
			return err == nil && !info.IsDir()
		})
		if spa {
			return serveIndex(c)
		}
		if fileName == "" {
			return c.String(http.StatusNotFound, "Not found")
		}
		data, err := fs.ReadFile(assets, fileName)
		if err != nil {
			logger.StdLog.Error().Err(err).Str("file", fileName).Msg("Unable to read asset")
			return c.String(http.StatusInternalServerError, "Unable to read asset")
		}
		contentType := mime.TypeByExtension(path.Ext(fileName))
		if contentType == "" {
			contentType = http.DetectContentType(data)
		}
		return c.Blob(http.StatusOK, contentType, data)
	})

	return e, nil
}

const maxCommandSize = 1 << 20

func badGateway(c *echo.Context, message string, err error) error {
	logger.StdLog.Error().Err(err).Str("path", c.Request().URL.Path).Msg(message)
	return c.String(http.StatusBadGateway, message)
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
