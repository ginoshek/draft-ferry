# Recorded evidence

See the [timestamped shift log](shift.md) for the start and end of the 19–20 December 2026 run. All times below are UTC. Run the verifier from the repository root with Python 3.11 or newer.

```sh
python3 -IB runs/verify.py
```

| Record | What to check |
|---|---|
| [jobs.jsonl](https://raw.githubusercontent.com/ginoshek/draft-ferry/main/runs/jobs.jsonl) | Every completed job with begin and commit times, request counts, fallbacks, progress markers and a digest binding |
| [summary.json](summary.json) | Two duration measures, excluded time, a SHA-256 digest of the log, interval counts and source digests |
| [metrics.json](metrics.json) | Three validator decisions per job, distinct input counts, coverage and the initial hold |
| [morning.md](morning.md) | What to review first and where the run fell short |
| [job-example.json](job-example.json) | A saved Scout and Steward interaction, with exact probe IDs and event times |
| [subsets.json](subsets.json) | A separate test of all 64 subsets of the six fields in one configuration |
| [recovery-gate.json](recovery-gate.json) | When the worker could not confirm main, and the subsequent reuse of all results |
| [recovery.md](recovery.md) and [recovery.json](recovery.json) | The independent live SIGKILL exercise and restart |
| [timeline.md](timeline.md) and [timeline.json](timeline.json) | Development with Tirion before the timed work |
| [maintenance.json](maintenance.json) | Separate Omega and Tirion development attempts after the timed shift and their test outcomes |

## Two clocks

The window runs from the first job start to the last local result. It excludes unexplained gaps of at least a minute and is capped by the session timer. It spans 24,000.401 seconds. Summing the individual job windows removes short gaps between jobs too. That gives 23,906.745 seconds. Both include time waiting on requests. The separate restart exercise, later gate check, replays, code generation and development outside the run are excluded.

Each redacted log row contains an artifact digest. The recorder hashed the concatenation of three binary SHA-256 digests for the job key, saved result and final checkpoint. The private audit verified each final file before export. Intermediate checkpoint events describe progress. They do not preserve every historical version of those files. The public calculation checks ordering, integrity and arithmetic. It cannot attest to a private machine or prove historical events from digests alone.

## Recorded inputs and settings

* [SchemaStore at 900a72c](https://github.com/SchemaStore/schemastore/tree/900a72c47bc8fe9ffc26a086242e1400cb0d8e08)
* [JSON Schema Test Suite at b529d5f](https://github.com/json-schema-org/JSON-Schema-Test-Suite/tree/b529d5fbf5e200f4723c3a7f895ca1e8aeb07572)
* [Worker at 24b67cb](https://github.com/ginoshek/draft-ferry/tree/24b67cb0e7b16574eac9c3d1779b8870f0f874f8)

On a clean checkout, install the dependencies and use a local model that accepts chat completions. Supply the absolute Tirion CLI path through `DRAFT_FERRY_TIRION` and a public SonarQube project with an analysis of your own checkout on main. Replace the paths, endpoint and model name as needed.

```sh
node src/night.mjs --run my-shift --store ../store --suite ../conformance \
  --extend --minutes 400 --model qwen35-local-9b --endpoint http://127.0.0.1:19539/v1 \
  --tirion --sonar YOUR_PUBLIC_PROJECT
```

The initial checks used 3,043 distinct labeled inputs. The work plan added 12,680 distinct mutations within their respective schema groups. The run finished all labeled jobs and 1,476 additional jobs. Its 13,557 observed rows include repetitions. A replay rebuilt the choices with the original checkout and compared every recorded decision. Distinct counts use the pair of group identifier and canonical input. Inputs beyond the automatic checks exclude both original examples and every one-step variant already in the preflight set. Extra counterexamples can share the same underlying cause.

A 400-minute budget controls when the worker starts its last job. It cannot guarantee a fixed job count. Model responses, processor speed and service availability can vary. Missing gate evidence prevents proposals. The tool neither writes back to the original schemas nor merges code.
