import type { ReactNode } from 'react';

import styles from './publico.module.css';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}><a href="/">Curte Foz</a></header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>
        <a href="/ajuda">Ajuda</a>
        <a href="/privacidade">Privacidade</a>
        <a href="/termos">Termos de uso</a>
        <a href="/excluir-conta">Excluir conta</a>
      </footer>
    </div>
  );
}
