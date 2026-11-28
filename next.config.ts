import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Allow opening the local preview via 127.0.0.1 (Cursor publish screenshot / some browsers).
  // Without this, Next blocks HMR and the client never hydrates — typing text stays blank.
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
