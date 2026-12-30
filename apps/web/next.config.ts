import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Uma foto reduzida pelo painel tem até 2 MB; o padrão do Next é 1 MB.
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  // O PWA (apps/mobile exportado por scripts/build-pwa.mjs) é uma página só; as rotas dele abrem o mesmo arquivo.
  async rewrites() {
    const app = ['/', '/explorar', '/favoritos', '/perfil', '/conta/excluir', '/montar', '/roteiro', '/categoria/:id', '/item/:id']
      .map((source) => ({ source, destination: '/app.html' }));
    // O login do Amplify sempre devolve a pessoa na raiz do site, com esta marca.
    const login = { source: '/', has: [{ type: 'query' as const, key: 'amplifygen3_mode' }], destination: '/entrar/volta' };
    return [login, ...app];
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
