# Dashboard Domopool

Interface web servie par le binaire `domopool`. Le build produit des fichiers statiques dans `build/`.

## Scripts

Dans `web/` :

```bash
npm ci
npm run build
npm test
npm run typecheck
```

`npm run build` écrit `build/index.html`, `build/bundle.js`, `build/favicon.ico` et `build/robots.txt`. Le CSS est inclus dans `bundle.js`.

Le Makefile et le Dockerfile lancent `npm run build`.
