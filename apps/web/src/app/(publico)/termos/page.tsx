import type { Metadata } from 'next';

import { legal } from '@/lib/legal';
import { Contact, Owner } from '../contact';

export const metadata: Metadata = { title: 'Termos de uso · Curte Foz' };

export default function Terms() {
  return (
    <>
      <h1>Termos de uso</h1>
      <p>Atualizados em {legal.updated}. Ao usar o Curte Foz, você concorda com estes termos. Responsável: <Owner />.</p>
      <h2>O que é o Curte Foz</h2>
      <p>Um guia que mostra atrativos, hospedagens, restaurantes, lojas, guias e motoristas de Foz do Iguaçu e leva você ao contato de cada um. É gratuito para o turista.</p>
      <h2>O que não fazemos</h2>
      <p>Não vendemos nem intermediamos reservas, passeios ou corridas, e não recebemos pagamentos no app. O contrato é entre você e o parceiro, que responde pelo serviço que presta. Alguns parceiros podem nos pagar para aparecer ou por indicações.</p>
      <h2>Informações e roteiros</h2>
      <p>Preços, horários e disponibilidade mudam. Confirme com o lugar antes de ir. O roteiro é uma sugestão automática e não considera trânsito, clima ou lotação.</p>
      <h2>Sua conta</h2>
      <p>A conta é opcional e pessoal. Menores de 18 anos precisam da autorização dos responsáveis. Você pode <a href="/excluir-conta">excluir a conta</a> quando quiser.</p>
      <h2>Uso correto</h2>
      <p>Não use o app para atividades ilegais, para copiar o catálogo em massa ou para atrapalhar o funcionamento. Podemos encerrar contas que façam isso.</p>
      <h2>Lei e contato</h2>
      <p>Valem as leis brasileiras, incluindo seus direitos como consumidor. Dúvidas e reclamações: <Contact />.</p>
    </>
  );
}
