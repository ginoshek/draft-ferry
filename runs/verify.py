"""Recalculate the public timing, totals, log digest and chart.

Run from the repository root with Python 3.11 or later.
    python3 -IB runs/verify.py

All times are in UTC. Each row binds one result to its final checkpoint by
hashing the concatenated binary SHA-256 digests of its key, result file
and checkpoint file. The verifier checks internal consistency. It cannot
attest to the source, verify unseen raw artifacts, replay model calls or
authenticate the original wall clock.
"""
from collections import Counter
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import sys
EPOCH = datetime(1970, 1, 1, tzinfo=timezone.utc)
HOUR, GAP = 3_600_000, 60_000
NUMERIC = ("job spanMs attempts checkpoints probes httpStarts http2xx adviceCalls "
           "httpWaitMs adviceWaitMs fallbackProbes driftRows nonComparableRows "
           "maxEventGapMs unexplainedMs").split()
FIELDS = set(NUMERIC + "phase beginUTC commitUTC progressUTC artifactSHA256".split())
DIGESTS = {"events", "sessions", "identity", "plan", "planTasks", "artifactIndex"}
SOURCE = {"mode", "firstStartUTC", "lastEndUTC", "sessionTimerMs", "sha256"}


class Invalid(Exception):
    """Only static reason codes may be printed."""


def expect(ok, code):
    if not ok:
        raise Invalid(code)


def local(path):
    p = Path(path)
    expect(not p.is_absolute() and ".." not in p.parts, "relative-path-required")
    expect(not any(x.is_symlink() for x in [p, *p.parents]), "symlink")
    return p


def unique(pairs):
    obj = dict(pairs)
    expect(len(obj) == len(pairs), "duplicate-json-key")
    return obj


def read(raw):
    return json.loads(raw.decode("utf-8"), object_pairs_hook=unique)


def encode(obj, pretty=False):
    fmt = {"indent": 2} if pretty else {"separators": (",", ":")}
    return (json.dumps(obj, allow_nan=False, **fmt) + "\n").encode("ascii")


def digest(s):
    return type(s) is str and re.fullmatch("[a-f0-9]{64}", s)


def utc(ms):
    return (EPOCH + timedelta(milliseconds=ms)).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def millis(ts):
    delta = datetime.fromisoformat(ts[:-1] + "+00:00") - EPOCH
    ms = (delta.days * 86400 + delta.seconds) * 1000 + delta.microseconds // 1000
    expect(utc(ms) == ts, "noncanonical-utc")
    return ms


def project(source, jobs):
    """Recompute all public totals using the public rows and five source fields."""
    expect(set(source) == SOURCE and set(source["sha256"]) == DIGESTS and
           all(map(digest, source["sha256"].values())), "source-fields")
    one = source["mode"] == "continuous"
    expect(jobs and (one or (source["mode"] == "recovery" and len(jobs) == 1)), "mode")
    start, end = millis(source["firstStartUTC"]), millis(source["lastEndUTC"])
    timer = source["sessionTimerMs"]
    if one:
        expect(type(timer) in (int, float) and math.isfinite(timer) and timer >= 0 and
               abs(end - start - timer) <= 1000, "session-clock")
    else:
        expect(timer is None, "multiple-sessions")
    actual = Counter()
    stamps, gaps, seen = [], [], set()
    prev = progress = None
    in_extra = False
    for i, job in enumerate(jobs, 1):
        expect(set(job) == FIELDS and all(type(job[k]) is int and job[k] >= 0 for k in NUMERIC),
               "job-fields")
        h = job["artifactSHA256"]
        expect(digest(h) and h not in seen, "artifact-binding")
        seen.add(h)
        expect(job["job"] == i and job["phase"] in ("primary", "extra"), "job-order")
        expect(not in_extra or job["phase"] == "extra", "phase-order")
        in_extra = job["phase"] == "extra"
        begin, commit = millis(job["beginUTC"]), millis(job["commitUTC"])
        expect(start <= begin <= commit <= end and commit - begin == job["spanMs"], "job-clock")
        if prev is not None:
            expect(prev <= begin and (progress is None or progress <= begin), "job-overlap")
            gaps.append(begin - prev)
        prev, progress = commit, None
        if i % 25 == 0:
            progress = millis(job["progressUTC"])
            expect(commit <= progress <= end, "progress-window")
        else:
            expect(job["progressUTC"] is None, "extra-progress")
        expect(job["attempts"] == (1 if one else 2) and job["checkpoints"] == 7 and
               job["httpStarts"] == (2 if one else 3) and job["http2xx"] == 2 and
               job["probes"] == 2 and job["adviceCalls"] <= 1 and job["fallbackProbes"] <= 2 and
               job["driftRows"] + job["nonComparableRows"] <= 3, "job-counts")
        expect(job["maxEventGapMs"] <= job["spanMs"] and
               job["httpWaitMs"] + job["adviceWaitMs"] + job["unexplainedMs"] <= job["spanMs"]
               and (job["adviceCalls"] or job["adviceWaitMs"] == 0) and
               (not job["unexplainedMs"] or
                (GAP <= job["unexplainedMs"] and GAP <= job["maxEventGapMs"])) and
               (job["maxEventGapMs"] < GAP or job["maxEventGapMs"] <= max(
                   job["unexplainedMs"], job["httpWaitMs"], job["adviceWaitMs"])), "gap-accounting")
        for key in NUMERIC:
            actual[key] += job[key]
        stamps.append((begin, commit, progress))
    first, last = stamps[0][0], stamps[-1][1]
    span = last - first
    expect(span == actual["spanMs"] + sum(gaps), "window-accounting")
    skipped = actual["unexplainedMs"] + sum(g for g in gaps if g >= GAP)
    effective = max(0, min(span - skipped, timer)) if one else 0
    inside = actual["spanMs"] - actual["unexplainedMs"] if one else 0
    buckets = {}
    for row in stamps:
        for label, at in zip(("started", "committed", "progress"), row):
            if at is not None:
                when = first + ((at - first) // HOUR) * HOUR
                bucket = buckets.setdefault(when, dict(fromUTC=utc(when), started=0, committed=0, progress=0))
                bucket[label] += 1
    packet = b"".join(map(encode, jobs))
    report = dict(
        formatVersion=1, source=source, jobsSHA256=sha256(packet).hexdigest(),
        localResults=len(jobs), progressRecords=len(jobs)//25, firstBeginUTC=utc(first),
        lastCommitUTC=utc(last), beginToCommitWindowMs=span, betweenJobsMs=sum(gaps),
        longestBetweenMs=max(gaps, default=0), unexplainedThresholdMs=GAP, excludedMs=skipped,
        maxEventGapMs=max(max(gaps, default=0), max(j["maxEventGapMs"] for j in jobs)),
        continuousEvidenceMs=effective, atLeast21600s=effective >= 6 * HOUR,
        insideJobWindowsMs=inside, jobWindowsAtLeast21600s=inside >= 6 * HOUR,
        counts={k: actual[k] for k in NUMERIC if k not in ("spanMs", "maxEventGapMs", "job")},
        hourlyFromFirstBegin=[buckets[k] for k in sorted(buckets)],
        scope="Local timestamps, HTTP headers and result files. No CPU, process, Git or server attestation.")
    return packet, report


def check(folder):
    raw = local(folder / "jobs.jsonl").read_bytes()
    summary = local(folder / "summary.json").read_bytes()
    rows = [read(line) for line in raw.splitlines()]
    packet, report = project(read(summary)["source"], rows)
    expect(packet == raw and encode(report, pretty=True) == summary, "public-data-mismatch")
    return rows, report


def check_shift(folder):
    rows, timing = check(folder)
    expect(timing["source"]["mode"] == "continuous", "shift-only")
    expect(timing["atLeast21600s"] and timing["jobWindowsAtLeast21600s"], "six-hours")
    metrics = read(local(folder / "metrics.json").read_bytes())
    release = metrics["release"]
    expect(release["stage"] == "final", "closed-run")
    work, calc = metrics["assignment"], metrics["timing"]
    expect(calc["logSHA256"] == timing["jobsSHA256"] and
           calc["first"] == timing["firstBeginUTC"] and calc["last"] == timing["lastCommitUTC"],
           "timestamps-and-digest")
    expect(round(calc["secondsVerified"] * 1000) == timing["continuousEvidenceMs"] and
           round(calc["inside"] * 1000) == timing["insideJobWindowsMs"], "accounted-time")
    counts = timing["counts"]
    n = len(rows)
    expect(n == work["total"] == timing["localResults"] and
           sum(metrics["jobsByVerdict"].values()) == n and work["all"]["rows"] == 3*n, "jobs")
    expect(counts["http2xx"] == calc["requests"] == work["selections"] == 2*n and
           counts["fallbackProbes"] == work["fallback"] and
           counts["adviceCalls"] == len(work["advice"]), "requests")
    expect(Counter(r["phase"] for r in rows) == calc["phases"] and
           work["primary"]["rows"] == calc["phases"]["primary"], "phases")
    start = millis(calc["first"])
    slots = Counter((millis(r["commitUTC"]) - start) // 1800000 for r in rows)
    expect(calc["slots"] == [slots[i] for i in range(max(slots) + 1)], "chart")
    expect(work["groups"] == release["held"] + release["proposals"] ==
           sum(release["byReason"].values()) and
           sum(metrics["groupStatus"].values()) == work["planned"], "release-arithmetic")
    return {k: timing[k] for k in ("firstBeginUTC", "lastCommitUTC", "localResults",
                                  "continuousEvidenceMs", "insideJobWindowsMs", "jobsSHA256")}


if __name__ == "__main__":
    try:
        print(json.dumps(check_shift(Path("runs")), indent=2))
    except Invalid as exc:
        sys.exit(str(exc))
    except (OSError, KeyError, IndexError, TypeError, AttributeError, ValueError, OverflowError, RecursionError) as exc:
        sys.exit("Cannot read the run. Check the checkout and current folder. " + type(exc).__name__)
