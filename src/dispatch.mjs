import { spawnSync } from 'node:child_process';

export function requestRepair(binary, prompt) {
  try {
    const result = spawnSync(binary, [
      '--mode', 'ask',
      '--deny-tool', '*',
      '--max-model-requests', '1',
      '--no-subagents',
      '--no-memory-auto-save',
      '--access', 'workspace',
      '--shell-sandbox', 'required',
      '--prompt-permission-mode', 'fail-on-ask',
      '--format', 'jsonl',
      '--timeout', '180',
      '--prompt', '-',
    ], {
      input: prompt,
      encoding: 'utf8',
      timeout: 190000,
      maxBuffer: 2000000,
      shell: false,
    });

    if (result.status !== 0) {
      return null;
    }

    const lines = result.stdout.trim().split('\n');
    const events = lines.map(line => JSON.parse(line));

    const lastEvent = events[events.length - 1];
    if (lastEvent.type !== 'run_outcome' || lastEvent.data.outcome.status !== 'completed') {
      return null;
    }

    if (events.some(e => e.type === 'tool_call_started')) {
      return null;
    }

    const deltas = events
      .filter(e => e.type === 'text_delta')
      .map(e => e.data)
      .join('');

    return deltas;
  } catch {
    return null;
  }
}
