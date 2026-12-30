export type Channel = 'site' | 'whatsapp' | 'mapa';
export type Destination = { channel: Channel; url: string };

type Contact = { id: string; name: string; category_id: string; website_url: string | null; whatsapp: string | null };

export const mapFor = (location: string): Destination => ({
  channel: 'mapa', url: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location)}`,
});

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

const AIRBNB = /^(?:[a-z0-9-]+\.)*(?:airbnb\.[a-z]{2,3}(?:\.[a-z]{2})?|abnb\.me)$/i;

export const isAirbnb = (url: string) => AIRBNB.test(new URL(url).hostname);

/** O que o app precisa saber para escrever o botão, sem receber o endereço nem o telefone. */
export const contactFor = (site: string | null, whatsapp: string | null) =>
  site ? (isAirbnb(site) ? 'airbnb' : 'site') : whatsapp ? 'whatsapp' : null;

const BOTS = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slurp|curl|wget|monitor/i;

/** Robôs e pré-visualizações de link são redirecionados, mas não contam como clique. */
export const isBot = (userAgent: string | null) => !userAgent || BOTS.test(userAgent);

export const platformFrom = (value: string | null) =>
  value === 'ios' || value === 'android' || value === 'web' ? value : 'outro';
