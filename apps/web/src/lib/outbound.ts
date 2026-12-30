export type Channel = 'site' | 'whatsapp';
export type Destination = { channel: Channel; url: string };

type Contact = { id: string; name: string; category_id: string; website_url: string | null; whatsapp: string | null };

/** O destino sai sempre do banco, nunca da URL: assim o link não serve para redirecionar a qualquer site. */
export function destinationFor(listing: Contact): Destination | undefined {
  if (listing.website_url) {
    const url = new URL(listing.website_url);
    url.searchParams.set('utm_source', 'curtefoz');
    url.searchParams.set('utm_medium', 'app');
    url.searchParams.set('utm_campaign', listing.category_id);
    url.searchParams.set('utm_content', listing.id);
    return { channel: 'site', url: url.toString() };
  }
  if (listing.whatsapp) {
    const text = encodeURIComponent(`Olá, ${listing.name}! Encontrei você no Curte Foz.`);
    return { channel: 'whatsapp', url: `https://wa.me/${listing.whatsapp}?text=${text}` };
  }
}

const BOTS = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slurp|curl|wget|monitor/i;

/** Robôs e pré-visualizações de link são redirecionados, mas não contam como clique. */
export const isBot = (userAgent: string | null) => !userAgent || BOTS.test(userAgent);

export const platformFrom = (value: string | null) =>
  value === 'ios' || value === 'android' || value === 'web' ? value : 'outro';
