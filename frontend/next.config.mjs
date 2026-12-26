import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export keeps the existing nginx-based image/deploy path (port 80 +
  // GET /) working untouched. Every data view is a client component that calls
  // the API from the browser, exactly like the previous single-file build.
  output: 'export',
  reactStrictMode: true,
  // `trailingSlash` makes Next emit `tasks/index.html` so a plain nginx
  // `try_files $uri $uri/ ...` serves nested routes without extra config.
  trailingSlash: true,
  // The monorepo root has its own lockfile; pin tracing to this package so the
  // build does not warn about an inferred workspace root.
  outputFileTracingRoot: rootDir,
  images: { unoptimized: true }
};

export default nextConfig;
