import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { digest, event, load, writeAtomic } from './files.mjs';

export function ledger(root, key) {
  if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) throw new Error('Invalid key');
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const checkpointPath = join(root, 'steps', key + '.json');
  const rowFile = join(root, 'results', key + '.json');

  function existing() {
    const envelope = load(rowFile);
    if (envelope === undefined) return undefined;
    if (envelope?.key !== key || !envelope.result || digest(envelope.result) !== envelope.hash) {
      throw new Error('Result integrity failure');
    }
    return envelope.result;
  }

  function emit(fields) {
    event(join(root, 'events.jsonl'), { ...fields, key });
  }

  function commit(result) {
    if (!result || typeof result !== 'object') throw new TypeError('Expected result');
    const prior = existing();
    const hash = digest(result);
    if (prior !== undefined) {
      if (digest(prior) !== hash) throw new Error('Refusing to replace a different result');
      return prior;
    }
    writeAtomic(rowFile, { key, hash, result });
    const verified = existing();
    emit({ kind: 'committed', hash });
    return verified;
  }

  return { checkpointPath, emit, existing, commit };
}
