# Dashboard Domopool

Interface web servie par le binaire `domopool`. Le build produit des fichiers statiques dans `build/`.

## Scripts

Node 22 ou plus. Dans `web/` :

```bash
NODE_AUTH_TOKEN=... npm ci
npm run build
npm test
npm run typecheck
```

`@golgoth31/domopool-proto` vient de GitHub Packages. `npm ci` lit le jeton dans `NODE_AUTH_TOKEN`.

`npm run build` écrit `build/index.html`, `build/bundle.js`, `build/favicon.ico` et `build/robots.txt`. Le CSS est inclus dans `bundle.js`.

Le Dockerfile lance `typecheck`, `test` puis `build`. `make test` (utilisé par la CI) fait de même avant les tests Go.
