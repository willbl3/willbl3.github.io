# William Croteau • GIS portfolio

Static HTML, CSS and JavaScript for the root of willbl3.github.io. No build step or API key is needed.

## Preview

Run `python -m http.server 8080 --bind 127.0.0.1` in this directory with Python 3 and open http://127.0.0.1:8080/. The ES modules, root-relative links and JSON requests require an HTTP server. Stop the foreground server with Ctrl+C.

## Updating the site

- Edit the introduction, featured links and qualifications in `index.html`. The terrain layers are illustrative, generated from synthetic terrain. They do not represent measured elevations.
- Each directory in `projects/` has a standalone page with its own metadata. Include new public URLs in `sitemap.xml`. Keep header links consistent across the static pages.
- Edit collections in `assets/data/gallery.json`. Each stable ID matches a WebP thumbnail in `assets/previews/` and any corresponding `data-gallery` buttons. Keep full-resolution exports in `assets/`.
- `assets/site.js` handles navigation, study selection, filters and the viewer. `assets/maps.js` loads Leaflet only after a study is selected. The map uses local data and Esri World Topographic tiles. An internet connection is required for the basemap and external reports.
- The housing and band files are GeoJSON. The tree JSON is an array of point records. Lagos JSON contains separate GeoJSON collections keyed by observation year. Area figures come from source properties, not rounded display geometry.
- Edit `resume/index.html`, then print it to `documents/William-Croteau-Resume.pdf` at Letter size with browser headers and footers disabled. Check that all text fits on one page.
- Leaflet 1.9.4, Inter and Manrope are served locally. Their licenses are stored alongside the assets.

## Checks before publishing

Open the homepage at desktop and phone widths. Test keyboard navigation, each project, all gallery filters, image variants, zoom and Escape. Test direct URLs `/#housing`, `/#trees` and `/#lagos`. Check the 86-cell housing grid, distance bands, 306 tree records, both Lagos years and the downloadable resume. Compare results with the data notes in the case studies.
