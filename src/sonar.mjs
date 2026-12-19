import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assessGate } from './gate.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, {
  cwd: repo, encoding: 'utf8', timeout: 5000, stdio: ['ignore','pipe','pipe']
}).trim();

export function checkout() {
  try {
    const revision = git('rev-parse','HEAD');
    const main = git('branch','--show-current') === 'main';
    const pending = git('status','--porcelain','--','src','test','package.json','package-lock.json');
    return { revision, clean: main && !pending };
  } catch {
    return { revision: null, clean: false };
  }
}

async function get(path, query) {
  const endpoint = new URL('https://sonarcloud.io/api/' + path);
  endpoint.search = new URLSearchParams(query);
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(20000), redirect: 'error' });
  if (!response.ok) throw new Error(path + ' HTTP ' + response.status);
  return response.json();
}

export async function snapshot(project, read = get) {
  if (!/^[A-Za-z0-9_.:-]{1,160}$/.test(project)) throw new Error('Invalid Sonar project key');
  const [latest, branches, issues] = await Promise.all([
    read('project_analyses/search', { project, branch: 'main', ps: 1 }),
    read('project_branches/list', { project }),
    read('issues/search', { componentKeys: project, resolved: 'false', ps: 10 })
  ]);
  const main = branches.branches.find(b => b.isMain && b.name === 'main');
  const analysis = latest.analyses[0];
  if (!analysis?.revision || main?.commit?.sha !== analysis.revision || !analysis.key) {
    throw new Error('Cannot align main and latest analysis');
  }
  const { projectStatus } = await read('qualitygates/project_status', { analysisId: analysis.key });
  return {
    analysis: { project, branch: main.name, revision: analysis.revision,
      key: analysis.key, date: analysis.date },
    projectStatus,
    issues: { total: issues.total, rules: issues.issues.map(x => x.rule) }
  };
}

export async function checkCloud(project, source = checkout(), read) {
  const at = new Date().toISOString();
  if (!project || !source.clean) {
    return { at, gate: { pass: false, reason: 'No project or unverified checkout' } };
  }
  try {
    const facts = await snapshot(project, read);
    return { at, gate: assessGate(facts, source.revision), facts };
  } catch {
    return { at, gate: { pass: false, reason: 'Cannot verify current main' } };
  }
}
