# Draft Ferry

Check whether a change of JSON Schema dialect alters what a program accepts. A Night Shift project.

## Try the coordinate example

Use Node.js 24 or later. Install the pinned dependencies with `npm ci --ignore-scripts`, then run `npm test` and `npm start`.

A map point has exactly two coordinates. Draft-07 uses a list in `items` and a closed tail. With a 2020-12 header alone the schema fails to compile. The candidate switches to `prefixItems` and keeps the closed tail with `items: false`. Try appending an altitude to the point and compare the three results.

## Compare a local case

Run `node src/cli.mjs compare examples/coordinates.json`. Use trusted local schemas and JSON examples. A null result records a validator that could not run. A hold calls for investigation, a sample needs more evidence, and review means the observed examples agree. The program prints a proposal and leaves the input untouched. A finite set of examples cannot establish logical equivalence.

The migration worker uses Tirion, Omega and a local model. Code and tests receive additional review and corrections with OpenAI Codex. No personal or employer datasets are used.

[Draft 2020-12 changes](https://json-schema.org/draft/2020-12/release-notes) · [MIT license](LICENSE)

## Interrupt an Omega worker

From the repository root, use a fresh run name for each exercise.

```sh
node scripts/pull-plug.mjs --run replay --replay
```

This offline exercise uses two recorded model replies for the coordinate example. It checks the request hashes, runs the actual Omega workflow in a child, kills the worker during the second request and resumes from the last durable checkpoint. A third launch must make zero model calls. A replay is labeled REPLAY and does not count toward unattended runtime.

For a live exercise, point the worker at a trusted local OpenAI-compatible server supporting chat completions over IPv4 loopback. Replace the port and model below. The live run does not use the replay file.

```sh
node scripts/pull-plug.mjs --run live --endpoint http://127.0.0.1:19539/v1 --model qwen35-local-9b
node src/night.mjs --sample examples/coordinates.json --run points --endpoint http://127.0.0.1:19539/v1 --model qwen35-local-9b
```

## Run against your fixtures

Supply one sample in the example format or a checkout of either collection below. Use trusted non-sensitive inputs. The engine compiles schemas in-process. It will not fetch remote references. Each run name is hashed to a directory under the project’s local `.ferry/` folder. Local output includes test examples, model text and generated cases. Keep it private.

* `--store` takes the root of [SchemaStore](https://github.com/SchemaStore/schemastore). Matching files under `src/test` and `src/negative_test` become labeled inputs.
* `--suite` takes the root of the [JSON Schema Test Suite](https://github.com/json-schema-org/JSON-Schema-Test-Suite) with unified tests under `validation/tests`.
* `--extend` runs a second pass on distinct object and array mutations. These additional inputs have no supplied label. They are never counted as labeled examples.
* `--minutes` limits time spent starting jobs after planning. `--limit` caps jobs including reused jobs. To continue, rerun with the same inputs, model, options and run name, increasing the cap if needed. Changed plans are refused.
* Set `DRAFT_FERRY_TIRION` to the absolute path of the Tirion CLI and pass `--tirion` for optional repair suggestions. Use a trusted installation and a local model. Only allowed assertion pointers are eligible. The assistant cannot use tools. A separate validator tests each suggestion on the group's examples and mutations. Suggestions remain in the advice folder for manual inspection.
* `--sonar` takes the public SonarQube Cloud project key for this checkout. It checks a clean main branch using `/usr/bin/git`, the exact analysis revision and the gate before and after work. Missing evidence, an incomplete group, ambiguous references or failed agent choices withhold the proposal.

## What to inspect

Read the per-run JSON report under `reports/`. An outbox item is a review proposal. Compare it with the original and review disagreements and compiler failures first. Input files are never overwritten, and the tool does not merge or push changes. The file lock is local to one machine. The process interruption exercise covers worker death, not physical disk failure.
