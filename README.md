# Coursework

College projects, notes and essays in mathematics, computing, biology and philosophy.

[View the website](https://lacrimaeaware.github.io/coursework-showcase/)

[![The computing directory with a rotating triangle and two edge filters](.github/preview.png)](https://lacrimaeaware.github.io/coursework-showcase/)

Choose a subject to change the example and the course list together. Rotate a triangle to see how edge filters respond, step through the Koch construction, follow a nerve impulse or read about duality.

- [Kickstarter campaigns](https://lacrimaeaware.github.io/coursework-showcase/projects/kickstarter-funding/). Withhold final backer and update counts to see which months still benefit from fitting separate slopes.
- [Bitcoin returns](https://lacrimaeaware.github.io/coursework-showcase/projects/bitcoin-forecasting/#errors). Switch from direction to absolute error on the same 459 forecast dates.
- [LacY simulations](https://lacrimaeaware.github.io/coursework-showcase/courses/systems-biology/07-weekly-simulations.html#sampling). Select one of 120 runs to see which expression ranges it visited.

The figures use saved observations. Select a point or use arrow keys to inspect a record. Each study section has its own link. Printing includes the full text.

## Examples, projects and writing

| Course or work | Contents |
| --- | --- |
| [Deep Learning](https://lacrimaeaware.github.io/coursework-showcase/courses/deep-learning/) | Classifiers, backpropagation, convolution, image regression, segmentation, detection and airline forecasting |
| [Dealing with Data II](https://lacrimaeaware.github.io/coursework-showcase/courses/dealing-with-data/) | R summaries, ANOVA, regression and predictor adjustment |
| [Systems biology](https://lacrimaeaware.github.io/coursework-showcase/courses/systems-biology/) | [Simulations by week](https://lacrimaeaware.github.io/coursework-showcase/courses/systems-biology/07-weekly-simulations.html), with figures and scripts for enzyme kinetics, stochastic trajectories, lac equilibria and LacY histograms. [Explore the simulations](https://lacrimaeaware.github.io/systems-biology-explorer/) |
| [Number Theory](https://lacrimaeaware.github.io/coursework-showcase/courses/number-theory/) | Proof, induction, division, congruences, arithmetic functions and quadratic residues |
| [Calculus III](https://lacrimaeaware.github.io/coursework-showcase/courses/calculus-3/) | Vectors, arc length, curvature, motion and partial derivatives |
| [Programming Concepts](https://lacrimaeaware.github.io/coursework-showcase/courses/programming-concepts/) | Python programs using loops, functions, files, dictionaries, inheritance and SQLite |
| [Java Programming I](https://lacrimaeaware.github.io/coursework-showcase/courses/java/) | Methods, arrays, composition, validation and file output |
| [Kickstarter funding](https://lacrimaeaware.github.io/coursework-showcase/projects/kickstarter-funding/) | Linear Models group project comparing funding and goal attainment across five categories |
| [GSS happiness](https://lacrimaeaware.github.io/coursework-showcase/projects/gss-happiness/) | Group project using linear and logistic regression to examine reported happiness |
| [Bitcoin forecasting](https://lacrimaeaware.github.io/coursework-showcase/projects/bitcoin-forecasting/) | Direction counts, seven-day return errors and block resampling against a zero-return baseline |
| [Koch snowflake](https://lacrimaeaware.github.io/coursework-showcase/projects/koch-snowflake/) | Seminar presentation on perimeter, area, geometric series and fractal dimension |
| [Limited Terms for Limitless Concepts](https://lacrimaeaware.github.io/coursework-showcase/essays/eastern-philosophy/) | Eastern Philosophy essay about language and duality |
| [A Fool’s Guide to Tightrope Walking](https://lacrimaeaware.github.io/coursework-showcase/essays/holism-speech/) | Speech about holism and balance |

[All courses, 2022–2026](https://lacrimaeaware.github.io/coursework-showcase/history/)

## Local preview

Requires Node.js 22 or later. The build uses Node's standard library.

```sh
npm test
python -m http.server 4192 --bind 127.0.0.1 --directory dist
```

Open [the local collection](http://127.0.0.1:4192/).

`npm run build` copies `site/` into the ignored `dist/` folder, generates the
course overview and selected topic pages, and adds `.nojekyll`. `npm run check` checks the built pages' local links and anchors,
relative asset URLs, and source-file checksums. Browser layout and interaction
checks use `node tools/check_browser.mjs` while that server is running. Install
Playwright separately, or point `PLAYWRIGHT_MODULE` to an existing installation.
Browser screenshots and the report go in ignored `tmp/browser-expanded/`.

## Repository

| Directory | Contents |
| --- | --- |
| [content/](content/) | Course topics, examples, projects and essays |
| [site/](site/) | HTML, styles, scripts, figures and downloadable code |
| [tools/](tools/) | Build and validation scripts |
| [.github/workflows/](.github/workflows/) | GitHub Pages deployment |

The simulation Python scripts use NumPy, SciPy, and Matplotlib. Keep
`compare_enzyme_ode.py` beside `gillespie_demo.py`, and `MM_Heatmap.py` beside
`MM_Surface.py`, when downloading or running them.
The Bitcoin follow-up uses NumPy. Run the [forecast check](site/assets/bitcoin-forecasting/forecast_check.py) beside the [paired errors](site/assets/bitcoin-forecasting/forecast-errors.csv) to reproduce its comparisons without retraining models. The [per-run check](site/assets/systems-biology/reading_check.py) works the same way with the [late counts](site/assets/systems-biology/late-readings.csv). The [Kickstarter R analysis](site/assets/kickstarter-funding/funding.R) uses the global file from [Reward-Based Crowdfunding Data, version 1](https://doi.org/10.17632/9r6v4hsc8x.1).
The GSS R script requires prepared analysis data. Java examples were run with
OpenJDK 24.0.2. Python foundation programs use Python 3 and the standard library;
keep the bundle's file layout when running them.

## GitHub Pages

The workflow in `.github/workflows/pages.yml` builds and checks the source,
then publishes `dist/` through GitHub Pages when `main` changes.
