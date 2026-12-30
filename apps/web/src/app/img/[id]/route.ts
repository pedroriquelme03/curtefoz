import { db } from '@/lib/db';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const missing = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return missing();
  try {
    const { rows } = await (await db()).query('select data from public.listing_photos where id = $1', [id]);
    if (!rows[0]) return missing();
    // Cada foto nova ganha outro id, então esta resposta nunca muda.
    return new Response(new Uint8Array(rows[0].data), {
      headers: {
        'Content-Type': 'image/jpeg',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('falha ao ler foto', id, error);
    return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
