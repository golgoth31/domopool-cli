# CLI

Entrée: `cmd.Execute`. Commandes:

- `adc`, `alarms`, `config`, `disable_auto`, `light`, `metrics`, `mqtt`, `pump`, `reboot`, `relay`, `reset`, `sensors`, `serveUi`, `states`, `testUi`, `uploadUi`, `version`, `wp`.

`serveUi`:

- GET `/api/*` renvoie la config protobuf de la box.
- POST `/api/*` relaie le body vers la box.
- `/*` sert les fichiers embeddés de `web/build`.
- Flag `-p/--port` défaut 8080.

`testUi` sert un faux `/api/v1/config` pour le front.

Client: base URL `scheme://host:port`, 3 retries, 5s d'attente.
