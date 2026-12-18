import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Never let `next dev` and `next build` mutate the same chunk graph.
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  // pnpm monorepo: trace server files from the repository root so hoisted dependencies are bundled
  // for AWS Amplify (WEB_COMPUTE / SSR). Do NOT set `output: 'export'`: the app needs a server
  // (Server Components, Server Actions and Route Handlers).
  outputFileTracingRoot: repositoryRoot,
};

export default nextConfig;
