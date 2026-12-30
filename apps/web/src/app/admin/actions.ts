'use server';

import type { PoolClient } from 'pg';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { requireAdmin, signIn, signOut } from '@/lib/auth';
import { db } from '@/lib/db';
import { parseListing, slugify, type FieldErrors } from '@/lib/listing-form';

export async function login(_: string | null, form: FormData): Promise<string | null> {
  let result;
  try {
    result = await signIn(String(form.get('email') ?? '').trim(), String(form.get('password') ?? ''));
  } catch (error) {
    console.error('falha no login', error);
    return 'O login está indisponível agora. Tente de novo em alguns segundos.';
  }
  if (result === 'invalid') return 'E-mail ou senha incorretos.';
  if (result === 'forbidden') return 'Esta conta não tem acesso ao painel.';
  if (result === 'busy') return 'Muitas tentativas. Espere um minuto e tente de novo.';
  redirect('/admin');
}

export async function logout() {
  await signOut();
  redirect('/admin/login');
}

async function transaction<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await (await db()).connect();
  try {
    await client.query('begin');
    const result = await run(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function readPhoto(form: FormData): Promise<{ photo?: Buffer; error?: string }> {
  const file = form.get('photo');
  if (!(file instanceof File) || file.size === 0) return {};
  if (file.size > 2 * 1024 * 1024) return { error: 'A foto ficou grande demais. Use uma de até 2 MB.' };
  const photo = Buffer.from(await file.arrayBuffer());
  const jpeg = photo[0] === 0xff && photo[1] === 0xd8 && photo[2] === 0xff;
  return jpeg ? { photo } : { error: 'Formato não aceito. Envie uma foto JPG ou PNG.' };
}

export type SaveState = { errors?: FieldErrors; message?: string; saved?: number };

export async function saveListing(id: string | null, _: SaveState, form: FormData): Promise<SaveState> {
  const admin = await requireAdmin();
  const { value, errors } = parseListing(form);
  const { photo, error: photoError } = await readPhoto(form);
  if (photoError) errors.photo = photoError;
  const removePhoto = form.get('removePhoto') === 'on' && !photo;
  if (Object.keys(errors).length) return { errors, message: 'Confira os campos marcados.' };

  let savedId: string;
  try {
    savedId = await transaction(async (client) => {
      const fields = [
        value.category, value.name, value.summary, value.about, value.tags, JSON.stringify(value.facts),
        value.website, value.whatsapp, value.position, value.sample, value.published, admin, value.location,
      ];
      let target = id;
      if (target) {
        const { rowCount } = await client.query(
          `update public.listings set category_id = $1, name = $2, summary = $3, about = $4, tags = $5, facts = $6,
             website_url = $7, whatsapp = $8, position = $9, is_sample = $10, is_published = $11, updated_by = $12,
             location = $13, updated_at = now() where id = $14`,
          [...fields, target],
        );
        if (!rowCount) throw new Error('cadastro não existe');
      } else {
        const base = slugify(value.name) || 'cadastro';
        // O endereço vem do nome; se já existir, ganha um número.
        for (let n = 1; !target; n++) {
          const candidate = n === 1 ? base : `${base}-${n}`;
          const { rowCount } = await client.query(
            `insert into public.listings (category_id, name, summary, about, tags, facts, website_url, whatsapp,
               position, is_sample, is_published, updated_by, location, id)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) on conflict (id) do nothing`,
            [...fields, candidate],
          );
          if (rowCount) target = candidate;
        }
      }
      if (photo || removePhoto) {
        await client.query('delete from public.listing_photos where listing_id = $1', [target]);
        const { rows } = photo
          ? await client.query('insert into public.listing_photos (listing_id, data) values ($1, $2) returning id', [target, photo])
          : { rows: [] };
        await client.query('update public.listings set image_url = $1 where id = $2', [rows[0] ? `/img/${rows[0].id}` : null, target]);
      }
      return target;
    });
  } catch (error) {
    console.error('falha ao salvar cadastro', id, error);
    if ((error as { code?: string }).code === '23503') return { errors: { category: 'Esta categoria não existe.' }, message: 'Confira os campos marcados.' };
    return { message: 'Não foi possível salvar. Nada foi alterado; tente de novo.' };
  }

  if (!id) redirect(`/admin/cadastros/${savedId}?novo=1`);
  revalidatePath('/admin', 'layout');
  return { saved: Date.now() };
}

export async function deleteListing(id: string, _: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  if (form.get('confirm') !== 'on') return 'Marque a confirmação para excluir.';
  try {
    await transaction(async (client) => {
      await client.query('delete from public.link_clicks where listing_id = $1', [id]);
      await client.query('delete from public.listings where id = $1', [id]);
    });
  } catch (error) {
    console.error('falha ao excluir cadastro', id, error);
    return 'Não foi possível excluir. Tente de novo.';
  }
  redirect('/admin?excluido=1');
}
