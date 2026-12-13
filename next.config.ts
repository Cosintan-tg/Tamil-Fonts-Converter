import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async headers() {
    const immutable = [
      { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
    ];
    return [
      { source: '/ocr-models/:version/:file', headers: immutable },
      { source: '/ocr-runtime/:version/:file', headers: immutable },
      { source: '/ocr-runtime/:version/:folder/:file', headers: immutable },
    ];
  },
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
  experimental: {
    globalNotFound: true,
  },
};

export default nextConfig;
