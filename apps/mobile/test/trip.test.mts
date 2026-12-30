import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, choose, daysBetween, nextStep, parse, preview, reply, reviewOptions, send, start, SURPRISE, todayIso, type Answers } from '../src/trip.ts';

const places = [{ id: 'cataratas-do-iguacu', label: 'Cataratas do Iguaçu' }, { id: 'itaipu', label: 'Usina de Itaipu' }, { id: 'parque-das-aves', label: 'Parque das Aves' }];
const read = (step: keyof Answers, text: string, answers: Answers = {}) => {
  const r = parse(step, text, answers, places);
  return 'error' in r ? 'erro' : r.patch[step];
};
const br = (d: string) => d.split('-').reverse().join('/');
const t = todayIso();

test('entende quantas pessoas', () => {
  assert.equal(read('people', 'somos 4'), 4);
  assert.equal(read('people', '2 adultos e 1 criança'), 3);
  assert.equal(read('people', 'três'), 3);
  for (const bad of ['0', '31', 'muita gente']) assert.equal(read('people', bad), 'erro', bad);
});

test('exige uma idade por pessoa e aceita bebês', () => {
  assert.deepEqual(read('ages', '34, 32 e 8 meses', { people: 3 }), [34, 32, 0]);
  assert.equal(read('ages', '34, 32', { people: 3 }), 'erro');
  assert.equal(read('ages', '340', { people: 1 }), 'erro');
});

test('datas: formatos, passado, inexistentes e limite', () => {
  assert.equal(read('arrival', 'amanhã'), addDays(t, 1));
  assert.equal(read('arrival', br(addDays(t, 40))), addDays(t, 40));
  assert.equal(read('arrival', 'dia 15/03')?.toString().slice(5), '03-15');
  assert.equal(read('arrival', '15 de março')?.toString().slice(5), '03-15');
  assert.ok(String(read('arrival', '15/03')) >= t);
  for (const bad of ['31/02', '10/13', 'logo', br(addDays(t, -1))]) assert.equal(read('arrival', bad), 'erro', bad);
  assert.equal(read('departure', '02/01', { arrival: '2027-12-30' }), '2028-01-02', 'vira o ano');
  assert.equal(read('departure', '29/12/2027', { arrival: '2027-12-30' }), 'erro');
  assert.equal(read('departure', '30/03/2028', { arrival: '2027-12-30' }), 'erro');
});

test('demais respostas escritas', () => {
  assert.deepEqual(read('transport', 'uber e motorista particular/privado'), ['uber', 'motorista']);
  assert.deepEqual(read('attractions', 'cataratas e aves'), ['cataratas-do-iguacu', 'parque-das-aves']);
  assert.deepEqual(read('attractions', 'tanto faz'), [SURPRISE]);
  assert.equal(read('budget', 'médio'), 'medio');
  assert.deepEqual(read('languages', 'francês'), ['francês']);
  assert.deepEqual(parse('stay', 'Hotel Avenida', {}, places), { patch: { stay: 'hotel', place: 'Hotel Avenida' } });
});

test('conversa inteira por texto, correção e prévia', () => {
  let chat = start();
  const say = (text: string) => { chat = reply(send(chat, text, places)); };
  for (const text of ['2', '30 e 28', br(addDays(t, 10)), br(addDays(t, 13)), 'em um hotel', 'Hotel Teste', 'táxi', 'itaipu, cataratas', 'alto', 'português']) say(text);
  assert.equal(chat.stage, 'review');
  say('corrigir'); say('datas');
  assert.equal(nextStep(chat.answers), 'arrival');
  assert.equal(chat.answers.departure, undefined);
  say(br(addDays(t, 20))); say(br(addDays(t, 22)));
  assert.equal(chat.stage, 'review');
  chat = reply(choose(chat, reviewOptions[0]));
  assert.equal(chat.messages.at(-1)?.card, 'preview');
  assert.equal(new Set(chat.messages.map((m) => m.id)).size, chat.messages.length);
});

test('prévia inclui todos os atrativos, em qualquer duração', () => {
  for (let n = 0; n < 30; n++) {
    const a: Answers = { arrival: '2027-01-30', departure: addDays('2027-01-30', n), attractions: places.map((p) => p.id) };
    const days = preview(a, places);
    assert.equal(days.length, daysBetween(a.arrival!, a.departure!) + 1);
    const items = days.flatMap((d) => d.items);
    for (const p of places) assert.equal(items.filter((i) => i === p.label).length, 1, `${n} ${p.label}`);
    assert.equal(items[0], 'Chegada');
    assert.equal(items.at(-1), 'Volta');
  }
});
