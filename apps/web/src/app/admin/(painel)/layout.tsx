import type { ReactNode } from 'react';

import { requireAdmin } from '@/lib/auth';
import { Menu } from './menu';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="shell">
      <Menu />
      <div className="content">{children}</div>
    </div>
  );
}
