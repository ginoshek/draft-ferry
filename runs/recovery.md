# Draft Ferry recovery after a forced stop

**19 December 2026, UTC · LIVE**

The controller deliberately killed an Omega worker during review. After the recorded stop, the replacement restored the checkpoint at **698 ms** and saved one local result at **1,486 ms**. A third launch reused it without starting a model request.

## Three launches of the same job

| Launch | Steps started | Requests started | HTTP responses with headers | Local commits |
|---|---|---:|---:|---:|
| 1. Interrupted | input → pick → measure → review | 2 | 1 | 0 |
| 2. Resumed | review → verify → final | 1 | 1 | 1 |
| 3. Reused | None | 0 | 0 | 0 |

The checkpoint covered input, pick and measure. Only review started twice. Its request digest matched on retry. The interrupted request left no response headers in the worker log. Server-side completion is unknown.

## Live sequence

| UTC | Observation | Source line |
|---|---|---|
| 17:56:40.930 | Live exercise started | Controller 1 |
| 17:56:43.737 | Saved input, pick and measure. Next step was review. | Worker 14 |
| 17:56:43.746 | Second request started during review | Worker 16 |
| 17:56:43.894 | Controller observed SIGKILL with zero commits | Controller 3 |
| 17:56:44.592 | Loaded the same checkpoint digest for review | Worker 18 |
| 17:56:44.625 | Retried the review request with the same digest | Worker 21 |
| 17:56:45.291 | Retry received HTTP 200 headers | Worker 22 |
| 17:56:45.367 | Final checkpoint recorded | Worker 33 |
| 17:56:45.380 | One result committed | Worker 35 |
| 17:56:46.047 | Third launch started | Sessions 4 |
| 17:56:46.051 | One result reused, four jobs still pending | Sessions 5 |
| 17:56:46.107 | Controller confirmed the event digest was unchanged | Controller 6 |

## Exact controller output

Live lines 3, 5 and 6 show the stop, the result after recovery and the repeat check.

```jsonl
{"at":"2026-12-19T17:56:43.894Z","mode":"LIVE","stage":"worker terminated","signal":"SIGKILL","commits":0}
{"at":"2026-12-19T17:56:45.441Z","mode":"LIVE","stage":"restored","restored":true,"commits":1,"starts":{"pick":1,"measure":1,"review":2,"verify":1},"requests":3}
{"at":"2026-12-19T17:56:46.107Z","mode":"LIVE","stage":"repeat","reused":1,"additionalRequests":0,"events":"1583bd0f79496a0c3a8b0c1ef303ec77c67e495d8e14c21cc8adeca4b1613ea0"}
```

## What the evidence covers

The checkpoint digest starts with `75fb2e88cf31` both before and after restart. The full digests match. The final checkpoint replaced the intermediate file. The retained final checkpoint and result both passed a fresh hash check.

This exercise selected one of five planned jobs. Four remained pending. The commit saved a local job result and granted no release approval. The signal is recorded by the controller. Disk failure and server-side deduplication remain untested.

A separate offline REPLAY followed the LIVE exercise. Both are excluded from six-hour runtime evidence.

The [evidence file](recovery.json) includes exact controller lines, matching digests and source hashes.

Evidence SHA-256 `95cc96aa7d41c40ec21e8e810bdf56807c43612a0d8a27ee2bf17f5d40b287c2`
