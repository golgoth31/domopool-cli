# Tech stack

- Module Go `github.com/golgoth31/domopool-cli`, directive `go 1.24`.
- CLI: cobra + viper. HTTP: resty v2. Logs: zerolog. UI locale: echo v4.
- Protobuf: `github.com/golgoth31/domopool-proto` + `google.golang.org/protobuf`.
- UI: CRA `react-scripts` 5, React 18, react-router-dom 6, MUI 5, Formik/Yup, axios, google-protobuf JS.
- Reste `@material-ui/core` v4 et `@mui/styles` en plus de MUI 5.
- Package manager UI: Yarn 3.1.1 (`packageManager` dans `web/package.json`). Lockfile: `web/yarn.lock`.
- Build UI custom: `web/scripts/no-split.js` (rewire) produit `bundle.js` / `bundle.css` sans code splitting.
- Image: multi-stage `node:20-alpine` puis `golang:1.24` puis `cgr.dev/chainguard/static:latest`.
- Makefile proto: `PROTOC_IMAGE := thethingsindustries/protoc:3.1.21`.
- Renovate: `renovate.json`.
