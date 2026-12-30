import type { ImageSource } from 'expo-image';
import type { ComponentProps } from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export type CategoryId = string;

export type Category = { id: CategoryId; label: string; title: string; icon: IconName; person?: boolean };

export type Item = {
  id: string;
  category: CategoryId;
  name: string;
  summary: string;
  about: string;
  tags: string[];
  facts: { icon: IconName; label: string; value: string }[];
  /** Site oficial. Só existe no catálogo de demonstração; na API o destino fica no servidor. */
  site?: string;
  /** Como falar com o parceiro. Vazio quando o cadastro ainda não tem contato. */
  contact?: 'site' | 'airbnb' | 'whatsapp' | null;
  /** Endereço ou coordenadas, para o botão "Como chegar". */
  location?: string | null;
  image?: ImageSource | number;
  /** Cadastro fictício, usado só no protótipo. */
  sample?: boolean;
  rating?: number | null;
};

const categories: Category[] = [
  { id: 'atrativos', label: 'Atrativos', title: 'Atrativos e parques', icon: 'camera' },
  { id: 'cachoeiras', label: 'Cachoeiras', title: 'Cachoeiras', icon: 'waterfall' },
  { id: 'restaurantes', label: 'Restaurantes', title: 'Restaurantes', icon: 'silverware-fork-knife' },
  { id: 'hoteis', label: 'Hotéis', title: 'Hotéis e resorts', icon: 'bed' },
  { id: 'casas', label: 'Casas', title: 'Casas para alugar', icon: 'home' },
  { id: 'mochileiros', label: 'Mochileiros', title: 'Mochileiros e motorhome', icon: 'caravan' },
  { id: 'motoristas', label: 'Motoristas', title: 'Motoristas privados', icon: 'steering', person: true },
  { id: 'guias', label: 'Guias', title: 'Guias de turismo', icon: 'map-marker-account', person: true },
  { id: 'taxi', label: 'Táxi', title: 'Táxi', icon: 'taxi', person: true },
  { id: 'lojas', label: 'Lojas', title: 'Lojas e compras', icon: 'shopping' },
];

const official = { icon: 'information-outline', label: 'Horários e ingressos', value: 'Consulte o site oficial' } as const;

const items: Item[] = [
  {
    id: 'cataratas-do-iguacu', category: 'atrativos', name: 'Cataratas do Iguaçu',
    summary: 'As quedas no Parque Nacional do Iguaçu',
    about: 'Um dos maiores conjuntos de quedas d’água do mundo, dentro do Parque Nacional do Iguaçu. A trilha do lado brasileiro dá a vista panorâmica e termina na passarela perto da Garganta do Diabo.',
    tags: ['Natureza', 'Família'], contact: 'site', site: 'https://cataratasdoiguacu.com.br/',
    image: require('../assets/hero-cataratas.jpg'),
    facts: [official, { icon: 'tshirt-crew-outline', label: 'Dica', value: 'Leve capa de chuva: a passarela molha' }],
  },
  {
    id: 'itaipu', category: 'atrativos', name: 'Usina de Itaipu',
    summary: 'Visita à hidrelétrica no rio Paraná',
    about: 'Hidrelétrica construída por Brasil e Paraguai no rio Paraná, com passeios de visitação pela barragem.',
    tags: ['Cultura', 'Família'], contact: 'site', site: 'https://turismoitaipu.com.br/',
    facts: [official],
  },
  {
    id: 'parque-das-aves', category: 'atrativos', name: 'Parque das Aves',
    summary: 'Aves da Mata Atlântica em viveiros de imersão',
    about: 'Parque dedicado à conservação de aves da Mata Atlântica, com viveiros em que o visitante entra. Fica perto da entrada das Cataratas, então dá para combinar os dois no mesmo dia.',
    tags: ['Natureza', 'Família'], contact: 'site', site: 'https://www.parquedasaves.com.br/',
    facts: [official],
  },
  {
    id: 'marco-das-tres-fronteiras', category: 'atrativos', name: 'Marco das Três Fronteiras',
    summary: 'Brasil, Argentina e Paraguai na mesma vista',
    about: 'Ponto onde os rios Iguaçu e Paraná se encontram e de onde se avistam os três países. O fim de tarde é o horário mais procurado.',
    tags: ['Cultura', 'Pôr do sol'], contact: 'site', site: 'https://marcodastresfronteiras.com.br/',
    facts: [official],
  },

  {
    id: 'saltos-del-monday', category: 'cachoeiras', name: 'Saltos del Monday',
    summary: 'Cachoeira no Paraguai, perto da fronteira', tags: ['Paraguai', 'Mirante'],
    about: 'Conjunto de quedas no rio Monday, em Presidente Franco, vizinha de Ciudad del Este. Fica do lado paraguaio: leve documento válido para cruzar a fronteira.',
    location: 'Saltos del Monday, Presidente Franco, Paraguai',
    facts: [{ icon: 'information-outline', label: 'Horários e ingresso', value: 'Confirme antes de ir' }],
  },
  {
    id: 'salto-arrechea', category: 'cachoeiras', name: 'Salto Arrechea',
    summary: 'Queda no fim de uma trilha na mata', tags: ['Argentina', 'Trilha'],
    about: 'Fica no lado argentino do Parque Nacional Iguazú, no fim da trilha Sendero Macuco. É uma caminhada na mata, bem mais tranquila que o circuito principal.',
    location: 'Sendero Macuco, Parque Nacional Iguazú, Argentina',
    facts: [{ icon: 'information-outline', label: 'Trilha e ingresso', value: 'Confirme com o parque antes de ir' }],
  },

  {
    id: 'brasa-da-fronteira', category: 'restaurantes', name: 'Brasa da Fronteira', sample: true, rating: 4.8,
    image: require('../assets/brasa-da-fronteira.jpg'),
    summary: 'Churrasco e cortes argentinos', tags: ['Churrasco', 'Família'],
    about: 'Cortes na brasa, buffet de saladas e espaço para crianças.',
    facts: [{ icon: 'clock-outline', label: 'Horário', value: '11h30 às 23h' }, { icon: 'cash', label: 'Preço médio', value: 'R$ 90 por pessoa' }],
  },
  {
    id: 'cantina-tres-rios', category: 'restaurantes', name: 'Cantina Três Rios', sample: true, rating: 4.6,
    image: require('../assets/cantina-tres-rios.jpg'),
    summary: 'Massas frescas no centro', tags: ['Italiana', 'Romântico'],
    about: 'Massas feitas na casa e carta de vinhos argentinos.',
    facts: [{ icon: 'clock-outline', label: 'Horário', value: '18h às 23h' }, { icon: 'cash', label: 'Preço médio', value: 'R$ 75 por pessoa' }],
  },
  {
    id: 'sabor-do-levante', category: 'restaurantes', name: 'Sabor do Levante', sample: true, rating: 4.9,
    image: require('../assets/sabor-do-levante.jpg'),
    summary: 'Cozinha árabe para dividir', tags: ['Árabe', 'Vegetariano', 'Família'],
    about: 'Esfihas, homus e grelhados servidos no meio da mesa.',
    facts: [{ icon: 'clock-outline', label: 'Horário', value: '11h às 22h' }, { icon: 'cash', label: 'Preço médio', value: 'R$ 55 por pessoa' }],
  },

  {
    id: 'resort-mata-verde', category: 'hoteis', name: 'Resort Mata Verde', sample: true, rating: 4.7,
    image: require('../assets/resort-mata-verde.jpg'),
    summary: 'Piscinas e recreação perto do parque', tags: ['Resort', 'Família'],
    about: 'Resort com piscinas aquecidas, recreação infantil e trilha própria.',
    facts: [{ icon: 'pool', label: 'Estrutura', value: 'Piscina, spa e recreação' }, { icon: 'coffee-outline', label: 'Café da manhã', value: 'Incluso' }],
  },
  {
    id: 'hotel-avenida-foz', category: 'hoteis', name: 'Hotel Avenida', sample: true, rating: 4.4,
    image: require('../assets/hotel-avenida-foz.jpg'),
    summary: 'Prático, no centro da cidade', tags: ['Centro', 'Econômico'],
    about: 'Quartos simples a poucos passos de restaurantes e do transporte público.',
    facts: [{ icon: 'wifi', label: 'Estrutura', value: 'Wi-Fi e estacionamento' }, { icon: 'coffee-outline', label: 'Café da manhã', value: 'Incluso' }],
  },

  {
    id: 'casa-das-palmeiras', category: 'casas', name: 'Casa das Palmeiras', sample: true, rating: 4.8,
    image: require('../assets/casa-das-palmeiras.jpg'),
    summary: 'Casa com quintal para a família', tags: ['Família', 'Garagem'],
    about: 'Casa inteira com quintal, churrasqueira e garagem, em rua tranquila.',
    facts: [{ icon: 'account-group-outline', label: 'Hóspedes', value: 'Até 6 pessoas' }, { icon: 'bed-outline', label: 'Quartos', value: '3 quartos' }],
  },

  {
    id: 'camping-rota-das-tres', category: 'mochileiros', name: 'Camping Rota das Três', sample: true,
    summary: 'Vagas para barraca e motorhome', tags: ['Água', 'Esgoto', 'Energia', 'Banheiro', 'Camping', 'Estacionamento'],
    about: 'Área gramada com sombra, pontos de água e energia e descarte de esgoto para motorhome.',
    facts: [{ icon: 'cash', label: 'Diária', value: 'R$ 40 por pessoa' }, { icon: 'van-passenger', label: 'Veículos', value: 'Até 9 metros' }],
  },
  {
    id: 'posto-apoio-fronteira', category: 'mochileiros', name: 'Posto Apoio Fronteira', sample: true,
    summary: 'Parada rápida para abastecer', tags: ['Água', 'Gás', 'Banheiro', 'Estacionamento'],
    about: 'Posto com torneira de água potável, troca de botijão e pátio para pernoite.',
    facts: [{ icon: 'clock-outline', label: 'Horário', value: '24 horas' }],
  },

  {
    id: 'carlos-van', category: 'motoristas', name: 'Carlos M.', sample: true, rating: 4.9,
    summary: 'Van de 15 lugares para grupos', tags: ['Grupo grande', 'Aeroporto', 'Diária'],
    about: 'Atende famílias e excursões, com espaço para bagagem e diária combinada antes.',
    facts: [{ icon: 'van-passenger', label: 'Veículo', value: 'Van, 15 lugares' }, { icon: 'translate', label: 'Idiomas', value: 'Português e espanhol' }],
  },
  {
    id: 'renata-suv', category: 'motoristas', name: 'Renata S.', sample: true, rating: 5,
    summary: 'Argentina e Paraguai, ida e volta', tags: ['Argentina', 'Paraguai', 'Cadeirinha'],
    about: 'Leva, espera e traz de volta de Puerto Iguazú e Ciudad del Este.',
    facts: [{ icon: 'car-estate', label: 'Veículo', value: 'SUV, 6 lugares' }, { icon: 'translate', label: 'Idiomas', value: 'Português, espanhol e inglês' }],
  },
  {
    id: 'joao-sedan', category: 'motoristas', name: 'João P.', sample: true, rating: 4.8,
    summary: 'Aeroporto de madrugada e diárias', tags: ['Aeroporto', 'Diária', 'Cadeirinha'],
    about: 'Busca no aeroporto em qualquer horário, com reserva antecipada.',
    facts: [{ icon: 'car', label: 'Veículo', value: 'Sedã, 4 lugares' }, { icon: 'translate', label: 'Idiomas', value: 'Português e inglês' }],
  },

  {
    id: 'guia-marina', category: 'guias', name: 'Marina A.', sample: true, rating: 4.9,
    summary: 'Cataratas dos dois lados', tags: ['Inglês', 'Espanhol', 'Natureza'],
    about: 'Roteiros pelos lados brasileiro e argentino, no ritmo do grupo.',
    facts: [{ icon: 'card-account-details-outline', label: 'Cadastur', value: 'Número aparece aqui' }, { icon: 'translate', label: 'Idiomas', value: 'Português, inglês e espanhol' }],
  },
  {
    id: 'guia-diego', category: 'guias', name: 'Diego R.', sample: true, rating: 4.7,
    summary: 'História e cultura da fronteira', tags: ['Espanhol', 'Cultura'],
    about: 'Passeios a pé e de carro pela história das três fronteiras.',
    facts: [{ icon: 'card-account-details-outline', label: 'Cadastur', value: 'Número aparece aqui' }, { icon: 'translate', label: 'Idiomas', value: 'Português e espanhol' }],
  },

  {
    id: 'taxi-ponto-centro', category: 'taxi', name: 'Ponto Central', sample: true, rating: 4.5,
    summary: 'Táxi no centro, 24 horas', tags: ['24 horas', 'Aeroporto'],
    about: 'Ponto de táxi com carros a qualquer hora.',
    facts: [{ icon: 'taxi', label: 'Veículo', value: 'Sedã, 4 lugares' }, { icon: 'credit-card-outline', label: 'Pagamento', value: 'Pix, cartão e dinheiro' }],
  },
  {
    id: 'emporio-da-mata', category: 'lojas', name: 'Empório da Mata', sample: true, rating: 4.6,
    image: require('../assets/emporio-da-mata.jpg'),
    summary: 'Artesanato e lembranças da região', tags: ['Artesanato', 'Presentes'],
    about: 'Peças de artesãos locais, cafés e doces para levar.',
    facts: [{ icon: 'clock-outline', label: 'Horário', value: '9h às 19h' }],
  },
];

export type Catalog = { categories: Category[]; items: Item[] };
export const demoCatalog: Catalog = { categories, items };

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function searchItems({ categories, items }: Catalog, query: string): Item[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return items.filter((i) => {
    const title = categories.find((c) => c.id === i.category)?.title ?? '';
    const text = plain([i.name, i.summary, i.about, title, ...i.tags].join(' '));
    return words.every((w) => text.includes(w));
  });
}
