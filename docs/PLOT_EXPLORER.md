# 3D Plot Explorer: Shri Ram Enclave

Interactive 3D / 2D layout, shown on the **home page** (`index.html`, directly under the hero) and on `shri-ram-enclave-rabhupura.html`. Section id `#explore-3d`, heading "Explore Shri Ram Enclave in 3D". Each page needs 3 things: the `plot-explorer-v1.css` link in `<head>`, the `<section id="explore-3d">` block, and `plot-loader-v1.js` before `</body>`. A hero button "Explore plots in 3D" scrolls to it.

## Files
| File | Purpose |
|---|---|
| `public/assets/data/shri-ram-enclave-plots-v1.json` | Traced geometry + area table for all 194 plots, roads, site boundary, road labels, compass angle |
| `public/assets/data/shri-ram-enclave-inventory.json` | **Edit this** to publish availability / price / facing (public file). Cached 5 minutes |
| `public/assets/js/plot-loader-v1.js` | 1 KB loader; nothing else downloads until the section is near the viewport |
| `public/assets/js/plot-explorer-v1.js` | Entry (`mount`) |
| `public/assets/js/plot-data-v1.js` | Data loading, inventory merge, price/filter helpers |
| `public/assets/js/plot-ui-v1.js` | Search, filters, legend, plot panel, enquiry + WhatsApp hand-off |
| `public/assets/js/plot-3d-v1.js` | Three.js renderer (lazy) |
| `public/assets/js/plot-2d-v1.js` | SVG fallback / "2D" mode |
| `public/assets/css/plot-explorer-v1.css` | Styles (uses the site's CSS variables) |
| `public/assets/vendor/three/` | Self-hosted Three.js r170 + OrbitControls + BufferGeometryUtils (MIT) |
| `public/assets/js/app-v5.js` | `app-v4.js` + `window.A1Enquiry.open(ctx)` hook (see below) |
| `tools/plot-extraction/` | Scripts that produced the JSON from the plan image + browser test script |

`/assets/*` is cached for a year, so files are versioned (`-v1`). If you edit a JS/CSS file, rename it and update `tools/build_pages.py`.
`tools/build_pages.py` is the source of the project page; re-run it only for the project page: `index.html` and `plots-near-jewar-airport.html` have hand edits (titles) that the generator would overwrite.

## Updating inventory (no code changes)
```json
{ "version": 1, "updated": "2026-12-20", "plots": { "42": { "status": "available", "pricePerSqYd": 42000, "facing": "East" } } }
```
Allowed `status`: `available | booked | sold | hold | reserved`. Plots not listed stay "Status not updated". The file is public: never put private data in it. When you later move this to Supabase, serve a validated, read-only endpoint that returns the same shape (never expose the service-role key to the browser).

## Enquiry flow (existing CRM, unchanged)
"Enquire About This Plot" / "Schedule Site Visit" call `window.A1Enquiry.open({title, note, lines})`, which opens the **existing** `#eq` dialog, then submits through the existing `/api/leads` with the existing payload. The lines are prepended to `message`:
```
Interested in Plot No. 42
Area: 152 sq. yd.
Road Width: 24 ft            (only when known)
Source: 3D Plot Explorer
```
Validation, spam trap, retry queue, success messages, tracking and the partner form are untouched.

## WhatsApp
The button uses `<body data-wa="...">` (country code + number, e.g. `919XXXXXXXXX`). It is currently empty on every page, so the button is hidden. Set it in `tools/build_pages.py` (`data-wa=""`) and re-run for the project page.

## Data accuracy
* Source: `rabhupura-layout-plan-4646ba6a.jpg`. Plot regions were segmented from the magenta plot lines, mapped to the printed plot numbers (positionally, cross-checked with OCR) and simplified to polygons. All 194 plots present (1-186 plus 2A-2F, 12A, 12B); no plot invented or removed.
* `areaSqYd` is the plan's printed area table, never measured from the image.
* The drawing is not perfectly to scale (about +-8% between directions), so traced geometry is a faithful layout, not a survey. Printed values win.
* Dimensions are filled for 116 rectangular plots where the printed label (22'-6" x 40' or 24' x 75') and the traced shape agree; all others are `null`.
* `roadWidthsFt` is derived from which labelled road a plot touches. Plots on the north edge touch no labelled road and show "Not shown on plan". Corner plots list both roads.
* Availability is `unverified` for every plot until inventory is supplied. The starting rate (INR 40,000 / sq. yd.) is shown as "advertised starting rate"; PLC and other charges are listed as extra.
* The tail strip at the bottom of the plan is drawn as outlined land with no stated use. No entrance is drawn because the plan does not show one. Trees and street lights are illustrative.

### Flagged for verification
* Table prints `10000` for **plots 58-64**: treated as 100.00 sq. yd. (same 22'-6" x 40' shape as the neighbouring 100 sq. yd. plots; the traced area for these seven also runs over 12% above the table, as the plan is stretched in that row). Please confirm.
* Traced geometry differs by more than 12% from the table area for: 3, 17, 43, 58, 59, 60, 61, 62, 63, 64, 87, 130, 166, 175, 186.
* No adjacent labelled road detected (besides the north-edge plots 1-10 and 12A-16): 42, 165.
* Corner plots touching two roads: 23, 24, 56, 57, 75, 78, 98, 99, 115, 118, 138, 139, 156, 159, 168, 169, 179, 180, 184, 185.

## Tests run (Chromium, local `node dev.js` + mock Supabase)
`tools/plot-extraction/browser_test_plot_explorer.py`: 34/34 checks pass, including: lazy load (Three.js not requested before the section is near the viewport), 194 plots listed, search / min / max / budget / road-width / availability filters (counts checked against the JSON), plot panel and price maths (plot 42: 152 x 40,000 = INR 60,80,000), click-to-select in 3D, enquiry dialog with plot note, payload shape unchanged, plot lines in `message`, row inserted through `/api/leads`, site-visit variant, partner and regular enquiry forms unaffected, home / location / FAQ pages unaffected, toolbar, drag/zoom/pan, fullscreen, 2D mode (194 polygons, click-to-select), 2D fallback when WebGL is disabled, `#plot-42` deep link, WhatsApp link format, mobile (390 px) no overflow + collapsible filters + bottom sheet, no console / page errors.
Not tested here: real Supabase + the CRM screen (a mock REST server received the row; the CRM reads the same `message` column), real touch gestures on a physical phone, Safari/iOS.


## Git note
`.gitignore` used to contain a bare `data` line, which also ignored `public/assets/data/`. It is now `/data` (root only). Check that `public/assets/data/*.json` shows up in `git status` before pushing.
