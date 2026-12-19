import { argumentsFor } from './args.mjs';
import { finish } from './publish.mjs';
import { execute } from './run.mjs';

const config = argumentsFor(process.argv.slice(2));
const run = await execute(config,finish);
console.log(JSON.stringify(run,null,2));
