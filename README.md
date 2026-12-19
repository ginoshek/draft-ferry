# Draft Ferry

Check whether a change of JSON Schema dialect alters what a program accepts. This is an early build for Night Shift.

## Try the coordinate example

Use Node.js 24 or later. Install the pinned dependencies with `npm ci --ignore-scripts`, then run `npm test` and `npm start`.

A map point has exactly two coordinates. Draft-07 uses a list in `items` and a closed tail. With a 2020-12 header alone the schema fails to compile. The candidate switches to `prefixItems` and keeps the closed tail with `items: false`. Try appending an altitude to the point and compare the three results.

## Compare a local case

Run `node src/cli.mjs compare examples/coordinates.json`. Use trusted local schemas and JSON examples. A null result records a validator that could not run. A hold calls for investigation, a sample needs more evidence, and review means the observed examples agree. The program prints a proposal and leaves the input untouched. A finite set of examples cannot establish logical equivalence.

The migration worker is being built with Tirion, Omega and a local model. Code and tests receive additional review and corrections with OpenAI Codex. No personal or employer datasets are used.

[Draft 2020-12 changes](https://json-schema.org/draft/2020-12/release-notes) · [MIT license](LICENSE)
