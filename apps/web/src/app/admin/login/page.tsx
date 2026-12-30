import { redirect } from 'next/navigation';

import { currentAdmin } from '@/lib/auth';
import { LoginForm } from './form';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  // Se o login ou o banco estiver fora, ainda mostramos o formulário.
  if (await currentAdmin().catch(() => null)) redirect('/admin');
  return <main className="login"><LoginForm /></main>;
}
