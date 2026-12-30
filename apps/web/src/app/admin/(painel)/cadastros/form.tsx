'use client';

import { startTransition, useActionState, useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';

import { AIRBNB_CATEGORY, factIcons, services, SERVICES_CATEGORY, type Fact, type FieldErrors } from '@/lib/listing-form';
import { deleteListing, saveListing, type SaveState } from '../../actions';

export type ListingValues = {
  name: string; category_id: string; summary: string; about: string; tags: string[]; facts: Fact[];
  website_url: string | null; whatsapp: string | null; location: string | null; image_url: string | null; position: number; is_sample: boolean; is_published: boolean;
};

/** Reduz a foto no navegador: envio rápido, banco leve e sem os dados de localização da câmera. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('conversão falhou'))), 'image/jpeg', 0.8));
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <span className="hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="error" id={`${id}-error`}>{error}</span>}
    </div>
  );
}

const describe = (id: keyof FieldErrors, errors: FieldErrors) =>
  ({ id, name: id, 'aria-invalid': !!errors[id], 'aria-describedby': errors[id] ? `${id}-error` : undefined });

export function ListingForm({ id, listing, categories }: { id: string | null; listing?: ListingValues; categories: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveListing.bind(null, id), {});
  const errors = state.errors ?? {};
  const form = useRef<HTMLFormElement>(null);
  const nextKey = useRef(listing?.facts.length ?? 0);
  const [facts, setFacts] = useState(() => (listing?.facts ?? []).map((fact, key) => ({ ...fact, key })));
  const [photo, setPhoto] = useState<{ blob: Blob; url: string }>();
  const [photoError, setPhotoError] = useState<string>();
  const [shrinking, setShrinking] = useState(false);
  const [category, setCategory] = useState(listing?.category_id ?? '');
  const airbnb = category === AIRBNB_CATEGORY;
  const support = category === SERVICES_CATEGORY;
  const listed = listing?.tags ?? [];
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    if (state.errors) form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
    if (state.saved) { setPhoto(undefined); setRemoved(false); }
  }, [state]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  // Envio manual: o React limparia os campos depois da ação, e um erro apagaria o que foi digitado.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (photo) data.set('photo', photo.blob, 'foto.jpg');
    if (removed) data.set('removePhoto', 'on');
    startTransition(() => action(data));
  };

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setPhotoError(undefined);
    setShrinking(true);
    try {
      const blob = await shrink(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      setRemoved(false);
    } catch {
      setPhotoError('Não consegui abrir esta foto. Envie em JPG ou PNG.');
    } finally {
      setShrinking(false);
      input.value = '';
    }
  };

  const preview = photo?.url ?? (removed ? undefined : listing?.image_url ?? undefined);

  return (
    <form className="form" ref={form} onSubmit={submit} noValidate>
      <fieldset>
        <legend>O que aparece no app</legend>
        <Field id="name" label="Nome" error={errors.name}>
          <input {...describe('name', errors)} defaultValue={listing?.name} maxLength={80} />
        </Field>
        <div className="two">
          <Field id="category" label="Categoria" error={errors.category}>
            <select {...describe('category', errors)} value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="" disabled>Escolha</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </Field>
          <Field id="position" label="Ordem na lista" hint="Números menores aparecem primeiro." error={errors.position}>
            <input {...describe('position', errors)} inputMode="numeric" defaultValue={listing?.position ?? 100} />
          </Field>
        </div>
        <Field id="summary" label="Frase curta" hint="Aparece no card, até 80 caracteres." error={errors.summary}>
          <input {...describe('summary', errors)} defaultValue={listing?.summary} maxLength={80} />
        </Field>
        <Field id="about" label="Descrição" error={errors.about}>
          <textarea {...describe('about', errors)} defaultValue={listing?.about} maxLength={2000} />
        </Field>
        {support && (
          <div className="field" role="group" aria-labelledby="services">
            <b id="services">O que o lugar oferece</b>
            <div className="services">
              {services.map((s) => (
                <label className="check" key={s}><input type="checkbox" name="service" value={s} defaultChecked={listed.includes(s)} />{s}</label>
              ))}
            </div>
          </div>
        )}
        <Field id="tags" label={support ? 'Outras etiquetas' : 'Etiquetas'} hint="Separe por vírgula. Viram os filtros da categoria: Aeroporto, Paraguai, Cadeirinha." error={errors.tags}>
          <input key={String(support)} {...describe('tags', errors)} defaultValue={listed.filter((t) => !support || !services.includes(t)).join(', ')} />
        </Field>
      </fieldset>

      <fieldset>
        <legend>Foto</legend>
        <div className="photo">
          {preview && <img src={preview} alt="Foto atual do cadastro" />}
          <div className="field">
            <label htmlFor="photo-file">{preview ? 'Trocar foto' : 'Escolher foto'}</label>
            <input id="photo-file" type="file" accept="image/*" onChange={choose} disabled={shrinking} aria-describedby="photo-hint" />
            <span className="hint" id="photo-hint">Use só fotos que o parceiro autorizou.</span>
            {preview && <div><button type="button" className="btn quiet" onClick={() => { setPhoto(undefined); setRemoved(!!listing?.image_url); }}>Remover foto</button></div>}
          </div>
        </div>
        {(photoError || errors.photo) && <p className="error" role="alert">{photoError ?? errors.photo}</p>}
      </fieldset>

      <fieldset>
        <legend>Contato</legend>
        <p className="hint">{airbnb ? 'O botão do app abre o anúncio no Airbnb.' : 'Com os dois preenchidos, o botão do app abre o site.'}</p>
        <div className="two">
          <Field id="website" label={airbnb ? 'Link do Airbnb' : 'Site'} error={errors.website}>
            <input {...describe('website', errors)} inputMode="url" placeholder={airbnb ? 'https://www.airbnb.com.br/rooms/…' : 'https://'} defaultValue={listing?.website_url ?? ''} />
          </Field>
          <Field id="whatsapp" label="WhatsApp" hint="Com DDD. De outro país, comece com +." error={errors.whatsapp}>
            <input {...describe('whatsapp', errors)} type="tel" placeholder="(45) 99999-0000" defaultValue={listing?.whatsapp ? `+${listing.whatsapp}` : ''} />
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend>Localização</legend>
        <Field id="location" label="Endereço ou coordenadas" hint="Aparece no app com o botão “Como chegar”. Coordenadas do Google Maps também servem: -25.5478, -54.5882." error={errors.location}>
          <input {...describe('location', errors)} defaultValue={listing?.location ?? ''} maxLength={200} />
        </Field>
      </fieldset>

      <fieldset>
        <legend>Informações</legend>
        {facts.map((fact, index) => (
          <div className="fact" key={fact.key}>
            <select name="factIcon" defaultValue={fact.icon} aria-label={`Ícone da informação ${index + 1}`}>
              {!factIcons.some(([icon]) => icon === fact.icon) && <option value={fact.icon}>{fact.icon}</option>}
              {factIcons.map(([icon, label]) => <option key={icon} value={icon}>{label}</option>)}
            </select>
            <input name="factLabel" defaultValue={fact.label} placeholder="Título: Horário" aria-label={`Título da informação ${index + 1}`} maxLength={40} />
            <input name="factValue" defaultValue={fact.value} placeholder="Texto: 9h às 18h" aria-label={`Texto da informação ${index + 1}`} maxLength={120} />
            <button type="button" className="btn quiet" aria-label={`Remover informação ${index + 1}`} onClick={() => setFacts(facts.filter((f) => f.key !== fact.key))}>Remover</button>
          </div>
        ))}
        {errors.facts && <p className="error" role="alert">{errors.facts}</p>}
        {facts.length < 8 && (
          <div><button type="button" className="btn quiet" onClick={() => setFacts([...facts, { key: nextKey.current++, icon: 'information-outline', label: '', value: '' }])}>Adicionar informação</button></div>
        )}
      </fieldset>

      <fieldset>
        <legend>Publicação</legend>
        <label className="check">
          <input type="checkbox" name="published" defaultChecked={listing?.is_published} />
          <span><b>Mostrar no app</b><span className="hint">Desmarcado, fica salvo só aqui no painel.</span></span>
        </label>
        <label className="check">
          <input type="checkbox" name="sample" defaultChecked={listing?.is_sample} />
          <span><b>Cadastro de exemplo</b><span className="hint">O app avisa que é fictício. Desmarque para parceiros reais.</span></span>
        </label>
      </fieldset>

      <div className="save">
        <button className="btn" disabled={pending || shrinking}>{pending ? 'Salvando…' : 'Salvar'}</button>
        {state.message && <p className="error" role="alert">{state.message}</p>}
        {state.saved && !pending && <p role="status">Salvo. O app mostra a mudança em cerca de um minuto.</p>}
      </div>
    </form>
  );
}

export function DeleteForm({ id, name }: { id: string; name: string }) {
  const [error, action, pending] = useActionState(deleteListing.bind(null, id), null);
  return (
    <details>
      <summary>Excluir cadastro</summary>
      <form action={action} className="form">
        <label className="check">
          <input type="checkbox" name="confirm" />
          <span>Excluir <b style={{ display: 'inline' }}>{name}</b> e o histórico de cliques. Não dá para desfazer. Para só tirar do app, desmarque “Mostrar no app”.</span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div><button className="btn danger" disabled={pending}>Excluir de vez</button></div>
      </form>
    </details>
  );
}
