# Suggested commands

Depuis la racine, sauf mention contraire.

- UI: `cd web && npm ci && npm run build` écrit `web/build/`. Le CSS est inclus dans `bundle.js`.
- CLI: `go run main.go <cmd>` ou `make run`.
- Binaire local: `make build` = `npm run build` puis `go build -o ./domopool`.
- Binaire sans rebuild UI: `make build_local`.
- Servir l'UI: `./domopool serveUi` ou `go run main.go serveUi` après `npm run build`.
- Tout vérifier (web + Go): `make test`. Go seul: `go test ./...`.
- Lint Go: `make lint` (installe golangci-lint v1.15 via `go get` s'il est absent).
- Image: `make build_docker`.
- Artefacts: `make artifact_linux`, `make artifact_darwin`.

Pièges Makefile:

- `make` / `default` dépend de `swagger`, cible absente.
- `make deploy` applique `deployments/k8s/domosense.yml`, fichier absent.
- `make clean` supprime `domosense`, pas `domopool`.
