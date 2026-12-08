import type { NextConfig } from 'next';
const config: NextConfig = { reactStrictMode: true, poweredByHeader: false, experimental: {serverActions:{bodySizeLimit:'16mb'}} };
export default config;
