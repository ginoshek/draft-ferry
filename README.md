# Draft Ferry

A schema upgrade can change the answer even when both versions compile. Draft Ferry checks which inputs changed, keeps the counterexamples and only writes a review copy when the evidence is complete.

[Morning report](https://ginoshek.github.io/draft-ferry/) · [Unattended job log](runs/shift.md) · [Forced stop](runs/recovery.md) · [Tirion build excerpts](runs/timeline.md) · [SonarQube Cloud](https://sonarcloud.io/dashboard?id=draft-ferry-lab_draft-ferry)

## A case in under a minute

After installation, run `node src/cli.mjs compare examples/issue-override.json`. Look at the decision for `{"issues":null}`. Draft-07 ignores a property constraint beside a reference. Draft 2020-12 applies it. The old validator accepts the example and the migrated copy rejects it. The tool holds the change.

The [subset experiment](runs/subsets.json) comes from a real SchemaStore test configuration. One agent blamed a delay setting. The change persisted after that setting was removed. All 32 subsets retaining a null issue setting flipped the answer. None of the 32 subsets without it did. The short command uses a new reduced example. The recorded test stays separate.

## The overnight crew

[Scout and Steward](src/crew.mjs) are two Omega agents with distinct instructions and no shell access. The runner hands a small menu of probes to Scout. Its choice goes through a deterministic tool that runs the same input against three validators. Steward sees that measurement and a set of follow-up choices. A second tool executes the next test, grades the evidence and consults the quality gate. An unusable choice triggers a recorded fallback and blocks delivery of that group.

When a supported reference changes behavior, the verifier asks the Tirion CLI for a suggestion from a limited menu. It disables tools and tests the proposed removal separately. Neither agent can promote an answer by declaring success. SonarQube Cloud checks the worker revision. The schema comparison checks what a migration would do to data. Both matter.

The Omega runner saves its checkpoint after each step. On restart it checks the job and input identity, resumes from the saved state and skips any committed result. The final result write is local. Requests interrupted in transit may be repeated.

## What happened on the night shift

The recorded revision was [24b67cb0](https://github.com/ginoshek/draft-ferry/tree/24b67cb0e7b16574eac9c3d1779b8870f0f874f8). It saved 4,519 jobs across 701 groups. The final SonarQube lookup could not confirm main. The review folder stayed empty. A [separate run on an isolated copy](runs/recovery-gate.json) checked the same analysis, reused all 4,519 results without new inference and emitted 90 proposals for review. It accounts for zero seconds of the overnight time claim.

[Read the handoff](runs/morning.md) and [inspect the evidence](runs/README.md). From the repository root, `python3 -IB runs/verify.py` checks the public log, both six-hour measures, the digest, counts and chart. Use Python 3.11 or newer. The Node.js app does not require Python.

## What changed after the shift

The [maintenance record](runs/maintenance.json) covers a separate exercise. An Omega workflow asked Tirion for a regression test and a change to the Ajv settings. The empty and short array tests failed on the recorded revision. Enabling `allErrors` fixed both. In a replay of 3,043 labeled inputs the source validator disagreed once instead of three times. The candidate disagreed twice instead of four times and still had two compiler errors. The overnight data remains frozen.

Several suggested repairs failed review. Codex corrected two other problems. A cached repair idea now faces each new example, and a failure stays visible regardless of test order. A four-case check using a fixed assistant reply went from three correct summaries to four.

## Tools and authorship

Built during Night Shift with the Tirion CLI and Future AGI Omega. Tirion drafted implementation code, tests and corrections. OpenAI Codex coordinated the work, reviewed and edited code, checked evidence, and made the report and demo. A local Qwen3.5 9B model served through MLX powered the agents and local Tirion calls. The [development timeline](runs/timeline.md) distinguishes drafts from final code. The validator uses Ajv and ajv-formats. The model never sees private or employer fixtures.

## Try the coordinate example

Use Node.js 24 or later. Install the pinned dependencies with `npm ci --ignore-scripts`, then run `npm test` and `npm start`.

A map point has exactly two coordinates. Draft-07 uses a list in `items` and a closed tail. With a 2020-12 header alone the schema fails to compile. The candidate switches to `prefixItems` and keeps the closed tail with `items: false`. Try appending an altitude to the point and compare the three results.

## Compare a local case

Run `node src/cli.mjs compare examples/coordinates.json`. Use trusted local schemas and JSON examples. A null result records a validator that could not run. A hold calls for investigation, a sample needs more evidence, and review means the observed examples agree. The program prints a proposal and leaves the input untouched. A finite set of examples cannot establish logical equivalence.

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
