# Publicación en GitHub Pages

La app se publica automáticamente desde `main` con
[`.github/workflows/pages.yml`](../.github/workflows/pages.yml).

URL pública:

**https://andonizubimendi.github.io/WebMIPS64/**

## Configuración del repositorio

En GitHub:

1. **Settings → Pages**.
2. **Build and deployment → Source: GitHub Actions**.

No hace falta una rama `gh-pages`: el workflow compila y sube el artefacto.

## Build local con la misma base

GitHub Pages sirve el proyecto en `/WebMIPS64/`, no en `/`. Para probar el
build exacto:

```sh
cd packages/app
VITE_BASE=/WebMIPS64/ npx vite build --outDir /tmp/webmips-pages/WebMIPS64
cd /tmp/webmips-pages
python3 -m http.server 4174
```

Abrir `http://localhost:4174/WebMIPS64/`.

Para el desarrollo normal no hace falta la base: `npm run dev` usa `/`.

## Qué se publica

- `packages/app/dist/`.
- HTML, CSS, JS del shell, chunk de CodeMirror y worker.
- `.nojekyll` para evitar el procesamiento de Jekyll.

## Limitaciones de GitHub Pages

- No permite headers HTTP propios (CSP, X-Frame-Options, etc.).
- El cache lo controla GitHub Pages.
- El sitio es 100 % estático: no hay backend.
- Para PWA/offline se agregará un service worker en una etapa posterior.
