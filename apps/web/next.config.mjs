/** @type {import('next').NextConfig} */
const nextConfig = {
  // Never let `next dev` and `next build` mutate the same chunk graph.
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
};

export default nextConfig;
