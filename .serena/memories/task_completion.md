# Task completion

- Go: `go test ./...` depuis la racine. `web/build` doit exister (embed).
- Go lint: `golangci-lint run` si le binaire est disponible; sinon `make lint`.
- UI: `cd web && npm run typecheck && npm test && npm run build` dès qu'un fichier `web/` change, car le binaire embed `web/build`.
- Si la commande `serveUi` ou l'embed est touché: `make build` puis vérifier que `web/build/index.html` existe.
- Ne pas lancer `make` sans cible: le défaut dépend de `swagger`.
