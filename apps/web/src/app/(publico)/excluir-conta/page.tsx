import type { Metadata } from 'next';

import { Contact } from '../contact';
import styles from '../publico.module.css';

export const metadata: Metadata = { title: 'Excluir conta · Curte Foz' };

export default function DeleteAccount() {
  return (
    <>
      <h1>Excluir sua conta do Curte Foz</h1>
      <p>Você mesmo exclui a conta, na hora, pelo app ou por aqui. Não precisa ter o app instalado.</p>
      <h2>Por aqui</h2>
      <ol>
        <li>Toque no botão abaixo e entre com o mesmo Google ou Apple que você usa no app.</li>
        <li>Confirme em “Excluir minha conta”.</li>
      </ol>
      <a className={styles.button} href="/conta/excluir">Entrar e excluir a conta</a>
      <h2>Pelo app</h2>
      <p>Abra <b>Perfil</b> e toque em <b>Excluir minha conta</b>.</p>
      <h2>O que é apagado</h2>
      <ul>
        <li>Seu nome, e-mail e foto recebidos do Google ou da Apple.</li>
        <li>Seus favoritos salvos na conta.</li>
        <li>Seus acessos em todos os aparelhos.</li>
      </ul>
      <p>A exclusão é imediata e não pode ser desfeita. Cópias de segurança do banco de dados são apagadas automaticamente quando vencem. A contagem de cliques nos links dos parceiros continua, porque não tem nenhum dado seu.</p>
      <h2>Não consegue entrar?</h2>
      <p>Escreva para <Contact /> a partir do e-mail da conta. Respondemos em até 15 dias.</p>
    </>
  );
}
