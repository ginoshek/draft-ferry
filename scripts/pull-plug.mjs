import { once } from 'node:events';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, watch } from 'node:fs';
import { join } from 'node:path';
import { workspace } from '../src/workspace.mjs';
import { parseArgs } from 'node:util';
import { verifyEvents } from '../src/receipt.mjs';
import { digest, load, writeAtomic } from '../src/files.mjs';

const { values } = parseArgs({ options: {
  run: { type: 'string' }, endpoint: { type: 'string' },
  model: { type: 'string' }, replay: { type: 'boolean',default:false }
} });
const out = workspace(values.run);
if (existsSync(out)) throw new Error('Choose a new run name for the interruption exercise');
mkdirSync(out,{ recursive:true,mode:0o700 });
const file = join(out,'events.jsonl');
const fixture = values.replay ? await (await import('./replay.mjs')).start() : null;
const mode = values.replay ? 'REPLAY' : 'LIVE';
const endpoint = fixture?.endpoint ?? values.endpoint;
const model = fixture?.model ?? values.model;
const args = ['src/night.mjs','--run',values.run,'--sample','examples/coordinates.json',
  '--limit','1','--endpoint',endpoint,'--model',model];
const output = [];
function show(stage, facts) {
  const row = { at:new Date().toISOString(),mode,stage,...facts };
  output.push(row);
  console.log(JSON.stringify(row));
}

function read() {
  if (!existsSync(file)) return [];
  const text = readFileSync(file,'utf8');
  return text.split('\n').slice(0,-1).map(s => JSON.parse(s));
}

function interrupt(worker) {
  let fired = false;
  const watcher = watch(out,() => {
    if (fired) return;
    const events = read();
    const calls = events.filter(e => e.kind === 'http.start');
    if (calls.length !== 2) return;
    const saved = events.filter(e => e.kind === 'checkpoint').at(-1);
    if (saved?.next?.join() !== 'review') return;
    fired = true;
    show('review in flight',{ done:saved.done, sha256:saved.sha256,requests:calls.length });
    // Let the request reach the local server before interrupting the worker.
    setTimeout(() => { if (worker.exitCode === null) worker.kill('SIGKILL'); },120);
  });
  return watcher;
}

async function invoke(breakRun) {
  const worker = spawn(process.execPath,args,{ stdio:['ignore','pipe','inherit'] });
  const watcher = breakRun ? interrupt(worker) : undefined;
  let text = '';
  worker.stdout.on('data', chunk => { text += chunk; });
  const [code,signal] = await once(worker,'close');
  watcher?.close();
  if (breakRun) {
    assert.equal(signal,'SIGKILL');
    show('worker terminated',{ signal, commits:read().filter(e=>e.kind === 'committed').length });
  } else {
    assert.equal(code,0);
    return JSON.parse(text);
  }
}

async function prove() {
  show('starting',{model});
  await invoke(true);
  const interrupted = read();
  const requests = interrupted.filter(e=>e.kind==='http.start');
  assert.equal(requests.length,2);
  const key = requests[0].key;
  const prior = load(join(out,'steps',key + '.json'));
  assert.deepEqual(prior.nextNodeIds,['review']);
  assert.equal(interrupted.filter(e=>e.kind==='committed').length,0);
  show('restarting',{ next:prior.nextNodeIds,sha256:digest(prior) });
  const second = await invoke(false);
  assert.equal(second.newResults,1);
  const proof = verifyEvents(read());
  assert.deepEqual(proof,{ restored:true, commits:1, starts:{pick:1,measure:1,review:2,verify:1},requests:3 });
  show('restored',proof);
  const hash = digest(read());
  const third = await invoke(false);
  assert.equal(third.reused,1);
  assert.equal(hash,digest(read()));
  const calls = read().filter(e => e.kind === 'http.start');
  assert.equal(calls[2].request,calls[1].request);
  show('repeat',{ reused:third.reused,additionalRequests:0,events:hash });
  writeAtomic(join(out,'interruption.json'),output);
}
try { await prove(); } finally { fixture?.stop(); }
