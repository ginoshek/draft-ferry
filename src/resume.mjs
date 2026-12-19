import { digest, load, writeAtomic } from './files.mjs';
import { createCrew } from './crew.mjs';

function record(emit, checkpointPath) {
  return evt => {
    if (evt.kind === 'workflow.checkpointed') {
      const cp = evt.checkpoint;
      if (!['finished','after_superstep'].includes(cp.phase)) return;
      writeAtomic(checkpointPath, cp);
      emit({ kind: 'checkpoint', done: cp.completedNodeIds, next: cp.nextNodeIds,
        phase: cp.phase, sha256: digest(cp), step: cp.superstep });
    } else if (evt.nodeId || evt.kind === 'workflow.started' || evt.kind === 'workflow.finished') {
      emit({ kind: evt.kind, node: evt.nodeId, step: evt.superstep });
    }
  };
}

function validateCheckpoint(cp, input) {
  if (!cp?.state?.input || digest(cp.state.input) !== digest(input)) {
    throw new Error('Checkpoint input changed');
  }
  if (!['finished', 'after_superstep'].includes(cp.phase)) {
    throw new Error('Checkpoint requires inspection');
  }
}

export async function review({ model, input, checkpointPath, emit, observe, verify }) {
  const previous = load(checkpointPath);
  if (previous !== undefined) {
    validateCheckpoint(previous, input);
    emit({ kind: 'restore', sha256: digest(previous), done: previous.completedNodeIds,
      next: previous.nextNodeIds, phase: previous.phase });
  }
  if (previous?.phase !== 'finished') {
    const { runner, workflow } = createCrew(model, record(emit, checkpointPath), observe, verify);
    const result = previous
      ? await runner.resume(workflow, { input: previous.state.input }, { checkpoint: previous })
      : await runner.run(workflow, { input });
    if (result.status !== 'succeeded') throw new Error('Workflow failed: ' + result.status);
  }
  const final = load(checkpointPath);
  validateCheckpoint(final, input);
  if (final.phase !== 'finished') throw new Error('Incomplete checkpoint');
  const { pick, measure, review: second, verify: last } = final.state.nodes;
  return { checked: last.content, pick: pick.content, observed: measure.content, review: second.content,
    restored: previous !== undefined, sha256: digest(final) };
}
