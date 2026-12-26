# Get certificates for https conexions
# FROM alpine:latest as certs
# RUN apk add -U --no-cache ca-certificates

# build UI
FROM node:26.15.1-alpine AS ui-build
WORKDIR /usr/src/app
COPY web/package.json web/package-lock.json web/.npmrc ./
RUN --mount=type=secret,id=npm_token \
    NODE_AUTH_TOKEN="$(cat /run/secrets/npm_token)" npm ci
COPY web/ ./
RUN npm run typecheck && npm test && npm run build

# build binary
FROM golang:1.27 AS golang-build
ENV CGO_ENABLED=0
ENV GO111MODULE=on
ENV GOPROXY=https://proxy.golang.org
WORKDIR /go/src/github.com/golgoth31/domopool-cli
COPY go.mod go.sum ./
RUN go mod download
COPY . .
COPY --from=ui-build /usr/src/app/build ./web/build
RUN make build_local

FROM cgr.dev/chainguard/static:latest
VOLUME /data /config
ENV PATH=/bin
# COPY --from=certs /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=golang-build /go/src/github.com/golgoth31/domopool-cli/domopool /domopool
EXPOSE 8080
ENTRYPOINT ["/domopool"]
