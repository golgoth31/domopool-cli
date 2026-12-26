# Web UI

CRA dans `web/`. Entrée `web/src/index.jsx`.

Routes (`web/src/routes.jsx`):

- `/` DashboardView
- `/config` ConfigView
- `/alarms` AlarmsView

Données: `GET /api/v1/config` en `arraybuffer`, décodage `web/src/proto/domopool_pb.js`.
Relais: `web/src/components/RelayButton.jsx` poste sur `/api/v1/`.

Build: `yarn build` = `node ./scripts/no-split.js`, sortie `web/build` avec `bundle.js` et `bundle.css`.
`main.go` embed `web/build/*`: un build UI est requis avant `serveUi` / `make build`.

`web/package.json` `proxy` pointe vers la box `192.168.11.183` pour `yarn start`.
