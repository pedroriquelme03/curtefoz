import { isAirbnb } from './outbound';

/** Nesta categoria o contato é o anúncio no Airbnb. */
export const AIRBNB_CATEGORY = 'casas';

/** Nesta categoria os serviços são marcados em uma lista, para os filtros do app ficarem iguais em todos os lugares. */
export const SERVICES_CATEGORY = 'mochileiros';
export const services = ['Água', 'Esgoto', 'Gás', 'Energia', 'Banheiro', 'Camping', 'Estacionamento', 'Wi-Fi'];

export type Fact = { icon: string; label: string; value: string };
export type ListingInput = {
  name: string; category: string; summary: string; about: string; tags: string[]; facts: Fact[];
  website: string | null; whatsapp: string | null; location: string | null; position: number; sample: boolean; published: boolean;
};
export type FieldErrors = Partial<Record<'name' | 'category' | 'summary' | 'about' | 'tags' | 'facts' | 'website' | 'whatsapp' | 'location' | 'position' | 'photo', string>>;

/** Ícones que existem no app (MaterialCommunityIcons). */
export const factIcons: [string, string][] = [
  ['information-outline', 'Informação'], ['clock-outline', 'Horário'], ['cash', 'Preço'], ['map-marker-outline', 'Endereço'],
  ['credit-card-outline', 'Pagamento'], ['translate', 'Idiomas'], ['card-account-details-outline', 'Cadastur / registro'],
  ['bed-outline', 'Quartos'], ['account-group-outline', 'Hóspedes'],
  ['car', 'Carro'], ['car-estate', 'SUV'], ['van-passenger', 'Van'], ['taxi', 'Táxi'], ['pool', 'Piscina'], ['wifi', 'Wi-Fi'],
  ['coffee-outline', 'Café da manhã'], ['tshirt-crew-outline', 'O que vestir'],
];

export const slugify = (name: string) =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

/** Aceita "(45) 99999-0000", "5545999990000" ou, para outros países, "+595 ...". */
export function normalizeWhatsapp(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (raw.trim().startsWith('+')) return digits.length >= 10 && digits.length <= 15 ? digits : null;
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) return digits;
  return digits.length === 10 || digits.length === 11 ? `55${digits}` : null;
}

export function normalizeWebsite(raw: string): string | null {
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username) return null;
    if (isAirbnb(url.href)) {
      // O link copiado traz datas e códigos da busca de quem copiou; o turista precisa do anúncio limpo.
      url.search = '';
      url.hash = '';
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function parseListing(form: FormData): { value: ListingInput; errors: FieldErrors } {
  const text = (key: string) => String(form.get(key) ?? '').trim();
  const errors: FieldErrors = {};
  const required = (key: 'name' | 'summary' | 'about', max: number, message: string) => {
    const value = text(key);
    if (!value) errors[key] = message;
    else if (value.length > max) errors[key] = `Use até ${max} caracteres (agora são ${value.length}).`;
    return value;
  };

  const website = text('website');
  const whatsapp = text('whatsapp');
  const tags = [...new Set([...form.getAll('service').map(String), ...text('tags').split(',')].map((t) => t.trim()).filter(Boolean))];
  const icons = form.getAll('factIcon').map(String);
  const labels = form.getAll('factLabel').map((v) => String(v).trim());
  const values = form.getAll('factValue').map((v) => String(v).trim());
  const facts = labels
    .map((label, i) => ({ icon: icons[i] ?? '', label, value: values[i] ?? '' }))
    .filter((f) => f.label || f.value);
  const position = Number(text('position') || 0);

  const value: ListingInput = {
    name: required('name', 80, 'Informe o nome.'),
    category: text('category'),
    summary: required('summary', 80, 'Escreva uma frase curta.'),
    about: required('about', 2000, 'Escreva a descrição.'),
    tags, facts, position,
    website: website ? normalizeWebsite(website) : null,
    whatsapp: whatsapp ? normalizeWhatsapp(whatsapp) : null,
    location: text('location') || null,
    sample: form.get('sample') === 'on',
    published: form.get('published') === 'on',
  };

  if (text('location').length > 200) errors.location = 'Use até 200 caracteres.';
  if (!value.category) errors.category = 'Escolha a categoria.';
  if (website && !value.website) errors.website = 'Endereço inválido. Ele precisa começar com https://.';
  else if (value.category === AIRBNB_CATEGORY && (value.website ? !isAirbnb(value.website) : value.published && !value.sample)) {
    errors.website = 'Cole o link do anúncio no Airbnb, como https://www.airbnb.com.br/rooms/123.';
  }
  if (whatsapp && !value.whatsapp) errors.whatsapp = 'Número inválido. Use DDD e número; para outro país, comece com +.';
  if (tags.length > 14 || tags.some((t) => t.length > 24)) errors.tags = 'Use até 14 etiquetas curtas, de até 24 letras.';
  if (facts.length > 8) errors.facts = 'Use até 8 informações.';
  else if (facts.some((f) => !f.label || !f.value)) errors.facts = 'Preencha o título e o texto de cada informação.';
  else if (facts.some((f) => f.label.length > 40 || f.value.length > 120 || !factIcons.some(([id]) => id === f.icon))) errors.facts = 'Há uma informação longa demais ou com ícone inválido.';
  if (!Number.isInteger(position) || position < 0 || position > 9999) errors.position = 'Use um número de 0 a 9999.';
  return { value, errors };
}
