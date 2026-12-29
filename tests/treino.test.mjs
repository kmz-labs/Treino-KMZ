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
  for (const hex of ['#15803d', '#ffff00', '#0000ff', '#ff00ff', '#ffffff', '#000000', '#f59e0b']) {
    const th = T.themeFor(hex);
    assert.equal(th.accent, hex);
    assert.ok(T.contrastRatio(th.accent, th.onAccent) >= 4.5, hex + ' onAccent');
    assert.ok(T.contrastRatio(th.accentText, '#ffffff') >= 4.5, hex + ' accentText');
  }
  assert.equal(T.themeFor('lixo').accent, '#15803d');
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
  assert.equal(T.PRESETS[0].cor, '#15803d');
  for (const pr of T.PRESETS) assert.ok(T.hexToRgb(pr.cor), pr.nome);
  assert.equal(T.resolveMode('claro', true), 'claro');
  assert.equal(T.resolveMode('escuro', false), 'escuro');
  assert.equal(T.resolveMode('sistema', true), 'escuro');
  assert.equal(T.resolveMode('sistema', false), 'claro');
  assert.equal(T.resolveMode('lixo', true), 'escuro');
  for (const hex of ['#15803d', '#0000ff', '#000000', '#7c3aed', '#111111']) {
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
  assert.equal(d.mode, 'sistema'); assert.equal(d.color, '#15803d');
  assert.deepEqual(d.workouts, []); assert.equal(d.profile.aguaMeta, 2800);
  const old = T.normalizeState({ color: '#2563eb', workouts: [{ nome: 'A', exercises: [] }, null, { nome: 'sem ex' }],
    history: 'x', water: [], profile: { peso: 66, aguaMeta: 0 } });
  assert.equal(old.color, '#2563eb'); assert.equal(old.mode, 'sistema');
  assert.equal(old.workouts.length, 1); assert.deepEqual(old.history, []);
  assert.deepEqual(old.water, {}); assert.equal(old.profile.peso, 66);
  assert.equal(old.profile.aguaMeta, 2800);
  assert.equal(T.normalizeState({ mode: 'escuro', color: 'lixo' }).mode, 'escuro');
  assert.equal(T.normalizeState({ mode: 'escuro', color: 'lixo' }).color, '#15803d');
});

test('contraste >= 4.5 para qualquer cor livre, claro e escuro', () => {
  // grade completa 17^3 + pseudo-aleatórias determinísticas
  const cores = [];
  for (let r = 0; r < 256; r += 17) for (let g = 0; g < 256; g += 17)
    for (let b = 0; b < 256; b += 17)
      cores.push('#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''));
  let seed = 42;
  for (let i = 0; i < 2000; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    cores.push('#' + (seed % 0x1000000).toString(16).padStart(6, '0'));
  }
  for (const hex of cores) for (const mode of ['claro', 'escuro']) {
    const th = T.themeFor(hex, mode);
    assert.ok(T.contrastRatio(th.accent, th.onAccent) >= 4.5, hex + ' ' + mode + ' onAccent');
    const piorSuperficie = th.surface;
    assert.ok(T.contrastRatio(th.accentText, piorSuperficie) >= 4.5, hex + ' ' + mode + ' accentText');
  }
});

test('estado profundamente corrompido não derruba render nem cálculos', () => {
  const s = T.normalizeState({
    profile: { altura: 164, peso: -5, idade: 999, aguaMeta: 1e9 },
    workouts: [{ nome: 5, exercises: [null, 'x', { nome: 'Ok', series: 999999, descanso: -9, carga: -3, reps: {} }] }],
    history: [{ nome: 'A', volume: 'lixo', exercises: [null, { nome: 'E', sets: [null, { reps: Infinity, carga: 10, done: true }, { reps: -5, carga: 10, done: true }] }] }, null],
    water: { '2026-12-25': 'abc', '2026-12-24': -500, lixo: 100 },
    weights: { '2026-12-25': { x: 1 }, '2026-12-24': 66 }
  });
  assert.equal(s.profile.altura, 1.64);
  assert.equal(s.profile.peso, ''); assert.equal(s.profile.idade, '');
  assert.equal(s.profile.aguaMeta, 10000);
  assert.equal(s.workouts[0].exercises.length, 1);
  assert.equal(s.workouts[0].exercises[0].series, 50);
  assert.equal(s.workouts[0].exercises[0].descanso, 0);
  assert.equal(s.history.length, 1);
  assert.equal(s.history[0].volume, null);
  assert.equal(T.sessionVolume(s.history[0]), 0);
  assert.deepEqual(s.water, { '2026-12-24': 0 });
  assert.deepEqual(s.weights, { '2026-12-24': 66 });
  assert.equal(T.sessionVolume({ exercises: [null, { sets: null }] }), 0);
  assert.equal(T.imc(-66, 1.64), null);
  assert.equal(T.imc(66, 164), 24.5);
  assert.deepEqual(T.cloneWorkouts('constructor'), []);
  assert.deepEqual(T.cloneWorkouts('__proto__'), []);
  assert.equal(T.normalizeState({ color: '#AbC' }).color, '#aabbcc');
});

test('sessão em andamento é restaurável e corrompida é ignorada', () => {
  const s = T.normalizeSession({ nome: 'Treino A', workoutId: 'w-massa-A', startedAt: 123,
    currentEx: 99, exercises: [{ nome: 'Supino', repsAlvo: '8-10', descansoReal: 75,
      observacao: 'foi bem', sets: [{ reps: 8, carga: 40, done: true }] }] });
  assert.equal(s.currentEx, 0);
  assert.equal(s.exercises[0].descansoReal, 75);
  assert.equal(s.exercises[0].observacao, 'foi bem');
  assert.equal(T.normalizeSession(null), null);
  assert.equal(T.normalizeSession({ exercises: [null] }), null);
  assert.equal(T.normalizeSession('lixo'), null);
});

test('resumo semanal conta treinos, volume, água e peso', () => {
  const s = T.normalizeState({ history: [
    { nome:'A', data:'2026-12-29', volume:100, exercises:[] },
    { nome:'B', data:'2026-12-20', volume:999, exercises:[] }],
    water:{'2026-12-29':750}, weights:{'2026-12-24':66,'2026-12-29':65.5} });
  const w = T.weekSummary(s, '2026-12-29');
  assert.equal(w.treinos, 1); assert.equal(w.volume, 100);
  assert.equal(w.aguaHoje, 750); assert.equal(w.pesoAtual, 65.5);
  assert.equal(w.pesoVariacao, -0.5); assert.equal(w.ultimo.nome, 'A');
});

test('cor escolhida substitui o verde original em toda a interface', () => {
  for (const mode of ['claro', 'escuro']) {
    const th = T.themeFor('#2563eb', mode); // azul: nada pode continuar verde
    for (const k of ['header', 'header2', 'bg', 'card', 'surface', 'input', 'text', 'muted', 'line']) {
      const c = T.hexToRgb(th[k]);
      assert.ok(c.b >= c.g, mode + ' ' + k + ' ainda verde: ' + th[k]);
    }
    assert.ok(T.contrastRatio(th.header2, th.onHeader) >= 4.5, mode + ' topo legível');
    assert.ok(T.contrastRatio(th.text, th.card) >= 4.5, mode + ' texto legível');
    assert.ok(T.contrastRatio(th.muted, th.card) >= 4.5, mode + ' muted legível');
    assert.ok(T.contrastRatio(th.accentText, th.surface) >= 4.5, mode + ' destaque legível');
  }
  // cor clara (amarelo) também ganha topo legível
  assert.ok(T.contrastRatio(T.themeFor('#ffff00', 'claro').header2, '#ffffff') >= 4.5);
});
