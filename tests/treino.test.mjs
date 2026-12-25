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
