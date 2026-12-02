# Stillwater authored coverage

Use Node 24 and run `npm ci --prefix tools/coverage --ignore-scripts` followed by `npm run --prefix tools/coverage coverage`.
The runner exercises the real application handlers with DOM and Canvas fixtures, not a real browser.
The report includes all 13 first-party runtime files, including optional renderer files even when unvisited.
The suite enforces at least 85% lines and 80% branches. It changes no production assets or deployment steps.
