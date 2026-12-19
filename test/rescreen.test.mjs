import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aggregate } from '../src/report.mjs';
import { baseline } from '../src/matrix.mjs';
import { proposals } from '../src/probes.mjs';
import { plan } from '../src/corpus.mjs';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

test('flag precision loss for an arbitrary source before proposing edits', t => {
  const root = mkdtempSync(join(tmpdir(),'ferry-precision-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const sample = join(root,'case.json');
  writeFileSync(sample,'{"schema":{"maximum":9007199254740993},"examples":[{"value":42,"expected":true}]}');
  const [group] = plan({sample});
  assert.ok(group.precisionRisk);
  assert.ok(baseline(group).verdict.reasons.includes('decimal precision'));
});

test('object key order cannot alter the generated test sequence', () => {
  assert.deepEqual(proposals({a:1,b:2},{}), proposals({b:2,a:1},{}));
});

test('content checks survive a cloud outage but never treat a fallback as a choice', () => {
  const verdict = { reasons:[] };
  const task = { verdict, primary:[{}], extra:[], omitted:0 };
  const entry = { verdict, rows:[], sound:true, approved:false, choices:[{fallback:false},{fallback:false}] };
  assert.equal(aggregate(task,[entry]).screened,true);
  entry.choices[0].fallback = true;
  assert.equal(aggregate(task,[entry]).screened,false);
});
