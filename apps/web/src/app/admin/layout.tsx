import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './admin.css';

export const metadata: Metadata = { title: 'Painel | Curte Foz', robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="admin">{children}</div>;
}
