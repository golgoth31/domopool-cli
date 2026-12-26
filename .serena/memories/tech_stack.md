# Tech stack

- Module Go `github.com/golgoth31/domopool-cli`, directive `go 1.27.5`.
- CLI: cobra + viper. HTTP: resty v2. Logs: zerolog. UI locale: echo v5.
- Protobuf: `github.com/golgoth31/domopool-proto` + `google.golang.org/protobuf`.
- UI: TypeScript sans framework, esbuild; dépendances runtime `@bufbuild/protobuf` et `@golgoth31/domopool-proto`.
- Package manager UI: npm. Lockfile: `web/package-lock.json`.
- Build UI: `web/scripts/build.cjs` produit `bundle.js`, avec le CSS inclus dans ce fichier.
- Image: multi-stage `node:26.15.1-alpine` puis `golang:1.27` puis `cgr.dev/chainguard/static:latest`.
- Makefile proto: `PROTOC_IMAGE := thethingsindustries/protoc:3.1.34`.
- Renovate: `renovate.json`.
