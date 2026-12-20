# Draft Ferry development with Tirion

**19 December 2026, 16:48:23 to 17:54:15 UTC.** This record covers development only. Some calls overlapped. None count toward the six-hour Omega run.

The Tirion CLI recorded 58 invocations. Of 56 completed calls, 45 produced drafts that matched local source records. The other 11 have no matching draft record. One further call was cancelled and another hit a request limit.

## How one attempt ended

Call 24 exhausted four model requests and ended with `step_limit`. Call 25 started a new attempt and returned a draft that sorts object keys. The first three event lines below come from call 24 and the last two from call 25.

```jsonl
{"type":"accepted","ts_unix_ms":1797700944274}
{"type":"started","ts_unix_ms":1797700944492}
{"type":"run_outcome","data":{"outcome":{"status":"incomplete","reason":"step_limit"}},"ts_unix_ms":1797700961686}
{"type":"started","ts_unix_ms":1797700977666}
{"type":"run_outcome","data":{"outcome":{"status":"completed"}},"ts_unix_ms":1797700992516}
```

## Selected output

| Call | End UTC | Work | Exact excerpt | Stream SHA-256 prefix |
|---:|---|---|---|---|
| 4 | 16:53:43 | Conversion attempt interrupted | `interrupted by termination signal (SIGINT)` | `841f84b2c753` |
| 6 | 16:56:05 | Translate a tuple to prefixItems | `obj.prefixItems = obj.items;` | `eae3612fe370` |
| 13 | 17:03:49 | Connect two agents to the workflow runner | `const runner = new AgentWorkflowRunner({ runtime, agents: [scout, steward], onEvent });` | `cc05c525867b` |
| 17 | 17:09:51 | Save a workflow checkpoint | `writeAtomic(checkpointPath, evt.checkpoint)` | `984759ac4df7` |
| 19 | 17:10:57 | Block a different analysis revision | `if (revision !== analysis.revision) return { pass: false, reason: 'revision mismatch' };` | `c827ec06c41a` |
| 24 | 17:22:41 | Canonicalization attempt reached its request limit | `Tirion used all 4 model requests available for this turn` | `6789a5253a8b` |
| 25 | 17:23:12 | Sort object keys in a separate canonicalization attempt | `Object.keys(v).sort()` | `8dbefcb1e969` |
| 30 | 17:25:22 | Check that every planned job finished | `completed !== planned` | `3446f822083c` |
| 53 | 17:49:31 | Detect a changed decimal on round trip | `if (decimal(ctx.source) !== decimal(JSON.stringify(value))) rounded = true;` | `99a61c1facd0` |
| 58 | 17:54:15 | Draft a regression assertion for key ordering | `assert.deepStrictEqual(sorted, ['20', '9', 'B', 'a'], 'codeUnitOrder sort failed');` | `7b5df89fd8bd` |

## Reading the evidence

The [UTC timeline and full SHA-256 digests](timeline.json) list all calls by start time. Call numbers count from one. Each excerpt names its stream and line. Calls 4 and 24 quote diagnostics. The rest quote draft output.

For each matched draft, concatenated text events matched stdout byte for byte. The event, output and reconstructed source digests matched the local record. The private streams are withheld, so the hashes support later comparison only. They carry no independent signature.

These excerpts show intermediate work. Codex also reviewed and corrected the project. A generated assertion alone does not establish that a test passed.

Timeline SHA-256 `4dac32ccd1ffa7d168f836c6d370ce77428ee2311d3b5c4da887a1d4de435ebd`
