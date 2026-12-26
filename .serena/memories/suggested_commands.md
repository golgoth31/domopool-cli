# Suggested commands

Depuis la racine, sauf mention contraire.

- UI dev: `cd web && yarn start` (CRA, port 3000). `web/package.json` a `proxy` vers `http://192.168.11.183`.
- UI prod: `cd web && yarn build` écrit `web/build/`.
- CLI: `go run main.go <cmd>` ou `make run`.
- Binaire local: `make build` = `yarn build` puis `go build -o ./domopool`.
- Binaire sans rebuild UI: `make build_local`.
- Servir l'UI: `./domopool serveUi` ou `go run main.go serveUi` après `yarn build`.
- Tests Go: `make test` / `go test -v ./...`.
- Lint Go: `make lint` (installe golangci-lint v1.15 via `go get` s'il est absent).
- Image: `make build_docker`.
- Artefacts: `make artifact_linux`, `make artifact_darwin`.

Pièges Makefile:

- `make` / `default` dépend de `swagger`, cible absente.
- `make deploy` applique `deployments/k8s/domosense.yml`, fichier absent.
- `make clean` supprime `domosense`, pas `domopool`.
