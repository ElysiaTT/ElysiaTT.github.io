# Zhiheng Tian — Personal Website

A responsive, static academic portfolio built for GitHub Pages. No build step is required.

## Preview locally

Open `index.html` directly, or run a local server from this folder:

```powershell
python -m http.server 4173
```

Then visit `http://localhost:4173`.

## Profile images

- `assets/profile-photo.webp` is the main portrait used in the hero and social preview.
- `assets/portrait.jpg` is the gyroscope emblem used by the animated badge.

## Deploy to GitHub Pages

Copy the contents of this folder to the root of the `ElysiaTT/ElysiaTT.github.io` repository, commit, and push to the default branch. GitHub Pages should publish it at `https://elysiatt.github.io/`.

## Files

- `index.html` — content and structure
- `styles.css` — visual design and responsive behavior
- `script.js` — mobile navigation, reveal effects, scroll progress, and active navigation
- `assets/portrait.jpg` — animated gyroscope emblem
- `assets/profile-photo.webp` — optimized hero portrait
- `assets/championship-2026.webp` — optimized HUST Cup honors photograph
- `assets/Zhiheng_Tian_CV.pdf` — downloadable résumé
- `assets/fonts/` — self-hosted web fonts, so the design does not depend on Google Fonts at runtime
