# Draft Ferry · unattended run log

[Download all 4,519 job records](https://raw.githubusercontent.com/ginoshek/draft-ferry/main/runs/jobs.jsonl) · [Timing and digest](summary.json) · [Evidence guide](README.md) · [Morning report](https://ginoshek.github.io/draft-ferry/)

One continuous session on [this revision](https://github.com/ginoshek/draft-ferry/tree/24b67cb0e7b16574eac9c3d1779b8870f0f874f8). Each job runs a primary check and two agent-selected probes. All dates and times are in UTC.

| Measurement | Local observation |
|---|---|
| First job began | 2026-12-19T17:58:35.284Z |
| Last result saved | 2026-12-20T00:38:35.685Z |
| First start to last commit | 6 h 40 min 0.401 s |
| Sum of job durations | 6 h 38 min 26.745 s |
| Jobs | 3,043 labeled and 1,476 additional |
| Model requests with HTTP 2xx headers | 9,038 |
| Agent selections that required a fallback | 393 |
| Unexplained gaps of 60 s or longer | 0 |

## Activity by hour from the first start

| Beginning UTC | Jobs started | Results saved | Progress records |
|---|---:|---:|---:|
| 2026-12-19T17:58:35.284Z | 1051 | 1050 | 42 |
| 2026-12-19T18:58:35.284Z | 1011 | 1011 | 40 |
| 2026-12-19T19:58:35.284Z | 823 | 823 | 33 |
| 2026-12-19T20:58:35.284Z | 423 | 423 | 17 |
| 2026-12-19T21:58:35.284Z | 500 | 500 | 20 |
| 2026-12-19T22:58:35.284Z | 438 | 438 | 17 |
| 2026-12-19T23:58:35.284Z | 273 | 274 | 11 |

The final interval ends with the last commit. The closing check could not confirm the revision on main. The original worker held all 701 groups. A [later replay](recovery-gate.json) reused the results and produced 90 review copies. It contributes zero time here.

Run `python3 -IB runs/verify.py` from the repository root. This checks the local record for consistency, including both duration measures. It cannot independently authenticate the clock.

Log SHA-256 `a84f04329b7335ded3e220023d40d3b8df1532027b36d3bbb2bdc97084c97602`
