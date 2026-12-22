import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@threadstack/ui', '@threadstack/schemas'],
};

export default nextConfig;
