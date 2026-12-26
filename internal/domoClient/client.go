package domoClient

import (
	"fmt"
	"time"

	"github.com/go-resty/resty/v2"
	logger "github.com/golgoth31/domopool-cli/internal/log"
	"github.com/spf13/viper"
)

// proxyTimeout stays below the 10s polling interval of the web UI.
const proxyTimeout = 8 * time.Second

func boxURL() string {
	return fmt.Sprintf(
		"%s://%s:%d",
		viper.GetString("boxScheme"),
		viper.GetString("boxHost"),
		viper.GetInt("boxPort"),
	)
}

// NewProxyClient returns a client for long-running servers: errors are returned
// to the caller, and requests are never retried, so a relay command is sent at
// most once.
func NewProxyClient() *resty.Client {
	return resty.New().SetBaseURL(boxURL()).SetTimeout(proxyTimeout)
}

func NewClient() *DomoClient {
	var client DomoClient
	client.Client = resty.New()

	client.Client.HostURL = boxURL()
	client.Client.SetRetryCount(3)
	client.Client.SetRetryWaitTime(5 * time.Second)

	return &client
}

func (c *DomoClient) Get(path string) *resty.Response {
	resp, err := c.Client.R().Get(path)
	if err != nil {
		logger.StdLog.Fatal().Err(err).Msg("Unable to request domopool box")
	}

	return resp
}

func (c *DomoClient) Post(path string, body interface{}) *resty.Response {
	resp, err := c.
		Client.
		R().
		SetBody(body).
		Post(path)
	if err != nil {
		logger.StdLog.Fatal().Err(err).Msg("Unable to request domopool box")
	}

	return resp
}
