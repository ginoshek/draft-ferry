import { canonical } from './canonical.mjs';
import { digest } from './files.mjs';

export function rank(groups) {
    return [...groups].sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        if (a.count !== b.count) return a.count - b.count;
        return a.ordinal - b.ordinal;
    });
}

export function planKey(revision, config, rows) {
    return digest(canonical({ revision, model: config.model, rows, version: 2 }));
}
