import { listSchemas, readSchema, examplesFor } from './fixtures.mjs'
import { external } from './select.mjs'

export function* storeGroups(root) {
  for (const id of listSchemas(root)) {
    const {data:schema,rounded} = readSchema(root, id)
    if (!/^https?:\/\/json-schema\.org\/draft-07\/schema#?$/.test(schema.$schema)) continue
    if (external(schema)) continue
    const { examples, omitted } = examplesFor(root, id)
    if (examples.length) yield { source: 'store', id, schema, examples, omitted, precisionRisk:rounded || examples.some(e=>e.rounded) }
  }
}
