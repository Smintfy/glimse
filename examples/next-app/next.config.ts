import type { NextConfig } from 'next';

const config: NextConfig = {
  // The workspace gives glimse as TypeScript source. The npm package is JavaScript and doesn't need this.
  transpilePackages: ['glimse'],
  experimental: {
    agentUpgrade: 'security',
  },
};

export default config;
