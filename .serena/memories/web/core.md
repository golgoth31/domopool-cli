# Web UI

CRA dans `web/`. Entrée `web/src/index.jsx`.

Routes (`web/src/routes.jsx`):

- `/` DashboardView
- `/config` ConfigView
- `/alarms` AlarmsView

Données: `GET /api/v1/config` en `arraybuffer`, décodage `web/src/proto/domopool_pb.js`.
Relais: `web/src/components/RelayButton.jsx` poste sur `/api/v1/`.

Build: `npm run build` = `node ./scripts/build.cjs`, sortie `web/build` avec `bundle.js`. Le CSS est injecté dans `bundle.js`.
`main.go` embed `web/build/*`: un build UI est requis avant `serveUi` / `make build`.
