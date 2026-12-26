# Web UI

TypeScript sans framework dans `web/`, bundlé par esbuild. Entrée `web/src/app.ts` (shell + routage).

- Vues: `web/src/views/{home,config,alarms}.ts` sur `/`, `/config`, `/alarms` (préfixe `/ui` accepté).
- État du dashboard (polling 10s, commandes, données périmées): `web/src/homeStore.ts`.
- Accès HTTP: `web/src/dataprovider.ts` (`/api/v1/config`, `/api/v1/relay`, `/api/v1/pump/time`).
- Protobuf: `web/src/proto/box.ts` au-dessus de `domopool_pb.ts` (généré, Protobuf-ES) et `@bufbuild/protobuf`.
- Logique testable: `web/src/lib/`. Tests `src/**/*.test.ts`, lancés par `web/scripts/test.cjs`.

Build: `npm run build`, sortie `web/build` avec `bundle.js`; le CSS est injecté dans `bundle.js`.
`main.go` embed `web/build/*`: un build UI est requis avant `go test`, `serveUi` ou `make build`.
