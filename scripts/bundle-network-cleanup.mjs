import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
await build({entryPoints:[join(root,'functions/network-cleanup.ts')],bundle:true,platform:'node',target:'node24',format:'esm',outfile:join(root,'test-results/network-cleanup/index.mjs'),banner:{js:"import{createRequire as ___cr}from'module';import{fileURLToPath as ___f}from'url';import{dirname as ___d}from'path';const require=___cr(import.meta.url);const __filename=___f(import.meta.url);const __dirname=___d(__filename);"}});
