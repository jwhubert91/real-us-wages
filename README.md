# Real US Wages

Explore median annual individual income, median home sale prices and the ratio between them for the 100 largest US cities.

## Run on your Mac

Use Node.js 18 or newer. In Terminal, run the following command inside this folder.

```sh
npm run dev
```

The local server opens the map in your default browser. It listens on 127.0.0.1 and tries port 8399 first. If that port is occupied, the server prints the available port it chose. Use Control-C in Terminal to stop it. To keep the browser closed on startup, use `npm run dev -- --no-open`.

The development server and tests use only Node's standard library. No package installation is needed to run them. Use `npm test` to check data, illustrations and HTTP request handling.

## Edit the page

The files in `dist/` are the editable source and the complete static site. Refresh your browser to see changes.

- `index.html` and `style.css` control the layout, content and styling.
- `app.js` handles the calculations, search, rankings, comparisons and CSV export.
- `map.js` draws the map and positions the markers.
- `skyline.js`, `landmarks.js` and `icons.js` create the illustrations.
- `cities.js` and `atlas.js` contain the generated city data and projected geography.
- `fonts/` contains the local fonts and licenses.

To publish the static site, serve the contents of `dist/` as the web root. For a single HTML file, run `npm run build` to regenerate `offline/Real-US-Wages.html`. The CSV in `offline/` is a snapshot. After a data change, download a fresh CSV from the app.

## Data

The 2025 ACS one-year table B06011 reports individual income among people age 15 and older with income. The analysis uses the total estimate and the 2025 Census city population ranking. See `data/income/README.md` for source links and geography notes.

Each record in `data/homes/prices.json` contains the Redfin city link, three-month period and median sale price across all residential types, including condos. The period is September through November 2026 except for New Orleans, where it is July through September 2026. Prices and incomes cover different periods and are compared without an inflation adjustment. The site uses a fixed snapshot.

To rebuild the data, use Python 3.9 or newer and install the development dependency with `npm install`. Then run `npm run data`, `npm test` and `npm run build`. The data command reads the bundled Census extracts and the saved price records. It does not fetch new prices. Keep city names, state abbreviations and population ranks aligned when updating sources, and update the dates in the page and app code.

Geographic inputs are derived from [PublicaMundi](https://github.com/PublicaMundi/MappingAPI/blob/master/data/geojson/us-states.json) and [Natural Earth](https://www.naturalearthdata.com/). The income data notes describe the source of the coordinates. The map uses D3 geographic projections with separate Alaska and Hawaii insets.
