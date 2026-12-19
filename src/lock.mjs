import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// SQLite gives up the writer lock on process death, including SIGKILL.
export function acquire(root) {
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(root, 'writer.sqlite'));
  try {
    db.exec('BEGIN IMMEDIATE');
  } catch (error) {
    db.close();
    throw new Error('Cannot acquire workspace lock. Check for an active worker.', { cause: error });
  }
  return () => db.close();
}
