# Conventions

- Indentation projet: 4 espaces (`.editorconfig`). Le TypeScript utilise des guillemets simples.
- Nouvelle commande CLI: fichier `cmd/<name>.go`, `var xxxCmd`, `init()` qui fait `rootCmd.AddCommand`.
- Accès box: `domoClient.NewClient()` puis `Get`/`Post`. Les erreurs réseau sont fatales dans le client CLI. Un serveur (`serveUi`) utilise `domoClient.NewProxyClient()`, qui retourne les erreurs et ne réessaie pas.
- Lecture config: `domoConfig.GetConfig()` décode le protobuf `Config`.
- Chemins API: souvent `/api/v1/...`; certains helpers passent par `api.version` viper.
- Logs CLI: `logger.StdLog` / `SuccessLog` / `StepLog` depuis `internal/log`.
- UI: vues dans `web/src/views`, shell dans `web/src/app.ts`, appels via `web/src/dataprovider.ts`.
- L'UI décode la config avec `decodeConfig` (`web/src/proto/box.ts`), qui lit le stub TypeScript `web/src/proto/domopool_pb.ts`.
- `serveUi` injecte host/port/scheme dans `web/public/index.html`, mais le dataprovider actuel utilise `window.location`.
- En-têtes de licence incohérents: GPL dans `main.go`/`cmd/root.go`, boilerplate Apache Cobra dans plusieurs commandes.
