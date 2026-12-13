# ASHABI_EDIBLES

Static storefront for ASHABI_EDIBLES — small-batch Greek yoghurt and layered
parfait made in Osogbo, Osun State, Nigeria. Visitors browse the three
products, build a basket, and send a pre-written order to WhatsApp. No account,
no online payment, no backend.

Live: https://7olaide7.github.io/ashabi-v2/

## Stack

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.
All asset paths are relative, so the site works from a domain root or a
subpath.

```
index.html            single page: hero, products, basket, FAQ, contact
assets/css/site.css   all styles, self-hosted @font-face, reduced-motion rules
assets/js/site.js     basket state, WhatsApp order composition, reveals
assets/fonts/         Bricolage Grotesque, Karla (latin subsets)
assets/images/        product photos and responsive WebP/JPEG derivatives
site.webmanifest      PWA install metadata
robots.txt, sitemap.xml
DESIGN.md             palette, type and motion notes
PRODUCT.md            product brief the site implements
```

## Run locally

Any static server works:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy

Pushes to `main` are published by GitHub Pages (branch `main`, path `/`).
To point a custom domain at it later, add the domain in repository settings,
then update the `<link rel="canonical">`, `og:url`, `og:image` and JSON-LD URLs
in `index.html`, plus `robots.txt` and `sitemap.xml`.

## Ordering flow

Product quantities live in `localStorage` under `ashabi-cart-v1`. The order
button composes a WhatsApp message containing items, quantities, total and an
optional name/address note. Nothing is stored server-side.
