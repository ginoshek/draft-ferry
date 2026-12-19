import Ajv from 'ajv';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { TARGET, migrate } from './migrate.mjs';

// Compile each dialect in a fresh registry. A failed compilation has no truth value.
function make(Validator, schema, label, errors) {
  try {
    const validator = new Validator({
      strict: false, ownProperties: true, validateFormats: true, logger: false,
      // A draft-07 reference replaces its siblings. Ajv 8 normally applies both.
      ...(Validator === Ajv ? {ignoreKeywordsWithRef: true} : {}),
      allErrors: false, loopRequired: 50, loopEnum: 50, inlineRefs: 15
    });
    addFormats(validator);
    const fn = validator.compile(schema);
    if (fn.$async) throw new Error('Async schemas are out of scope');
    return fn;
  } catch (error) {
  errors.push(label + ': ' + error.message.slice(0, 130));
  return null;
  }
}

export function compare(schema, examples) {
  const {candidate, changes, risks} = migrate(schema);
  const naiveSchema = typeof schema === "boolean" ? schema : {...schema, $schema: TARGET};
  const errors = [];

  const originalFn = make(Ajv, schema, 'original', errors);
  const naiveFn = make(Ajv2020, naiveSchema, 'naive', errors);
  const candidateFn = make(Ajv2020, candidate, 'candidate', errors);

  const rows = examples.map(ex => ({
    name: ex.name,
    expected: ex.expected ?? null,
    old: originalFn ? originalFn(ex.value) : null,
    naive: naiveFn ? naiveFn(ex.value) : null,
    candidate: candidateFn ? candidateFn(ex.value) : null
  }));

  return {candidate, changes, risks, errors, rows};
}
