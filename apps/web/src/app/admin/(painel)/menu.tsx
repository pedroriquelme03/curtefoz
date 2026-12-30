'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { logout } from '../actions';

function Items() {
  const clicks = usePathname().startsWith('/admin/cliques');
  return (
    <>
      <nav aria-label="Painel">
        <Link href="/admin" aria-current={clicks ? undefined : 'page'}>Cadastros</Link>
        <Link href="/admin/cliques" aria-current={clicks ? 'page' : undefined}>Cliques</Link>
      </nav>
      <form action={logout}><button>Sair</button></form>
    </>
  );
}

/** Menu lateral fixo no computador; no celular, uma gaveta que abre pelo botão. */
export function Menu() {
  const drawer = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => drawer.current?.close(), [pathname]);
  useEffect(() => {
    const wide = matchMedia('(min-width: 56rem)');
    const close = () => drawer.current?.close();
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);

  return (
    <>
      <header className="topbar">
        <button type="button" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          Menu
        </button>
        <strong>Curte Foz</strong>
      </header>
      <aside className="side">
        <strong>Curte Foz</strong>
        <Items />
      </aside>
      <dialog
        className="side drawer" ref={drawer} aria-label="Menu"
        onClick={(event) => {
          // Fecha ao tocar fora ou no link da página atual, que não muda o endereço.
          if (event.target === event.currentTarget || (event.target as Element).closest('a')) drawer.current?.close();
        }}
      >
        <div className="side-head"><strong>Curte Foz</strong><button type="button" onClick={() => drawer.current?.close()}>Fechar</button></div>
        <Items />
      </dialog>
    </>
  );
}
