# Chhok

A data analysis workspace (55 procedures, recorded cleaning steps, reports, code) and a graph studio (133 charts, 18 tables, a wiki, a computed interpretation, exports). Plain HTML, CSS and JavaScript: no build step, no server, no account.

## Put it online

Upload this whole folder to Vercel, Netlify, GitHub Pages or any web host. On Vercel choose "Other" as the framework and leave the build command empty. On Android, open the site in Chrome and choose "Add to Home screen" to install it.

To run it on your own computer, open a terminal in this folder and run `python -m http.server 8000`, then visit http://localhost:8000. Opening `index.html` by double-click does not work, because browsers block maps and exports from loading that way.

## Change the name

Press the settings button in the top bar. The name, mark and colours are kept in the browser you set them in. To change them for everyone who opens your site, edit `DEF` at the top of `js/settings.js`. For the name under the installed icon on a phone, edit `name` and `short_name` in `manifest.json`.

## What each file does

| File | What is in it |
|---|---|
| `index.html` | Page frame and icons |
| `css/app.css` | All of the look, for desktop and phone |
| `css/lab.css` | The look of the Analyse workspace |
| `css/fonts.css`, `fonts/` | Anek, Latin and Bangla |
| `js/core.js` | Numbers, statistics, palettes, matching columns to charts |
| `js/settings.js` | Name, mark, colours and defaults for new charts |
| `js/engine.js` | Layout, axes, tooltips, layers, marks on charts |
| `js/charts-1.js` | Compare, change over time, parts of a whole |
| `js/charts-2.js` | Distribution, relationship, flow, single numbers, maps, 3D, words |
| `js/charts-3.js` | Finance, economics, maths and science |
| `js/charts-4.js` | Dendrogram and biplot |
| `js/tables.js` | Table types |
| `js/samples.js` | Example data, all invented |
| `js/wiki.js` | Wiki text, one line per type |
| `js/read.js` | Interpretation |
| `js/export.js` | Every export, and reading Excel and CSV files |
| `js/app.js` | Studio, wiki, board and saved charts |
| `js/lab.js` | The Analyse workspace |
| `js/steps.js` | Cleaning steps and formulas, each with its pandas and R code |
| `js/stat.js` | Statistics: distributions, tests, regression, factors, time series |
| `js/ml.js` | Machine learning, clustering, basket rules |
| `js/procs-1.js` to `procs-4.js` | The list of analyses: describe and compare; predict; patterns and time; business and calculators |
| `js/work.js` | Runs analyses in the background |
| `js/report.js` | Reports in Word, PDF, PowerPoint, Excel and HTML, and the code page |
| `js/demo.js` | Example tables for Analyse, all invented |
| `maps/` | World, and Bangladesh districts and divisions |
| `lib/` | Libraries |
| `thumbs/`, `icons/` | 3D thumbnails and app icons |
| `manifest.json`, `sw.js` | Installing, and working offline |

## Add a chart type

1. Add its example to `js/samples.js`.
2. Add a `CK.type(...)` call to one of the `charts` files.
3. Add one line to `js/wiki.js`.

It then appears in the studio, the wiki and the exports by itself.

## Add an analysis

Add a `CK.proc(id, name, family, what, fields, run, extra)` call to one of the `procs` files. `run` gets the table and the settings and returns a headline, points, tables and charts. The form, the graphs, the report and the search pick it up by themselves.

## How the numbers were checked

Results were compared with SciPy, statsmodels, scikit-learn, pingouin and pandas on test data. The R and SPSS code that the app writes has not been run.

## Where data is kept

Saved charts and analyses live in the browser on that device. Export, Whole project moves an analysis to another device. "Download a backup" on the Saved page moves them. Nothing is sent anywhere.

## Credits

Apache ECharts 6.0.0 (Apache 2.0), ECharts GL 2.0.9 (BSD), JSZip 3.10.1 (MIT), jsPDF 2.5.2 (MIT), PptxGenJS 3.12.0 (MIT), Anek by Ek Type (OFL). Bangladesh boundaries: geoBoundaries, CC BY 4.0, simplified, with underlying data from the Bangladesh Bureau of Statistics and OCHA. World boundaries: Natural Earth, public domain.
