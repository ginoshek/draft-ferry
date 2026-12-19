import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { writeAtomic } from '../src/files.mjs';
import { plan } from '../src/corpus.mjs';
import { readSchema,examplesFor } from '../src/fixtures.mjs';
import { baseline,priority } from '../src/matrix.mjs';
import { options } from '../src/edits.mjs';
import { adviser,trial } from '../src/adviser.mjs';
import { requestRepair } from '../src/dispatch.mjs';

function tmp(t) {
  const root = mkdtempSync(join(tmpdir(),'ferry-src-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  return root;
}

test('read a small corpus, preserving gaps and omitting references to other files', t => {
  const root = tmp(t);
  const schemas = join(root,'src','schemas','json');
  const v = { $schema:'http://json-schema.org/draft-07/schema#',type:'number' };
  writeAtomic(join(schemas,'price.json'),v);
  writeAtomic(join(schemas,'remote.json'),{ ...v,$ref:'extra.json' });
  writeAtomic(join(schemas,'empty.json'),v);
  writeAtomic(join(schemas,'other.json'),{});
  writeAtomic(join(schemas,'non-schema.txt'),v);
  const accepted = join(root,'src','test','price');
  mkdirSync(accepted,{recursive:true});
  writeFileSync(join(accepted,'1.json'),'{');
  writeFileSync(join(accepted,'2.json'),'x'.repeat(120001));
  writeAtomic(join(accepted,'3.json'),0);
  writeAtomic(join(root,'src','negative_test','price','4.json'),'zero');
  const groups = plan({store:root});
  assert.equal(groups.length,1);
  assert.deepEqual(groups[0].rows.map(j=>j.index),[2,3]);
  assert.equal(groups[0].omitted.length,2);
  assert.throws(()=>readSchema(root,'../other'));
  assert.throws(()=>examplesFor(root,'../other'));
  assert.equal(priority(baseline(groups[0])),5);
});

test('filter optional cases while keeping original suite indices and labels', t => {
  const suite = tmp(t);
  const sample = { schema:true, tests:[{data:false,valid:true}] };
  const tests = [
    { ...sample,tags:['optional'] },{ ...sample,compatibility:'2020' },
    { ...sample,schema:{ $ref:'other.json' } },{ ...sample,externalSchemas:{ alias:{} } },
    sample
  ];
  writeAtomic(join(suite,'validation','tests','test.json'),{tests});
  const list = plan({suite});
  assert.equal(list.length,1);
  assert.equal(list[0].id,'conformance/test.json#4');
  assert.equal(list[0].rows[0].expected,true);
});

test('a scoped repair is recompiled, tested and cached as evidence only', t => {
  const root = tmp(t);
  const sample = join(root,'case.json');
  const schema = { properties:{ foo:{ $ref:'#/definitions/list', maxItems:1 } },definitions:{ list:{ type:'array' } } };
  const ex = { index:0,name:'extra',value:{foo:[1,2]},expected:true };
  writeAtomic(sample,{schema,examples:[ex]});
  const group = plan({sample})[0];
  const matrix = baseline(group);
  assert.equal(priority(matrix),0);
  const remove = options(matrix.report.candidate,matrix.flags);
  assert.deepEqual(remove,['/properties/foo/maxItems']);
  const trail = [];
  const ask = () => JSON.stringify({remove,why:'isolate'});
  const advise = adviser({ root,id:group.id,binary:'fixture',matrix,emit:e=>trail.push(e.kind),ask });
  const follow = { row:matrix.cases[0].row,value:ex.value };
  const report = advise(follow);
  assert.equal(report.after,0);
  assert.ok(report.before > 0);
  assert.equal(advise(follow).cached,true);
  assert.deepEqual(trail,['tirion.start','tirion.finished']);
  assert.equal(trial(matrix,{ remove:[] },follow).outcome,'withheld');
  assert.equal(matrix.report.candidate.properties.foo.maxItems,1);
  assert.equal(requestRepair(join(root,'missing-binary'),'diagnostic'),null);
});

test('group priority promotes disagreements before routine cases', () => {
  const sample = { verdict: { calc: {} },report: { changes:[] },flags:[] };
  for (const [field,n] of [['contradictions',1],['candidateErrors',2]]) {
    assert.equal(priority({ ...sample,verdict:{ calc:{ [field]:1 } } }),n);
  }
  assert.equal(priority({ ...sample,report:{ changes:['tuple'] } }),3);
  assert.equal(priority({ ...sample,flags:['risk'] }),4);
});
