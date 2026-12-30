import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Uma foto reduzida pelo painel tem até 2 MB; o padrão do Next é 1 MB.
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  // O PWA (apps/mobile exportado por scripts/build-pwa.mjs) é uma página só; as rotas dele abrem o mesmo arquivo.
  async rewrites() {
    return ['/', '/explorar', '/favoritos', '/perfil', '/montar', '/roteiro', '/categoria/:id', '/item/:id']
      .map((source) => ({ source, destination: '/app.html' }));
  },
  async headers() {
    const forever = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];
    return [
      { source: '/_expo/:path*', headers: forever },
      { source: '/assets/:path*', headers: forever },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Referrer-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
