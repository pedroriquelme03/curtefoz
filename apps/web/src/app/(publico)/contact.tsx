import { legal } from '@/lib/legal';

export const Contact = () =>
  legal.email ? <a href={`mailto:${legal.email}`}>{legal.email}</a> : <mark>[e-mail de contato a preencher]</mark>;

export const Owner = () =>
  legal.owner ? <>{legal.owner}{legal.cnpj && ` (CNPJ ${legal.cnpj})`}</> : <mark>[responsável a preencher]</mark>;
