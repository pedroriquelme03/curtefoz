// Regra 60-30-10: branco é a base, verde predomina, amarelo-sol só em destaque
// (busca, botão de oferta, nota e favorito).
export const colors = {
  base: '#FFFFFF',
  surface: '#F3F8F5',
  line: '#DCE8E1',

  green: '#0E7A4B',
  greenDark: '#07472D',
  greenSoft: '#E3F2EA',

  accent: '#FFC629',

  danger: '#B3261E',

  ink: '#12291F',
  muted: '#566B61',
} as const;

export const fonts = {
  title: 'Poppins_700Bold',
  heading: 'Poppins_600SemiBold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  strong: 'Inter_600SemiBold',
} as const;

export const radius = { sm: 12, md: 18, lg: 28, pill: 999 } as const;
export const gutter = 20;
