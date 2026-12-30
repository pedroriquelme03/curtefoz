/** Regras da conversa de roteiro, sem nada de tela: perguntas, leitura das respostas e pedido final. */

export type Option = { id: string; label: string };

export type Answers = {
  people?: number;
  ages?: number[];
  arrival?: string; // AAAA-MM-DD
  departure?: string;
  stay?: 'hotel' | 'endereco' | 'indefinido';
  place?: string;
  transport?: string[];
  attractions?: string[]; // ids do catálogo, ou SURPRISE
  budget?: 'baixo' | 'medio' | 'alto';
  languages?: string[];
};
export type Step = keyof Answers;
/** O que vai para a IA quando a API existir. */
export type TripRequest = Required<Omit<Answers, 'place'>> & { place?: string };

export type Message = { id: number; from: 'agent' | 'user'; text: string; at: number; card?: 'summary' | 'preview' };
export type Stage = 'asking' | 'review' | 'fixing' | 'ready';
export type Chat = { messages: Message[]; answers: Answers; stage: Stage; error?: string };

export const SURPRISE = 'sugestoes';
export const MAX_DAYS = 30;

export const stayOptions: Option[] = [
  { id: 'hotel', label: 'Em um hotel' }, { id: 'endereco', label: 'Em outro endereço' }, { id: 'indefinido', label: 'Ainda não sei' },
];
export const transportOptions: Option[] = [
  { id: 'onibus', label: 'Ônibus' }, { id: 'uber', label: 'Uber' }, { id: 'taxi', label: 'Táxi' },
  { id: 'motorista', label: 'Motorista privado' }, { id: 'carro', label: 'Estou de carro' },
];
export const budgetOptions: Option[] = [{ id: 'baixo', label: 'Baixo' }, { id: 'medio', label: 'Médio' }, { id: 'alto', label: 'Alto' }];
export const languageOptions: Option[] = [{ id: 'Português', label: 'Português' }, { id: 'Espanhol', label: 'Espanhol' }, { id: 'Inglês', label: 'Inglês' }];
export const reviewOptions: Option[] = [{ id: 'montar', label: 'Montar roteiro' }, { id: 'corrigir', label: 'Corrigir algo' }];
export const fixOptions: Option[] = [
  { id: 'people', label: 'Pessoas e idades' }, { id: 'arrival', label: 'Datas' }, { id: 'stay', label: 'Hospedagem' },
  { id: 'transport', label: 'Transporte' }, { id: 'attractions', label: 'Atrativos' }, { id: 'budget', label: 'Orçamento' }, { id: 'languages', label: 'Idiomas' },
];

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Datas são texto AAAA-MM-DD, no fuso do aparelho. Contas em UTC, para o horário de verão não atrapalhar.
const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
export const todayIso = (now = new Date()) => iso(now.getFullYear(), now.getMonth() + 1, now.getDate());
export const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const weekday = (date: string) => new Date(Date.parse(date)).getUTCDay();
export const formatDate = (date: string) => {
  const [y, m, d] = date.split('-');
  return `${WEEKDAYS[weekday(date)]}, ${d}/${m}/${y}`;
};

function parseDate(text: string, min: string): string | undefined {
  const t = plain(text);
  if (/\bhoje\b/.test(t)) return todayIso();
  if (/\bamanha\b/.test(t)) return addDays(todayIso(), 1);
  const numeric = t.match(/\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d{2}))?\b/);
  const written = t.match(/\b(\d{1,2})o? de ([a-z]+)(?: de (\d{4}))?/);
  let day: number, month: number, year: string | undefined;
  if (numeric) [day, month, year] = [Number(numeric[1]), Number(numeric[2]), numeric[3]];
  else if (written) [day, month, year] = [Number(written[1]), MONTHS.findIndex((m) => plain(m).startsWith(written[2].slice(0, 3))) + 1, written[3]];
  else return undefined;
  const build = (y: number) => {
    const date = new Date(Date.UTC(y, month - 1, day));
    return month >= 1 && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? iso(y, month, day) : undefined;
  };
  if (year) return build(year.length === 2 ? 2000 + Number(year) : Number(year));
  const y = Number(min.slice(0, 4));
  const same = build(y);
  return same && same >= min ? same : build(y + 1);
}

export const dateLimits = (step: Step, answers: Answers) =>
  step === 'departure' && answers.arrival
    ? { min: answers.arrival, max: addDays(answers.arrival, MAX_DAYS - 1) }
    : { min: todayIso(), max: addDays(todayIso(), 730) };

const NUMBERS: Record<string, number> = { sozinho: 1, sozinha: 1, um: 1, uma: 1, casal: 2, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 };
const TRANSPORT: [string, RegExp][] = [['onibus', /onibus/], ['uber', /uber|\b99\b|aplicativo/], ['taxi', /taxi/], ['motorista', /motorista|privad|transfer/], ['carro', /carro/]];
const LANGUAGES: [string, RegExp][] = [['Português', /portugu/], ['Espanhol', /espan|castel/], ['Inglês', /ingl|english/]];

type Parsed = { patch: Answers } | { error: string };

/** Lê o que a pessoa escreveu para a pergunta atual. */
export function parse(step: Step, text: string, answers: Answers, attractions: Option[]): Parsed {
  const t = plain(text);
  switch (step) {
    case 'people': {
      const digits = t.match(/\d+/g)?.map(Number);
      const n = (digits ?? t.split(/[^a-z]+/).map((w) => NUMBERS[w] ?? 0)).reduce((a, b) => a + b, 0);
      return n >= 1 && n <= 30 ? { patch: { people: n } } : { error: 'Me diga um número de 1 a 30, por exemplo: 4.' };
    }
    case 'ages': {
      const people = answers.people ?? 1;
      const ages = [...t.matchAll(/(\d+)\s*(mes)?/g)].map((m) => (m[2] ? 0 : Number(m[1])));
      if (ages.some((a) => a > 110)) return { error: 'Alguma idade ficou alta demais. Pode conferir?' };
      if (ages.length !== people) {
        return { error: people === 1 ? 'Me diga só a idade, por exemplo: 34.' : `Preciso de ${people} idades e entendi ${ages.length}. Escreva uma para cada pessoa, separadas por vírgula.` };
      }
      return { patch: { ages } };
    }
    case 'arrival':
    case 'departure': {
      const { min, max } = dateLimits(step, answers);
      const date = parseDate(text, min);
      if (!date) return { error: 'Não entendi a data. Toque no calendário ou escreva assim: 15/03.' };
      if (date < min) return { error: step === 'arrival' ? 'Essa data já passou. Qual é o dia da chegada?' : 'A volta precisa ser no dia da chegada ou depois.' };
      if (date > max) return { error: step === 'departure' ? `Por enquanto, monto roteiros de até ${MAX_DAYS} dias. Escolha uma volta até ${formatDate(max)}.` : 'Essa data está longe demais. Escolha uma nos próximos dois anos.' };
      return { patch: { [step]: date } };
    }
    case 'stay':
      if (/nao sei|ainda nao|nao decid/.test(t)) return { patch: { stay: 'indefinido' } };
      if (/^(em |no |num )?(um )?(hotel|resort|pousada|hostel)$/.test(t.trim())) return { patch: { stay: 'hotel' } };
      if (/^(em )?(outro )?(endereco|casa|airbnb|apartamento)$/.test(t.trim())) return { patch: { stay: 'endereco' } };
      // Já escreveu o nome ou o endereço: aproveita e não pergunta de novo.
      return { patch: { stay: /hotel|resort|pousada|hostel/.test(t) ? 'hotel' : 'endereco', place: text.trim().slice(0, 120) } };
    case 'place':
      return { patch: { place: text.trim().slice(0, 120) } };
    case 'transport': {
      const found = TRANSPORT.filter(([, re]) => re.test(t)).map(([id]) => id);
      return found.length ? { patch: { transport: found } } : { error: 'Escolha entre ônibus, Uber, táxi, motorista privado ou carro próprio.' };
    }
    case 'attractions': {
      if (/tanto faz|suger|sugest|surpre|qualquer/.test(t)) return { patch: { attractions: [SURPRISE] } };
      const found = attractions.filter((a) => {
        const words = plain(a.label).split(/\s+/).filter((w) => w.length > 3 && !['parque', 'usina', 'iguacu'].includes(w));
        return t.includes(plain(a.label)) || words.some((w) => t.includes(w));
      });
      return found.length ? { patch: { attractions: found.map((a) => a.id) } } : { error: 'Não achei esse atrativo. Marque na lista ou escolha “Quero sugestões”.' };
    }
    case 'budget':
      if (/baixo|econom|barat|pouco/.test(t)) return { patch: { budget: 'baixo' } };
      if (/medio|moderad|normal/.test(t)) return { patch: { budget: 'medio' } };
      if (/alto|luxo|sem limite/.test(t)) return { patch: { budget: 'alto' } };
      return { error: 'Escolha entre baixo, médio e alto.' };
    case 'languages': {
      const found = LANGUAGES.filter(([, re]) => re.test(t)).map(([id]) => id);
      return { patch: { languages: found.length ? found : [text.trim().slice(0, 60)] } };
    }
  }
}

const ORDER: Step[] = ['people', 'ages', 'arrival', 'departure', 'stay', 'place', 'transport', 'attractions', 'budget', 'languages'];

/** A primeira pergunta sem resposta. */
export const nextStep = (a: Answers): Step | undefined =>
  ORDER.find((step) => a[step] === undefined && !(step === 'place' && a.stay === 'indefinido'));

function question(step: Step, a: Answers): string {
  switch (step) {
    case 'people': return 'Quantas pessoas vão viajar, contando com você?';
    case 'ages': return a.people === 1 ? 'Qual é a sua idade?' : `Qual a idade de cada uma das ${a.people} pessoas? Separe por vírgula. Exemplo: 34, 32, 5.`;
    case 'arrival': return `Quando ${a.people === 1 ? 'você chega' : 'vocês chegam'} em Foz?`;
    case 'departure': return a.people === 1 ? 'E quando você vai embora?' : 'E quando vocês vão embora?';
    case 'stay': return 'Onde vai ser a hospedagem?';
    case 'place': return a.stay === 'hotel' ? 'Qual é o nome do hotel?' : 'Qual é a região ou o endereço? Pode ser só o bairro.';
    case 'transport': return `Como ${a.people === 1 ? 'prefere' : 'preferem'} se locomover? Pode marcar mais de um.`;
    case 'attractions': return 'Quais atrativos não podem faltar?';
    case 'budget': return 'Qual é o orçamento para gastar na viagem?';
    case 'languages': return `Que idiomas ${a.people === 1 ? 'você fala' : 'vocês falam'}? Se não estiver na lista, é só escrever.`;
  }
}

const labels = (ids: string[], options: Option[]) => ids.map((id) => options.find((o) => o.id === id)?.label ?? id).join(', ');
const attractionLabels = (ids: string[], options: Option[]) => labels(ids, [...options, { id: SURPRISE, label: 'Quero sugestões' }]);

export function summary(a: Answers, attractions: Option[]): { label: string; value: string }[] {
  const ages = (a.ages ?? []).map((n) => (n === 0 ? 'bebê' : String(n))).join(', ');
  return [
    { label: 'Pessoas', value: `${a.people} (idade: ${ages})` },
    { label: 'Chegada', value: formatDate(a.arrival!) },
    { label: 'Volta', value: formatDate(a.departure!) },
    { label: 'Hospedagem', value: a.stay === 'indefinido' ? 'Ainda não definida' : a.place! },
    { label: 'Transporte', value: labels(a.transport ?? [], transportOptions) },
    { label: 'Atrativos', value: attractionLabels(a.attractions ?? [], attractions) },
    { label: 'Orçamento', value: labels([a.budget!], budgetOptions) },
    { label: 'Idiomas', value: (a.languages ?? []).join(', ') },
  ];
}

export type PreviewDay = { title: string; items: string[] };

/** Prévia de exemplo, sem IA: só distribui os atrativos pelos dias. Trocar pela chamada da API. */
export function preview(a: Answers, attractions: Option[]): PreviewDay[] {
  const total = daysBetween(a.arrival!, a.departure!) + 1;
  const picked = a.attractions!.includes(SURPRISE) ? attractions.map((o) => o.id) : a.attractions!;
  // Com três dias ou mais, chegada e volta ficam livres.
  const first = total > 2 ? 1 : 0;
  const slots = total > 2 ? total - 2 : total;
  const perDay = Math.ceil(picked.length / slots) || 1;
  const days: PreviewDay[] = [];
  for (let i = 0; i < total; i++) {
    const visits = picked.slice((i - first) * perDay, (i - first + 1) * perDay);
    const items = i >= first && i < first + slots ? visits.map((id) => labels([id], attractions)) : [];
    if (i === 0) items.unshift('Chegada');
    if (i === total - 1) items.push('Volta');
    if (!items.length) items.push('Dia livre');
    days.push({ title: `Dia ${i + 1} · ${formatDate(addDays(a.arrival!, i)).slice(0, -5)}`, items });
  }
  return days;
}

const add = (chat: Chat, message: Omit<Message, 'id' | 'at'>): Chat => ({
  ...chat,
  messages: [...chat.messages, { ...message, id: (chat.messages.at(-1)?.id ?? 0) + 1, at: Date.now() }],
});

export function start(): Chat {
  const empty: Chat = { messages: [], answers: {}, stage: 'asking' };
  const hello = add(empty, { from: 'agent', text: 'Oi! Eu ajudo a montar o seu roteiro em Foz do Iguaçu. São perguntas rápidas: toque nas opções ou escreva.' });
  return add(hello, { from: 'agent', text: question('people', {}) });
}

/** Toque em uma opção da pergunta atual. */
export const answer = (chat: Chat, patch: Answers, text: string): Chat =>
  add({ ...chat, answers: { ...chat.answers, ...patch }, error: undefined }, { from: 'user', text });

const CLEARS: Record<string, Step[]> = { people: ['people', 'ages'], arrival: ['arrival', 'departure'], stay: ['stay', 'place'] };

export function choose(chat: Chat, option: Option): Chat {
  const said = add({ ...chat, error: undefined }, { from: 'user', text: option.label });
  if (option.id === 'montar') return { ...said, stage: 'ready' };
  if (option.id === 'corrigir') return { ...said, stage: 'fixing' };
  const answers = { ...said.answers };
  for (const step of CLEARS[option.id] ?? [option.id as Step]) delete answers[step];
  return { ...said, answers, stage: 'asking' };
}

/** Texto digitado, em qualquer momento da conversa. */
export function send(chat: Chat, raw: string, attractions: Option[]): Chat {
  const text = raw.trim();
  const t = plain(text);
  const fail = (error: string) => add({ ...chat, error }, { from: 'user', text });
  const as = (id: string) => choose(chat, { id, label: text });

  if (chat.stage === 'review') {
    if (/corrig|mud|troc|errad|\bnao\b/.test(t)) return as('corrigir');
    if (/mont|\bsim\b|\bok\b|pode|certo|isso/.test(t)) return as('montar');
    return fail('Posso montar o roteiro ou você quer corrigir algo?');
  }
  if (chat.stage === 'fixing') {
    const words: [string, RegExp][] = [['people', /pessoa|idade/], ['arrival', /data|chegada|volta|dia/], ['stay', /hosped|hotel|endereco/], ['transport', /transp|carro|uber|taxi|onibus/], ['attractions', /atrativ|passeio/], ['budget', /orcament|gast/], ['languages', /idioma|lingua/]];
    const hit = words.find(([, re]) => re.test(t));
    return hit ? as(hit[0]) : fail('O que você quer corrigir? Toque em uma das opções.');
  }
  if (chat.stage === 'ready') return fail('Ainda não consigo conversar sobre o roteiro pronto. Você pode corrigir uma resposta ou começar de novo.');

  const step = nextStep(chat.answers)!;
  const result = parse(step, text, chat.answers, attractions);
  return 'error' in result ? fail(result.error) : answer(chat, result.patch, text);
}

/** Resposta do assistente à última mensagem da pessoa. */
export function reply(chat: Chat): Chat {
  if (chat.error) return add({ ...chat, error: undefined }, { from: 'agent', text: chat.error });
  if (chat.stage === 'ready') return add(chat, { from: 'agent', text: 'Esta é uma prévia de como o roteiro vai aparecer:', card: 'preview' });
  if (chat.stage === 'fixing') return add(chat, { from: 'agent', text: 'Sem problema. O que você quer corrigir?' });
  const step = nextStep(chat.answers);
  if (step) return add({ ...chat, stage: 'asking' }, { from: 'agent', text: question(step, chat.answers) });
  return add({ ...chat, stage: 'review' }, { from: 'agent', text: 'Anotei tudo. Está certo?', card: 'summary' });
}
