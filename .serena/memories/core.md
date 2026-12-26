# Core

CLI Go `domopool` + UI TypeScript embarquée pour piloter une box Domopool en HTTP/protobuf.

## Carte

- `main.go`: embed `web/build/*`, délègue à `cmd.Execute`.
- `cmd/`: une commande Cobra par fichier; `root.go` flags/config.
- `internal/domoClient`: client Resty vers la box.
- `internal/domoConfig`: GET config protobuf.
- `internal/log`: loggers zerolog CLI.
- `configs/`: nom de service + Version/GitCommit/BuildDate injectés par ldflags.
- `web/`: dashboard TypeScript. Détails: `mem:web/core`.
- Commandes et API box: `mem:cli/core`.

## Invariants

- La box par défaut est `192.168.11.183:80` en HTTP. Config utilisateur: `~/.domopool-cli.yaml`.
- Flags persistants: `--box-host`, `--box-port`, `--box-scheme`, `--api-version`, `--config`, `--debug`.
- L'UI n'est servie que si `web/build` existe; `serveUi` écoute `:8080` et proxifie `/api/*`.
- Le stub TypeScript vient de `@golgoth31/domopool-proto`; ne pas le copier ni l'éditer dans ce dépôt.
- Release Docker uniquement sur tags `v*.*.*` via `.github/workflows/release.yml`.
- Tests Go dans `cmd/`, tests web dans `web/src`; CI `.github/workflows/ci.yml` lance `make test`.

## Autres mémoires

- Stack et pins: `mem:tech_stack`.
- Commandes de dev/build: `mem:suggested_commands`.
- Style et patterns: `mem:conventions`.
- Contrôles de fin de tâche: `mem:task_completion`.
