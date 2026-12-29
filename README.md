# Chhok

A data analysis workspace (55 procedures, recorded cleaning steps, reports, code) and a graph studio (135 charts, 18 tables, an editing mode with shapes, snapping arrows and growth arrows, maps of every country, a wiki, a computed interpretation, exports) and a Tables page with pivots and 12 other kinds of table. Plain HTML, CSS and JavaScript: no build step, no server, no account.

## Put it online

Upload this whole folder to Vercel, Netlify, GitHub Pages or any web host. On Vercel choose "Other" as the framework and leave the build command empty. On Android, open the site in Chrome and choose "Add to Home screen" to install it.

To run it on your own computer, open a terminal in this folder and run `python -m http.server 8000`, then visit http://localhost:8000. Opening `index.html` by double-click does not work, because browsers block maps and exports from loading that way.

## Change the name, menus and first look

Open `app.config.js` in any text editor. It holds the name, the sign before it, the line under it, what each menu is called and in which order, and the theme and colours a first-time visitor sees. Save it and upload that one file. For the name under the installed icon on a phone, also edit `name` and `short_name` in `manifest.json`.

Each visitor can change the theme, light or dark, colours, glass blur, corners and spacing for themselves under Settings. The name is not there.

## What each file does

| File | What is in it |
|---|---|
| `index.html` | Page frame and icons |
| `app.config.js` | Name, menus and first-visit look. The file to edit |
| `css/app.css` | The look, for desktop and phone. The colours, corners and spacing are the variables at the top |
| `css/lab.css` | The look of My Data, Analyze, Graph, Tables and Report |
| `css/edit.css` | The look of the editing mode |
| `css/fonts.css`, `fonts/` | Anek, Latin and Bangla |
| `js/core.js` | Numbers, statistics, palettes, matching columns to charts |
| `js/settings.js` | Themes, colours and the settings window |
| `js/engine.js` | Layout, axes, tooltips, layers, marks on charts |
| `js/format.js` | Axes, trendlines, error bars, growth arrows, shapes, connecting arrows, highlight, point formats and small graphs inside a graph |
| `js/focus.js` | Choosing rows, columns and marks: percentile card, position on the graph, long-hover details, the bar of actions |
| `js/charts-1.js` | Compare, change over time, parts of a whole |
| `js/charts-2.js` | Distribution, relationship, flow, single numbers, 3D, words |
| `js/charts-3.js` | Finance, economics, maths and science |
| `js/charts-4.js` | Dendrogram and biplot |
| `js/maps.js` | All maps: world, countries, cities, Bangladesh |
| `js/tables.js` | Table types |
| `js/samples.js` | Example data, all invented |
| `js/wiki.js` | Wiki text, one line per type |
| `js/read.js` | Interpretation |
| `js/export.js` | Every export, and reading Excel and CSV files |
| `js/app.js` | Studio, wiki, board and saved charts |
| `js/edit.js` | Editing mode: select, drag, scroll, retype, format |
| `js/menu.js` | Right-click menus and tooltips |
| `js/gallery.js`, `js/fit.js` | The Graph page, and the check of which graphs fit a table |
| `js/tabs.js` | The Tables page and pivots |
| `js/explain.js` | What each statistic means, for tooltips |
| `js/lab.js` | My Data, Analyze and Report |
| `js/start.js` | The blank sheet that a page shows before it has a table |
| `js/fill.js` | Adding columns and rows by a rule, such as first 40 male, rest female |
| `js/steps.js` | Cleaning steps and formulas, each with its pandas and R code |
| `js/stat.js` | Statistics: distributions, tests, regression, factors, time series |
| `js/ml.js` | Machine learning, clustering, basket rules |
| `js/procs-1.js` to `procs-5.js` | The list of analyses: describe and compare; predict; patterns and time; business and calculators; levels, one-sided tests and row filters |
| `js/work.js` | Runs analyses in the background |
| `js/report.js` | Reports in Word, PDF, PowerPoint, Excel and HTML, and the code page |
| `js/demo.js` | Example tables for My Data, all invented |
| `maps/` | `world.json`; `regions-*.json`, one per continent, loaded when a country is opened; `cities.json`; Bangladesh districts and divisions |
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

Apache ECharts 6.0.0 (Apache 2.0), ECharts GL 2.0.9 (BSD), JSZip 3.10.1 (MIT), jsPDF 2.5.2 (MIT), PptxGenJS 3.12.0 (MIT), Anek by Ek Type (OFL). Bangladesh boundaries: geoBoundaries, CC BY 4.0, simplified, with underlying data from the Bangladesh Bureau of Statistics and OCHA. World and regional boundaries: Natural Earth, public domain; borders are drawn as they are held on the ground, which is not a statement on any dispute. Cities: GeoNames, CC BY 4.0, shortened to the largest per country.
