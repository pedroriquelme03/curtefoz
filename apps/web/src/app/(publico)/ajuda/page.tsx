import type { Metadata } from 'next';

import { Contact } from '../contact';

export const metadata: Metadata = { title: 'Ajuda · Curte Foz' };

export default function Help() {
  return (
    <>
      <h1>Ajuda</h1>
      <p>Fale com o Curte Foz: <Contact />.</p>
      <h2>Preciso de conta?</h2>
      <p>Não. Todo o app funciona sem conta. Entrar serve para guardar seus favoritos e ver a mesma lista em outro aparelho.</p>
      <h2>O Curte Foz vende os passeios?</h2>
      <p>Não. Mostramos os lugares e levamos você ao site ou WhatsApp de cada um. Reserva, pagamento, troca e cancelamento são feitos direto com eles.</p>
      <h2>Vi uma informação errada ou um problema com um anunciante</h2>
      <p>Mande o nome do lugar e o que aconteceu para <Contact />. Conferimos e, se for o caso, tiramos o cadastro do ar.</p>
      <h2>Quero anunciar meu negócio</h2>
      <p>Escreva para <Contact /> com o nome, o tipo de negócio e o site ou WhatsApp.</p>
      <h2>Como excluo minha conta?</h2>
      <p>No app, em Perfil, ou <a href="/excluir-conta">por esta página</a>.</p>
    </>
  );
}
