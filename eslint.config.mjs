import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
export default defineConfig([
  ...nextVitals, ...nextTs,
  { rules: {'@typescript-eslint/no-explicit-any':'error','no-restricted-syntax':['error',{selector:'TSUnknownKeyword',message:'Use explicit validated types.'}]} },
  globalIgnores(['.next/**','next-env.d.ts','node_modules/**'])
]);
