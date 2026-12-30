import html from './html';

// Fica em uma rota, e não em public/, porque os rewrites do next.config rodam no servidor,
// e no Amplify ele não enxerga os arquivos de public/.
export const dynamic = 'force-static';

export function GET() {
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' },
  });
}
