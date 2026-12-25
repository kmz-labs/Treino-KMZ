import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const T = createRequire(import.meta.url)('../www/js/data.js');

test('quatro objetivos, cada um com A B C D editáveis', () => {
  assert.deepEqual(Object.keys(T.GOALS).sort(),
    ['condicionamento', 'emagrecer', 'hipertrofia', 'massa']);
  for (const key of Object.keys(T.GOALS)) {
    const w = T.cloneWorkouts(key);
    assert.equal(w.length, 4);
    assert.deepEqual(w.map(x => x.nome), ['Treino A', 'Treino B', 'Treino C', 'Treino D']);
    for (const day of w) {
      assert.ok(day.exercises.length >= 5);
      for (const e of day.exercises) {
        assert.ok(e.nome && e.series >= 1 && e.reps && e.descanso >= 0);
      }
    }
    w[0].exercises[0].nome = 'Editado';
    assert.notEqual(T.cloneWorkouts(key)[0].exercises[0].nome, 'Editado');
  }
});

test('cor livre mantém contraste legível', () => {
  for (const hex of ['#16a34a', '#ffff00', '#0000ff', '#ff00ff', '#ffffff', '#000000', '#f59e0b']) {
    const th = T.themeFor(hex);
    assert.equal(th.accent, hex);
    assert.ok(T.contrastRatio(th.accent, th.onAccent) >= 4.5, hex + ' onAccent');
    assert.ok(T.contrastRatio(th.accentText, '#ffffff') >= 4.5, hex + ' accentText');
  }
  assert.equal(T.themeFor('lixo').accent, '#16a34a');
});

test('volume e IMC', () => {
  const s = { exercises: [{ sets: [
    { reps: 10, carga: 20, done: true }, { reps: 8, carga: 20, done: true },
    { reps: 10, carga: 20, done: false }] }] };
  assert.equal(T.sessionVolume(s), 360);
  assert.equal(T.sessionVolume(null), 0);
  assert.equal(T.imc(66, 1.64), 24.5);
  assert.equal(T.imc('', 1.64), null);
});

test('temas prontos, modo claro/escuro/sistema e contraste no escuro', () => {
  assert.ok(T.PRESETS.length >= 6);
  assert.equal(T.PRESETS[0].cor, '#16a34a');
  for (const pr of T.PRESETS) assert.ok(T.hexToRgb(pr.cor), pr.nome);
  assert.equal(T.resolveMode('claro', true), 'claro');
  assert.equal(T.resolveMode('escuro', false), 'escuro');
  assert.equal(T.resolveMode('sistema', true), 'escuro');
  assert.equal(T.resolveMode('sistema', false), 'claro');
  assert.equal(T.resolveMode('lixo', true), 'escuro');
  for (const hex of ['#16a34a', '#0000ff', '#000000', '#7c3aed', '#111111']) {
    const th = T.themeFor(hex, 'escuro');
    assert.ok(T.contrastRatio(th.accentText, '#161a17') >= 4.5, hex + ' texto no escuro');
    assert.ok(T.contrastRatio(th.accent, th.onAccent) >= 4.5, hex + ' onAccent');
  }
});

test('data local não vira o dia à noite (fuso Brasil)', () => {
  // 25/12 22:30 local continua 25/12, mesmo já sendo 26/12 em UTC.
  assert.equal(T.localDateKey(new Date(2026, 11, 25, 22, 30)), '2026-12-25');
  assert.equal(T.localDateKey(new Date(2027, 0, 5, 0, 5)), '2027-01-05');
});

test('estado antigo/corrompido é normalizado sem travar', () => {
  const d = T.normalizeState(null);
  assert.equal(d.mode, 'sistema'); assert.equal(d.color, '#16a34a');
  assert.deepEqual(d.workouts, []); assert.equal(d.profile.aguaMeta, 2800);
  const old = T.normalizeState({ color: '#2563eb', workouts: [{ nome: 'A', exercises: [] }, null, { nome: 'sem ex' }],
    history: 'x', water: [], profile: { peso: 66, aguaMeta: 0 } });
  assert.equal(old.color, '#2563eb'); assert.equal(old.mode, 'sistema');
  assert.equal(old.workouts.length, 1); assert.deepEqual(old.history, []);
  assert.deepEqual(old.water, {}); assert.equal(old.profile.peso, 66);
  assert.equal(old.profile.aguaMeta, 2800);
  assert.equal(T.normalizeState({ mode: 'escuro', color: 'lixo' }).mode, 'escuro');
  assert.equal(T.normalizeState({ mode: 'escuro', color: 'lixo' }).color, '#16a34a');
});
