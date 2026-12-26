# Conventions

- Indentation projet: 4 espaces (`.editorconfig`). Les JSX existants mélangent 4 espaces et guillemets simples.
- Nouvelle commande CLI: fichier `cmd/<name>.go`, `var xxxCmd`, `init()` qui fait `rootCmd.AddCommand`.
- Accès box: `domoClient.NewClient()` puis `Get`/`Post`. Les erreurs réseau sont fatales dans le client.
- Lecture config: `domoConfig.GetConfig()` décode le protobuf `Config`.
- Chemins API: souvent `/api/v1/...`; certains helpers passent par `api.version` viper.
- Logs CLI: `logger.StdLog` / `SuccessLog` / `StepLog` depuis `internal/log`.
- UI: vues dans `web/src/views`, layout dans `web/src/layouts`, appels via `web/src/dataprovider/dataprovider.jsx`.
- L'UI décode la config avec `domopool_pb.Config.deserializeBinary` sur `arraybuffer`.
- `serveUi` injecte host/port/scheme dans `web/public/index.html`, mais le dataprovider actuel utilise `window.location`.
- En-têtes de licence incohérents: GPL dans `main.go`/`cmd/root.go`, boilerplate Apache Cobra dans plusieurs commandes.
