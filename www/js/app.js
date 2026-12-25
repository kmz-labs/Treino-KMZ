'use strict';
const T = window.TreinoKMZ;
const KEY = 'treino-kmz-v1';
const today = () => T.localDateKey(new Date());
let state = load();
let session = null;
let timer = null;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return T.normalizeState(JSON.parse(raw));
  } catch (e) { /* storage corrompido/sem acesso: começa limpo, sem travar */ }
  return T.defaultState();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const systemDark = () => !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
function applyAppearance() {
  const mode = T.resolveMode(state.mode, systemDark());
  document.documentElement.dataset.theme = mode;
  const th = T.themeFor(state.color, mode);
  const root = document.documentElement.style;
  root.setProperty('--accent', th.accent);
  root.setProperty('--on-accent', th.onAccent);
  root.setProperty('--accent-text', th.accentText);
  document.querySelector('meta[name=theme-color]')
    .setAttribute('content', mode === 'escuro' ? '#0b120d' : '#12241a');
  $('cor-input').value = th.accent;
  document.querySelectorAll('[data-mode]').forEach(b =>
    b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
  document.querySelectorAll('#swatches .swatch').forEach(b =>
    b.setAttribute('aria-pressed', String(b.dataset.cor === th.accent)));
  $('theme-quick').textContent = mode === 'escuro' ? '☀' : '☾';
}
function renderSwatches() {
  $('swatches').innerHTML = T.PRESETS.map(pr =>
    '<button type="button" class="swatch" data-cor="' + pr.cor + '" aria-pressed="false">' +
    '<i style="background:' + pr.cor + '"></i>' + esc(pr.nome) + '</button>').join('');
  document.querySelectorAll('#swatches .swatch').forEach(b => b.addEventListener('click', () => {
    state.color = b.dataset.cor; applyAppearance(); save();
  }));
}

function renderHoje() {
  const d = today();
  const agua = state.water[d] || 0;
  const meta = Number(state.profile.aguaMeta) || 2800;
  $('agua-bar').style.width = Math.min(100, agua / meta * 100) + '%';
  $('agua-texto').textContent = agua + ' ml de ' + meta + ' ml';
  const last = state.history[0];
  $('hoje-resumo').textContent = last
    ? 'Último treino: ' + last.nome + ' em ' + last.data + ' (' + last.exercises.length + ' exercícios).'
    : 'Nenhum treino registrado ainda. Escolha um objetivo em Treinos ou crie o seu.';
  $('start-list').innerHTML = state.workouts.length
    ? state.workouts.map((w, i) =>
        '<button class="btn start-btn" data-start="' + i + '"><span>' + esc(w.nome) + '</span><span>' +
        w.exercises.length + ' exercícios ›</span></button>').join('')
    : '<p class="muted">Sem treinos ainda. Vá em Treinos e escolha um objetivo ou crie o seu.</p>';
  document.querySelectorAll('[data-start]').forEach(b =>
    b.addEventListener('click', () => startSession(Number(b.dataset.start))));
}

function renderGoals() {
  $('goal-list').innerHTML = Object.entries(T.GOALS).map(([k, g]) =>
    '<button class="goal" data-goal="' + k + '"><strong>' + esc(g.label) + '</strong><span>' +
    esc(g.desc) + ' Treinos A, B, C e D.</span></button>').join('');
  document.querySelectorAll('[data-goal]').forEach(b => b.addEventListener('click', () => {
    const novos = T.cloneWorkouts(b.dataset.goal);
    const ids0 = new Set(novos.map(w => w.id));
    if (state.workouts.some(w => ids0.has(w.id)) &&
        !confirm('Você já tem os treinos A–D desse objetivo (talvez editados). Substituir pelos sugeridos originais?')) return;
    const ids = new Set(novos.map(w => w.id));
    state.workouts = state.workouts.filter(w => !ids.has(w.id)).concat(novos);
    save(); renderAll();
    alert('Treinos A, B, C e D de "' + T.GOALS[b.dataset.goal].label + '" carregados. Você pode editar cada exercício abaixo.');
  }));
}

function renderWorkouts() {
  $('workout-list').innerHTML = state.workouts.map((w, wi) =>
    '<div class="workout"><h3>' + esc(w.nome) + '</h3>' +
    w.exercises.map((e, ei) =>
      '<div class="ex-edit">' +
      '<label class="ex-name">Exercício<input data-w="' + wi + '" data-e="' + ei + '" data-f="nome" value="' + esc(e.nome) + '"></label>' +
      '<label>Séries<input type="number" min="1" data-w="' + wi + '" data-e="' + ei + '" data-f="series" value="' + esc(e.series) + '"></label>' +
      '<label>Reps<input data-w="' + wi + '" data-e="' + ei + '" data-f="reps" value="' + esc(e.reps) + '"></label>' +
      '<label>Carga kg<input type="number" step="0.5" min="0" data-w="' + wi + '" data-e="' + ei + '" data-f="carga" value="' + esc(e.carga) + '"></label>' +
      '<label>Descanso s<input type="number" min="0" data-w="' + wi + '" data-e="' + ei + '" data-f="descanso" value="' + esc(e.descanso) + '"></label>' +
      '<button class="icon-btn" data-del-ex="' + wi + ':' + ei + '" aria-label="Remover exercício">✕</button></div>').join('') +
    '<div class="row"><button class="btn grow" data-add-ex="' + wi + '">+ Exercício</button>' +
    '<button class="btn danger" data-del-w="' + wi + '">Apagar treino</button></div></div>').join('')
    || '<p class="muted">Nenhum treino criado ainda.</p>';
  document.querySelectorAll('#workout-list input[data-f]').forEach(inp =>
    inp.addEventListener('change', () => {
      const e = state.workouts[Number(inp.dataset.w)].exercises[Number(inp.dataset.e)];
      e[inp.dataset.f] = inp.dataset.f === 'nome' || inp.dataset.f === 'reps' ? inp.value : Number(inp.value) || 0;
      save();
    }));
  document.querySelectorAll('[data-add-ex]').forEach(b => b.addEventListener('click', () => {
    state.workouts[Number(b.dataset.addEx)].exercises.push({ nome: 'Novo exercício', series: 3, reps: '10', carga: '', descanso: 60 });
    save(); renderAll();
  }));
  document.querySelectorAll('[data-del-ex]').forEach(b => b.addEventListener('click', () => {
    const [wi, ei] = b.dataset.delEx.split(':').map(Number);
    state.workouts[wi].exercises.splice(ei, 1); save(); renderAll();
  }));
  document.querySelectorAll('[data-del-w]').forEach(b => b.addEventListener('click', () => {
    if (confirm('Apagar este treino? O histórico continua guardado.')) {
      state.workouts.splice(Number(b.dataset.delW), 1); save(); renderAll();
    }
  }));
}

function startSession(wi) {
  const w = state.workouts[wi];
  if (!w || !w.exercises.length) { alert('Esse treino está sem exercícios. Adicione pelo menos um em Treinos.'); return; }
  if (session && !confirm('Já há um treino em andamento. Começar outro e descartar o atual sem salvar?')) return;
  stopTimer(true);
  session = { nome: w.nome, data: today(), startedAt: Date.now(),
    exercises: w.exercises.map(e => ({ nome: e.nome, descansoAlvo: Number(e.descanso) || 0,
      descansoReal: null, problema: '', observacao: '',
      sets: Array.from({ length: Math.max(1, Number(e.series) || 1) },
        () => ({ reps: parseInt(e.reps, 10) || '', carga: e.carga || '', done: false })) })) };
  renderSession();
  $('session-area').scrollIntoView({ behavior: 'smooth' });
}

// Lê o que está nos campos agora (mesmo sem blur) para nada se perder
// ao re-renderizar (timer, +série) ou finalizar.
function collectSessionInputs() {
  if (!session) return;
  const put = (attr, fn) => document.querySelectorAll('[' + attr + ']').forEach(el => fn(el));
  put('data-set', el => { const [ei, si] = el.dataset.set.split(':').map(Number);
    if (session.exercises[ei]?.sets[si]) session.exercises[ei].sets[si].done = el.checked; });
  put('data-reps', el => { const [ei, si] = el.dataset.reps.split(':').map(Number);
    if (session.exercises[ei]?.sets[si]) session.exercises[ei].sets[si].reps = Number(el.value) || ''; });
  put('data-carga', el => { const [ei, si] = el.dataset.carga.split(':').map(Number);
    if (session.exercises[ei]?.sets[si]) session.exercises[ei].sets[si].carga = Number(String(el.value).replace(',', '.')) || ''; });
  put('data-problema', el => { const e = session.exercises[Number(el.dataset.problema)]; if (e) e.problema = el.value; });
  put('data-obs', el => { const e = session.exercises[Number(el.dataset.obs)]; if (e) e.observacao = el.value; });
}
function renderSession() {
  const area = $('session-area');
  if (!session) { area.innerHTML = ''; return; }
  area.innerHTML = '<div class="card"><h2>' + esc(session.nome) + ' — em andamento</h2>' +
    '<div class="timer" id="timer-display">00:00</div>' +
    '<div class="row"><button class="btn grow" id="timer-start">Iniciar descanso</button>' +
    '<button class="btn grow" id="timer-stop">Encerrar descanso</button></div>' +
    '<p class="muted" id="timer-info">Marque a série feita e inicie o descanso; ao encerrar, o tempo real fica registrado no exercício.</p>' +
    session.exercises.map((e, ei) =>
      '<div class="session-ex"><strong>' + esc(e.nome) + '</strong>' +
      ' <span class="muted">descanso alvo ' + e.descansoAlvo + 's' +
      (e.descansoReal != null ? ' · último real ' + e.descansoReal + 's' : '') + '</span>' +
      e.sets.map((s, si) =>
        '<div class="set-row"><input class="done" type="checkbox" data-set="' + ei + ':' + si + '"' + (s.done ? ' checked' : '') + ' aria-label="Série feita">' +
        '<input type="number" inputmode="numeric" aria-label="Repetições da série ' + (si + 1) + '" placeholder="Reps" data-reps="' + ei + ':' + si + '" value="' + esc(s.reps) + '">' +
        '<input type="number" inputmode="decimal" step="0.5" aria-label="Carga em kg da série ' + (si + 1) + '" placeholder="Carga kg" data-carga="' + ei + ':' + si + '" value="' + esc(s.carga) + '">' +
        '<span class="muted">série ' + (si + 1) + '</span></div>').join('') +
      '<button type="button" class="btn" data-add-set="' + ei + '">+ Série</button>' +
      '<label>Problema/incômodo<input data-problema="' + ei + '" value="' + esc(e.problema) + '" placeholder="Ex.: dor no ombro, aparelho ocupado"></label>' +
      '<label>Observação<textarea data-obs="' + ei + '" rows="2" placeholder="Como foi?">' + esc(e.observacao) + '</textarea></label></div>').join('') +
    '<button class="btn primary full" id="session-finish">Finalizar e salvar no histórico</button>' +
    '<button class="btn danger full" id="session-cancel">Cancelar sem salvar</button></div>';
  const bind = (attr, fn) => document.querySelectorAll('[' + attr + ']').forEach(el => {
    el.addEventListener('change', () => fn(el));
    el.addEventListener('input', () => fn(el)); // não perde o digitado sem sair do campo
  });
  document.querySelectorAll('[data-add-set]').forEach(b => b.addEventListener('click', () => {
    collectSessionInputs();
    const e = session.exercises[Number(b.dataset.addSet)];
    const last = e.sets[e.sets.length - 1] || { reps: '', carga: '' };
    e.sets.push({ reps: last.reps, carga: last.carga, done: false });
    renderSession();
  }));
  bind('data-set', el => { const [ei, si] = el.dataset.set.split(':').map(Number);
    session.exercises[ei].sets[si].done = el.checked; session.currentEx = ei; });
  bind('data-reps', el => { const [ei, si] = el.dataset.reps.split(':').map(Number);
    session.exercises[ei].sets[si].reps = Number(el.value) || ''; });
  bind('data-carga', el => { const [ei, si] = el.dataset.carga.split(':').map(Number);
    session.exercises[ei].sets[si].carga = Number(el.value) || ''; });
  bind('data-problema', el => { session.exercises[Number(el.dataset.problema)].problema = el.value; });
  bind('data-obs', el => { session.exercises[Number(el.dataset.obs)].observacao = el.value; });
  $('timer-start').addEventListener('click', startTimer);
  $('timer-stop').addEventListener('click', () => stopTimer(false)); // evento do clique não pode virar 'silent'
  $('session-finish').addEventListener('click', finishSession);
  $('session-cancel').addEventListener('click', () => {
    if (confirm('Cancelar o treino sem salvar?')) { stopTimer(true); session = null; renderSession(); }
  });
}

function fmt(sec) { return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }
function startTimer() {
  stopTimer(true);
  const t0 = Date.now();
  timer = setInterval(() => {
    const el = $('timer-display'); if (!el) return stopTimer(true);
    const sec = Math.floor((Date.now() - t0) / 1000);
    el.textContent = fmt(sec);
    const alvo = session && session.exercises[session.currentEx || 0]
      ? session.exercises[session.currentEx || 0].descansoAlvo : 0;
    if (alvo && sec >= alvo && !timer.vibrated) { timer.vibrated = true; if (navigator.vibrate) navigator.vibrate(200); }
  }, 250);
  timer.t0 = t0;
}
function stopTimer(silent) {
  if (!timer) return;
  const sec = Math.floor((Date.now() - timer.t0) / 1000);
  clearInterval(timer); timer = null;
  if (!silent && session) {
    collectSessionInputs();
    const e = session.exercises[session.currentEx || 0];
    if (e) { e.descansoReal = sec; renderSession();
      $('timer-info').textContent = 'Descanso real registrado em ' + e.nome + ': ' + sec + 's (alvo ' + e.descansoAlvo + 's).'; }
  }
}
function finishSession() {
  if (!session) return; // toque duplo não duplica histórico
  collectSessionInputs();
  const feitas = session.exercises.reduce((n, e) => n + e.sets.filter(x => x.done).length, 0);
  if (!feitas && !confirm('Nenhuma série marcada como feita. Salvar mesmo assim no histórico?')) return;
  stopTimer(true);
  session.duracaoMin = Math.max(1, Math.round((Date.now() - session.startedAt) / 60000));
  session.volume = T.sessionVolume(session);
  delete session.startedAt; delete session.currentEx;
  state.history.unshift(session);
  session = null; save(); renderAll();
  alert('Treino salvo no histórico. Bom trabalho!');
}

function renderHistory() {
  $('history-list').innerHTML = state.history.length ? state.history.map((h, i) => {
    const prev = state.history.slice(i + 1).find(x => x.nome === h.nome);
    const vol = h.volume ?? T.sessionVolume(h);
    const cmp = prev ? ' · volume ' + vol + ' kg (anterior ' + (prev.volume ?? T.sessionVolume(prev)) + ' kg)' : ' · volume ' + vol + ' kg';
    return '<div class="history-item"><strong>' + esc(h.nome) + '</strong> — ' + esc(h.data) +
      ' · ' + (h.duracaoMin || '?') + ' min' + cmp + '<br><span class="muted">' +
      h.exercises.map(e => esc(e.nome) + ': ' + e.sets.filter(s => s.done).length + '/' + e.sets.length + ' séries' +
        (e.problema ? ' ⚠ ' + esc(e.problema) : '')).join(' · ') + '</span></div>';
  }).join('') : '<p class="muted">Nenhuma sessão ainda.</p>';
  const pesos = Object.entries(state.weights).sort().reverse();
  $('weight-list').innerHTML = pesos.length
    ? pesos.map(([d, p]) => '<div class="history-item">' + esc(d) + ' — <strong>' + esc(p) + ' kg</strong></div>').join('')
    : '<p class="muted">Nenhum peso registrado.</p>';
}

function renderProfile() {
  $('perfil-altura').value = state.profile.altura;
  $('perfil-peso').value = state.profile.peso;
  $('perfil-idade').value = state.profile.idade;
  $('perfil-agua-meta').value = state.profile.aguaMeta;
  const v = T.imc(state.profile.peso, state.profile.altura);
  $('perfil-imc').textContent = v ? 'IMC calculado: ' + v + ' (só um número de referência, sem classificação).' : '';
}
function renderAll() { renderHoje(); renderGoals(); renderWorkouts(); renderHistory(); renderProfile(); }

document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.tabs button').forEach(x => {
    x.classList.toggle('active', x === b);
    x.setAttribute('aria-selected', String(x === b));
  });
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('hidden', v.id !== 'view-' + b.dataset.view));
}));
$('agua-add').addEventListener('click', () => {
  const v = Math.round(Number($('agua-input').value));
  if (!v || v < 0 || v > 10000) { alert('Informe a água em ml, entre 1 e 10000.'); return; }
  state.water[today()] = (state.water[today()] || 0) + v;
  $('agua-input').value = ''; save(); renderHoje();
});
$('peso-save').addEventListener('click', () => {
  const v = Number(String($('peso-input').value).replace(',', '.'));
  if (!v || v < 20 || v > 400) { alert('Informe um peso válido em kg.'); return; }
  state.weights[today()] = v; state.profile.peso = v;
  $('peso-input').value = ''; save(); renderAll();
});
$('new-workout').addEventListener('click', () => {
  const nome = $('new-workout-name').value.trim() || 'Meu treino';
  state.workouts.push({ id: 'w-' + Date.now(), nome, objetivo: 'proprio',
    exercises: [{ nome: 'Novo exercício', series: 3, reps: '10', carga: '', descanso: 60 }] });
  $('new-workout-name').value = ''; save(); renderAll();
});
$('perfil-save').addEventListener('click', () => {
  let altura = Number(String($('perfil-altura').value).replace(',', '.')) || '';
  if (altura > 3) altura = altura / 100; // digitou em cm (ex.: 164)
  const peso = Number(String($('perfil-peso').value).replace(',', '.')) || '';
  const idade = Number($('perfil-idade').value) || '';
  if ((altura && (altura < 0.5 || altura > 2.6)) || (peso && (peso < 20 || peso > 400)) ||
      (idade && (idade < 5 || idade > 120))) { alert('Confira altura, peso e idade: algum valor parece errado.'); return; }
  state.profile = { altura, peso, idade,
    aguaMeta: Math.min(10000, Math.max(500, Number($('perfil-agua-meta').value) || 2800)) };
  save(); renderAll(); alert('Perfil salvo neste aparelho.');
});
$('cor-input').addEventListener('input', e => { state.color = e.target.value; applyAppearance(); save(); });
$('cor-reset').addEventListener('click', () => { state.color = '#16a34a'; applyAppearance(); save(); });
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
  state.mode = b.dataset.mode; applyAppearance(); save();
}));
$('theme-quick').addEventListener('click', () => {
  state.mode = T.resolveMode(state.mode, systemDark()) === 'escuro' ? 'claro' : 'escuro';
  applyAppearance(); save();
});
if (window.matchMedia) {
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const onSys = () => { if (state.mode === 'sistema') applyAppearance(); };
  if (mq.addEventListener) mq.addEventListener('change', onSys);
  else if (mq.addListener) mq.addListener(onSys);
}

renderSwatches();
applyAppearance();
renderAll();
