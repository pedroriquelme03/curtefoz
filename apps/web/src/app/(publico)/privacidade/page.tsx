import type { Metadata } from 'next';

import { legal } from '@/lib/legal';
import { Contact, Owner } from '../contact';

export const metadata: Metadata = { title: 'Política de Privacidade · Curte Foz' };

export default function Privacy() {
  return (
    <>
      <h1>Política de Privacidade</h1>
      <p>Atualizada em {legal.updated}. Vale para o aplicativo Curte Foz (iPhone, Android e web).</p>
      <p>Responsável pelos dados: <Owner />. Contato para qualquer assunto de privacidade: <Contact />.</p>

      <h2>Resumo</h2>
      <ul>
        <li>Você usa o app sem conta e sem informar nenhum dado pessoal.</li>
        <li>Não vendemos dados, não mostramos anúncios de terceiros e não rastreamos você em outros apps ou sites.</li>
        <li>Não pedimos acesso à sua localização, contatos, câmera ou fotos.</li>
        <li>Você exclui a conta quando quiser, na hora.</li>
      </ul>

      <h2>Quais dados usamos e para quê</h2>
      <ul>
        <li><b>Conta (opcional).</b> Se você entrar com Google ou Apple, recebemos nome, e-mail, foto de perfil (quando existir) e um identificador. Na Apple, você pode esconder o e-mail. Usamos só para reconhecer você e guardar seus favoritos. Base legal: execução do serviço que você pediu.</li>
        <li><b>Acessos da conta.</b> Data, endereço IP e tipo de aparelho de cada login, para manter a conta segura. Base legal: legítimo interesse em segurança.</li>
        <li><b>Favoritos.</b> Ficam no seu aparelho. Se você entrar, ficam também na sua conta.</li>
        <li><b>Roteiro.</b> As respostas da conversa (datas, idades, hospedagem, orçamento) ficam só no seu aparelho. Não são enviadas a nós nem a serviços de inteligência artificial. Você apaga tudo em “Começar de novo”.</li>
        <li><b>Cliques nos links.</b> Contamos quantas vezes o contato de cada lugar foi aberto e se foi por iPhone, Android ou web. Essa contagem não guarda IP nem quem clicou.</li>
        <li><b>Registros técnicos.</b> Nosso provedor de hospedagem registra os acessos, incluindo IP, para segurança e para resolver falhas.</li>
      </ul>

      <h2>Com quem compartilhamos</h2>
      <ul>
        <li><b>Amazon Web Services</b>, que hospeda o app e o banco de dados.</li>
        <li><b>Google</b> e <b>Apple</b>, apenas se você escolher entrar com eles.</li>
      </ul>
      <p>Esses serviços podem guardar dados fora do Brasil, com as proteções exigidas pela LGPD. Quando você abre o site, o mapa ou o WhatsApp de um lugar, passa a valer a política de privacidade desse serviço. Não enviamos seus dados a ele.</p>

      <h2>Por quanto tempo</h2>
      <p>Os dados da conta ficam enquanto ela existir. Ao excluir, são apagados na hora do sistema, e das cópias de segurança quando elas vencem. Guardamos algo além disso só se uma lei obrigar.</p>

      <h2>Seus direitos</h2>
      <p>Pela LGPD, você pode confirmar, acessar, corrigir, levar ou apagar seus dados e retirar seu consentimento. A exclusão está em Perfil, no app, ou <a href="/excluir-conta">nesta página</a>. Para o resto, escreva para <Contact />. Você também pode reclamar à ANPD.</p>

      <h2>Segurança</h2>
      <p>A comunicação é criptografada. Não temos a sua senha: quem cuida dela é o Google ou a Apple.</p>

      <h2>Crianças e adolescentes</h2>
      <p>O app é um guia turístico para o público geral e não é dirigido a crianças. Menores de 18 anos devem criar conta só com autorização dos responsáveis. Se soubermos de uma conta de criança sem essa autorização, nós a apagamos.</p>

      <h2>Mudanças</h2>
      <p>Se esta política mudar, atualizamos a data acima. Mudanças importantes são avisadas no app antes de valer.</p>
    </>
  );
}
