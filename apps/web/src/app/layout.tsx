import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Curte Foz',
  description: 'Atrativos, restaurantes, hotéis, guias e motoristas em Foz do Iguaçu.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', color: '#12291F' }}>{children}</body>
    </html>
  );
}
