export function verifyEvents(events) {
  const starts = { pick: 0, measure: 0, review: 0, verify: 0 };
  let restored = false, commits = 0, requests = 0;
  let previous;
  for (const event of events) {
    if (event.kind === 'workflow.step.started' && Object.hasOwn(starts,event.node)) starts[event.node]++;
    if (event.kind === 'http.start') requests++;
    if (event.kind === 'committed') commits++;
    if (event.kind === 'checkpoint') previous = event;
    if (event.kind === 'restore') {
      restored = previous?.next?.join() === 'review' && previous.key === event.key &&
        previous.sha256 === event.sha256 && previous.done.join() === 'input,pick,measure';
    }
  }
  return { restored, commits, starts, requests };
}
