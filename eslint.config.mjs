import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
export default defineConfig([...nextVitals, ...nextTs, globalIgnores(['.next/**','.next-rn5/**','.next-rn5-dev/**','.next-rn5-intake/**','.npm-cache/**','docs/planning/**','playwright-report/**','test-results/**','next-env.d.ts'])]);
