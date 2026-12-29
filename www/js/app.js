'use strict';
const T = window.TreinoKMZ;
const KEY = 'treino-kmz-v1';
const SESSION_KEY = 'treino-kmz-session-v1';
let saveWarned = false;
function warnSave() {
  if (saveWarned) return; saveWarned = true;
  noticeDialog('Não consegui salvar',
    'O armazenamento deste aparelho está cheio ou bloqueado. O que você fez agora pode não ficar guardado.', '!');
}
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
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { warnSave(); } }
function saveSession() {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch (e) { warnSave(); }
}
function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return T.normalizeSession(JSON.parse(raw));
  } catch (e) { /* sessão corrompida: ignora, sem travar */ }
  return null;
}
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Modal próprio do app (nada de confirm/alert nativos do Android):
// bonito, em pt-BR, com a cor do tema, foco preso e Esc/toque fora = cancelar.
let modalChain = Promise.resolve();
function showModal({ title, message, confirmText = 'Entendi', cancelText = null,
                     danger = false, icon = '?' }) {
  const run = () => new Promise(resolve => {
    const backdrop = $('modal-backdrop'), box = backdrop.querySelector('.modal');
    const btnOk = $('modal-confirm'), btnCancel = $('modal-cancel');
    const previousFocus = document.activeElement;
    $('modal-title').textContent = title;
    $('modal-message').textContent = message;
    $('modal-icon').textContent = icon;
    box.classList.toggle('danger', !!danger);
    btnOk.textContent = confirmText;
    btnOk.classList.toggle('danger', !!danger);
    btnCancel.textContent = cancelText || 'Cancelar';
    btnCancel.classList.toggle('hidden', !cancelText);
    backdrop.querySelector('.modal-actions').classList.toggle('single', !cancelText);
    backdrop.classList.remove('hidden');
    if (document.body && document.body.classList) document.body.classList.add('modal-open');
    let done = false;
    const finish = value => {
      if (done) return; done = true;
      backdrop.classList.add('hidden');
      if (document.body && document.body.classList) document.body.classList.remove('modal-open');
      btnOk.removeEventListener('click', onOk);
      btnCancel.removeEventListener('click', onCancel);
      backdrop.removeEventListener('click', onBackdrop);
      if (document.removeEventListener) document.removeEventListener('keydown', onKey, true);
      if (previousFocus && previousFocus.focus) previousFocus.focus();
      resolve(value);
    };
    const onOk = () => finish(true);
    const onCancel = () => finish(false);
    const onBackdrop = e => { if (e.target === backdrop) finish(false); };
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      else if (e.key === 'Tab') {
        const focusables = cancelText ? [btnCancel, btnOk] : [btnOk];
        const i = focusables.indexOf(document.activeElement);
        e.preventDefault();
        const next = e.shiftKey
          ? focusables[(i <= 0 ? focusables.length : i) - 1]
          : focusables[(i + 1) % focusables.length];
        if (next.focus) next.focus();
      }
    };
    btnOk.addEventListener('click', onOk);
    btnCancel.addEventListener('click', onCancel);
    backdrop.addEventListener('click', onBackdrop);
    if (document.addEventListener) document.addEventListener('keydown', onKey, true);
    const first = danger && cancelText ? btnCancel : btnOk;
    if (first.focus) first.focus();
  });
  modalChain = modalChain.then(run, run);
  return modalChain;
}
const confirmDialog = (title, message, confirmText, danger = false) =>
  showModal({ title, message, confirmText, cancelText: 'Cancelar', danger, icon: danger ? '!' : '?' });
let lastNotice = { key: '', at: 0 };
const noticeDialog = (title, message, icon = '✓') => {
  const key = title + '|' + message;
  if (key === lastNotice.key && Date.now() - lastNotice.at < 1500)
    return Promise.resolve(true);
  lastNotice = { key, at: Date.now() };
  return showModal({ title, message, confirmText: 'Entendi', icon });
};

const systemDark = () => !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
function applyAppearance() {
  const mode = T.resolveMode(state.mode, systemDark());
  document.documentElement.dataset.theme = mode;
  const th = T.themeFor(state.color, mode);
  const root = document.documentElement.style;
  root.setProperty('--accent', th.accent);
  root.setProperty('--on-accent', th.onAccent);
  root.setProperty('--accent-text', th.accentText);
  root.setProperty('--header', th.header);
  root.setProperty('--header-2', th.header2);
  root.setProperty('--on-header', th.onHeader);
  root.setProperty('--bg', th.bg);
  root.setProperty('--card', th.card);
  root.setProperty('--surface', th.surface);
  root.setProperty('--input', th.input);
  root.setProperty('--text', th.text);
  root.setProperty('--muted', th.muted);
  root.setProperty('--line', th.line);
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute('content', th.header);
  // Barras do Android seguem o tema: superior na cor do topo, inferior
  // na cor do menu (card), com contraste de ícones pelo modo/cor.
  // Edge-to-edge pinta via CSS safe-area; isto ajusta ícones e Android antigo.
  try {
    if (window.statusbar && window.statusbar.setBackgroundColor)
      window.statusbar.setBackgroundColor(th.header);
  } catch (e) { /* fora do Cordova */ }
  try {
    if (window.KMZSystemBars && window.KMZSystemBars.setColors)
      window.KMZSystemBars.setColors(th.header, th.card);
  } catch (e) { /* fora do Cordova */ }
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

const stat = (v,l) => '<div class="stat"><strong>'+esc(v)+'</strong><span>'+esc(l)+'</span></div>';
function renderHoje() {
  const d = today();
  const agua = state.water[d] || 0;
  const meta = Number(state.profile.aguaMeta) || 2800;
  $('agua-bar').style.width = Math.min(100, agua / meta * 100) + '%';
  $('agua-texto').textContent = agua + ' ml de ' + meta + ' ml';
  const last = state.history[0];
  $('hoje-resumo').textContent = last
    ? 'Último treino: ' + (last.nome || 'Treino') + ' em ' + (last.data || '') + ' (' + last.exercises.length + ' exercícios).'
    : 'Nenhum treino registrado ainda. Escolha um objetivo em Treinos ou crie o seu.';
  $('start-list').innerHTML = state.workouts.length
    ? state.workouts.map((w, i) =>
        '<button class="btn start-btn" data-start="' + i + '"><span>' + esc(w.nome) + '</span><span>' +
        w.exercises.length + ' exercícios ›</span></button>').join('')
    : '<p class="muted">Sem treinos ainda. Vá em Treinos e escolha um objetivo ou crie o seu.</p>';
  const ws = T.weekSummary(state, d);
  $('resumo-rapido').innerHTML =
    stat(ws.treinos, 'treinos em 7 dias') + stat(ws.volume + ' kg', 'volume em 7 dias') +
    stat(agua + ' ml', 'água hoje') + stat(ws.pesoAtual ? ws.pesoAtual + ' kg' : '—', 'peso recente');
  document.querySelectorAll('[data-start]').forEach(b =>
    b.addEventListener('click', () => startSession(Number(b.dataset.start))));
}

function renderGoals() {
  $('goal-list').innerHTML = Object.entries(T.GOALS).map(([k, g]) =>
    '<button class="goal" data-goal="' + k + '"><strong>' + esc(g.label) + '</strong><span>' +
    esc(g.desc) + ' Treinos A, B, C e D.</span></button>').join('');
  document.querySelectorAll('[data-goal]').forEach(b => b.addEventListener('click', async () => {
    const novos = T.cloneWorkouts(b.dataset.goal);
    const ids0 = new Set(novos.map(w => w.id));
    if (state.workouts.some(w => ids0.has(w.id)) &&
        !await confirmDialog('Substituir treinos?', 'Você já tem os treinos A–D desse objetivo (talvez editados). Substituir pelos sugeridos originais?', 'Substituir')) return;
    const ids = new Set(novos.map(w => w.id));
    state.workouts = state.workouts.filter(w => !ids.has(w.id)).concat(novos);
    save(); renderAll();
    noticeDialog('Treinos carregados', 'Treinos A, B, C e D de "' + T.GOALS[b.dataset.goal].label + '" carregados. Você pode editar cada exercício abaixo.');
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
  document.querySelectorAll('#workout-list input[data-f]').forEach(inp => {
    const apply = final => {
      const w = state.workouts[Number(inp.dataset.w)];
      const e = w && w.exercises[Number(inp.dataset.e)];
      if (!e) return;
      const f = inp.dataset.f;
      if (f === 'nome') e.nome = final && !inp.value.trim() ? 'Exercício' : inp.value.slice(0, 80);
      else if (f === 'reps') e.reps = inp.value.slice(0, 20) || '10';
      else if (f === 'series') e.series = Math.min(50, Math.max(1, Math.round(Number(inp.value) || 1)));
      else if (f === 'descanso') e.descanso = Math.min(3600, Math.max(0, Math.round(Number(inp.value) || 0)));
      else if (f === 'carga') e.carga = inp.value === '' ? '' : Math.min(1000, Math.max(0, Number(String(inp.value).replace(',', '.')) || 0));
      if (final) inp.value = e[f];
      save(); renderHoje();
    };
    inp.addEventListener('input', () => apply(false)); // digitar já salva: re-render não perde
    inp.addEventListener('change', () => apply(true));
  });
  document.querySelectorAll('[data-add-ex]').forEach(b => b.addEventListener('click', () => {
    state.workouts[Number(b.dataset.addEx)].exercises.push({ nome: 'Novo exercício', series: 3, reps: '10', carga: '', descanso: 60 });
    save(); renderAll();
  }));
  document.querySelectorAll('[data-del-ex]').forEach(b => b.addEventListener('click', () => {
    const [wi, ei] = b.dataset.delEx.split(':').map(Number);
    state.workouts[wi].exercises.splice(ei, 1); save(); renderAll();
  }));
  document.querySelectorAll('[data-del-w]').forEach(b => b.addEventListener('click', async () => {
    if (await confirmDialog('Apagar treino?', 'Apagar este treino? O histórico continua guardado.', 'Apagar', true)) {
      state.workouts.splice(Number(b.dataset.delW), 1); save(); renderAll();
    }
  }));
}

async function startSession(wi) {
  const w = state.workouts[wi];
  if (!w || !w.exercises.length) { noticeDialog('Treino sem exercícios', 'Esse treino está sem exercícios. Adicione pelo menos um em Treinos.', '!'); return; }
  if (session && session.nome === w.nome && Date.now() - (session.startedAt || 0) < 1000) return;
  if (session && !await confirmDialog('Descartar treino atual?', 'Já há um treino em andamento. Começar outro e descartar o atual sem salvar?', 'Descartar', true)) return;
  stopTimer(true);
  session = { nome: w.nome, data: today(), startedAt: Date.now(),
    workoutId: w.id || '', objetivo: w.objetivo || '', currentEx: 0,
    exercises: w.exercises.map(e => ({ nome: e.nome, repsAlvo: String(e.reps || ''),
      descansoAlvo: Math.min(3600, Math.max(0, Number(e.descanso) || 0)),
      descansoReal: null, problema: '', observacao: '',
      sets: Array.from({ length: Math.min(50, Math.max(1, Math.round(Number(e.series) || 1))) },
        // '40s'/'15 min'/'10 cada' não viram reps 40/15/10: campo fica livre, alvo aparece
        () => ({ reps: /^\d+(-\d+)?$/.test(String(e.reps).trim()) ? parseInt(e.reps, 10) : '',
                 carga: e.carga || '', done: false })) })) };
  saveSession();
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
    '<div class="timer" id="timer-display" role="timer" aria-label="Tempo de descanso">00:00</div>' +
    '<div class="row"><button class="btn grow" id="timer-start">Iniciar descanso</button>' +
    '<button class="btn grow" id="timer-stop">Encerrar descanso</button></div>' +
    '<p class="muted" id="timer-info">Marque a série feita e inicie o descanso; ao encerrar, o tempo real fica registrado no exercício.</p>' +
    session.exercises.map((e, ei) =>
      '<div class="session-ex"><strong>' + esc(e.nome) + '</strong>' +
      ' <span class="muted">' + (e.repsAlvo ? 'alvo ' + e.sets.length + '×' + esc(e.repsAlvo) + ' · ' : '') +
      'descanso alvo ' + e.descansoAlvo + 's' +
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
    if (!e) return;
    session.currentEx = Number(b.dataset.addSet);
    const last = e.sets[e.sets.length - 1] || { reps: '', carga: '' };
    e.sets.push({ reps: last.reps, carga: last.carga, done: false });
    saveSession();
    renderSession();
  }));
  const touch = ei => { session.currentEx = ei; saveSession(); };
  bind('data-set', el => { const [ei, si] = el.dataset.set.split(':').map(Number);
    if (session.exercises[ei]?.sets[si]) { session.exercises[ei].sets[si].done = el.checked; touch(ei); } });
  bind('data-reps', el => { const [ei, si] = el.dataset.reps.split(':').map(Number);
    if (session.exercises[ei]?.sets[si]) { session.exercises[ei].sets[si].reps = Number(el.value) || ''; touch(ei); } });
  bind('data-carga', el => { const [ei, si] = el.dataset.carga.split(':').map(Number);
    if (session.exercises[ei]?.sets[si]) { session.exercises[ei].sets[si].carga = Number(String(el.value).replace(',', '.')) || ''; touch(ei); } });
  bind('data-problema', el => { const ei = Number(el.dataset.problema);
    if (session.exercises[ei]) { session.exercises[ei].problema = el.value; touch(ei); } });
  bind('data-obs', el => { const ei = Number(el.dataset.obs);
    if (session.exercises[ei]) { session.exercises[ei].observacao = el.value; touch(ei); } });
  $('timer-start').addEventListener('click', startTimer);
  $('timer-stop').addEventListener('click', () => stopTimer(false)); // evento do clique não pode virar 'silent'
  $('session-finish').addEventListener('click', finishSession);
  $('session-cancel').addEventListener('click', async () => {
    if (await confirmDialog('Cancelar treino?', 'Cancelar o treino sem salvar?', 'Cancelar treino', true)) {
      stopTimer(true); session = null; saveSession(); renderSession();
    }
  });
}

function fmt(sec) { return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }
function startTimer() {
  if (timer) stopTimer(false); // reiniciar não joga fora o descanso anterior
  if (!session) return;
  const t0 = Date.now();
  timer = setInterval(() => {
    const el = $('timer-display'); if (!el) return stopTimer(true);
    const sec = Math.floor((Date.now() - t0) / 1000);
    el.textContent = fmt(sec);
    const alvo = session && session.exercises[session.currentEx || 0]
      ? session.exercises[session.currentEx || 0].descansoAlvo : 0;
    if (alvo && sec >= alvo && !timer.vibrated) {
      timer.vibrated = true;
      if (navigator.vibrate) navigator.vibrate(200);
      const info = $('timer-info');
      if (info) info.textContent = 'Descanso alvo atingido (' + alvo + 's). Encerre para registrar o tempo real.';
    }
  }, 250);
  timer.t0 = t0;
}
function stopTimer(silent) {
  if (!timer) return;
  const sec = Math.min(3600, Math.floor((Date.now() - timer.t0) / 1000));
  clearInterval(timer); timer = null;
  if (!silent && session) {
    collectSessionInputs();
    const e = session.exercises[session.currentEx || 0];
    if (e && sec >= 1) { // toque acidental <1s não apaga o descanso já registrado
      e.descansoReal = sec; saveSession(); renderSession();
      const info = $('timer-info');
      if (info) info.textContent = 'Descanso real registrado em ' + e.nome + ': ' + sec + 's (alvo ' + e.descansoAlvo + 's).';
    } else if (e) {
      const info = $('timer-info');
      if (info) info.textContent = 'Descanso curto demais para registrar; o anterior continua guardado.';
    }
  }
}
let finishing = false;
async function finishSession() {
  if (!session || finishing) return;
  finishing = true;
  try {
  collectSessionInputs();
  const feitas = session.exercises.reduce((n, e) => n + e.sets.filter(x => x.done).length, 0);
  if (!feitas && !await confirmDialog('Salvar sem séries feitas?', 'Nenhuma série marcada como feita. Salvar mesmo assim no histórico?', 'Salvar mesmo assim')) return;
  if (timer) { // finalizar durante o descanso registra o tempo real, não descarta
    const sec = Math.min(3600, Math.floor((Date.now() - timer.t0) / 1000));
    clearInterval(timer); timer = null;
    const e = session.exercises[session.currentEx || 0];
    if (e && sec >= 1) e.descansoReal = sec;
  }
  session.duracaoMin = Math.max(1, Math.round((Date.now() - session.startedAt) / 60000));
  session.volume = T.sessionVolume(session);
  delete session.startedAt; delete session.currentEx;
  state.history.unshift(session);
  session = null; saveSession(); save(); renderAll(); renderSession();
  noticeDialog('Treino salvo', 'Treino salvo no histórico. Bom trabalho!');
  } finally { finishing = false; }
}

function renderHistory() {
  const ws = T.weekSummary(state, today());
  $('week-summary').innerHTML =
    stat(ws.treinos, 'treinos em 7 dias') + stat(ws.volume + ' kg', 'volume em 7 dias') +
    stat(ws.aguaHoje + ' ml', 'água hoje') + stat(ws.pesoAtual ? ws.pesoAtual + ' kg' : '—', 'peso recente');
  $('evolution').textContent = ws.ultimo
    ? 'Último treino: ' + ws.ultimo.nome + ' em ' + ws.ultimo.data + '.' +
      (ws.pesoVariacao != null ? ' Peso em 7 dias: ' + (ws.pesoVariacao > 0 ? '+' : '') + ws.pesoVariacao + ' kg.' : '')
    : 'Complete seu primeiro treino para ver evolução aqui.';
  $('history-list').innerHTML = state.history.length ? state.history.map((h, i) => {
    const prev = state.history.slice(i + 1).find(x =>
      h.workoutId && x.workoutId ? x.workoutId === h.workoutId : x.nome === h.nome);
    const vol = h.volume ?? T.sessionVolume(h);
    const cmp = prev ? ' · volume ' + vol + ' kg (anterior ' + (prev.volume ?? T.sessionVolume(prev)) + ' kg)' : ' · volume ' + vol + ' kg';
    return '<div class="history-item"><strong>' + esc(h.nome) + '</strong> — ' + esc(h.data) +
      ' · ' + (h.duracaoMin || '?') + ' min' + cmp + '<br><span class="muted">' +
      h.exercises.map(e => {
        const pe = prev && prev.exercises.find(x => x.nome === e.nome);
        const antes = pe ? pe.sets.filter(x => x.done && Number(x.carga) > 0)
          .reduce((m, x) => Math.max(m, Number(x.carga)), 0) : 0;
        return esc(e.nome) + ': ' + e.sets.filter(x => x.done).length + '/' + e.sets.length + ' séries' +
        (antes ? ' · maior carga anterior ' + antes + ' kg' : '') +
        (e.descansoReal != null ? ' · descanso real ' + e.descansoReal + 's' : '') +
        (e.problema ? ' ⚠ ' + esc(e.problema) : '') +
        (e.observacao ? ' · “' + esc(e.observacao) + '”' : ''); }).join('<br>') +
      '</span><br><button type="button" class="btn danger" data-del-hist="' + i + '">Apagar esta sessão</button></div>';
  }).join('') : '<p class="muted">Nenhuma sessão ainda.</p>';
  document.querySelectorAll('[data-del-hist]').forEach(b => b.addEventListener('click', async () => {
    if (await confirmDialog('Apagar sessão?', 'Apagar esta sessão do histórico? Não tem desfazer.', 'Apagar', true)) {
      state.history.splice(Number(b.dataset.delHist), 1); save(); renderAll();
    }
  }));
  const pesos = Object.entries(state.weights).sort().reverse();
  $('weight-list').innerHTML = pesos.length
    ? pesos.map(([d, p]) => '<div class="history-item">' + esc(d) + ' — <strong>' + esc(p) + ' kg</strong> ' +
        '<button type="button" class="icon-btn" data-del-weight="' + esc(d) + '" aria-label="Apagar peso de ' + esc(d) + '">✕</button></div>').join('')
    : '<p class="muted">Nenhum peso registrado.</p>';
  document.querySelectorAll('[data-del-weight]').forEach(b => b.addEventListener('click', async () => {
    if (await confirmDialog('Apagar peso?', 'Apagar o peso de ' + b.dataset.delWeight + '?', 'Apagar', true)) {
      delete state.weights[b.dataset.delWeight]; save(); renderAll();
    }
  }));
}

let profileDirty = false;
function renderProfile() {
  if (profileDirty) return; // edição não salva não some ao salvar água/peso/treino
  $('perfil-altura').value = state.profile.altura;
  $('perfil-peso').value = state.profile.peso;
  $('perfil-idade').value = state.profile.idade;
  $('perfil-agua-meta').value = state.profile.aguaMeta;
  const v = T.imc(state.profile.peso, state.profile.altura);
  $('perfil-imc').textContent = (v ? 'IMC: ' + v + ' (referência, sem classificação). ' : '') + 'Meta de água: ' + (state.profile.aguaMeta || 2800) + ' ml/dia.';
}
function renderAll() { renderHoje(); renderGoals(); renderWorkouts(); renderHistory(); renderProfile(); }

document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.tabs button').forEach(x => {
    x.classList.toggle('active', x === b);
    x.setAttribute('aria-selected', String(x === b));
  });
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('hidden', v.id !== 'view-' + b.dataset.view));
}));
document.querySelectorAll('[data-agua]').forEach(b => b.addEventListener('click', () => {
  state.water[today()] = Math.max(0, (state.water[today()] || 0) + Number(b.dataset.agua));
  save(); renderHoje(); renderHistory();
}));
$('agua-add').addEventListener('click', () => {
  const v = Math.round(Number($('agua-input').value));
  if (!v || v < -10000 || v > 10000) { noticeDialog('Água inválida', 'Informe a água em ml (ex.: 500). Para corrigir um lançamento errado, use negativo (ex.: -500).', '!'); return; }
  state.water[today()] = Math.max(0, (state.water[today()] || 0) + v);
  $('agua-input').value = ''; save(); renderHoje();
});
$('peso-save').addEventListener('click', () => {
  const v = Number(String($('peso-input').value).replace(',', '.'));
  if (!v || v < 20 || v > 400) { noticeDialog('Peso inválido', 'Informe um peso válido em kg.', '!'); return; }
  state.weights[today()] = v; state.profile.peso = v;
  $('peso-input').value = ''; save(); renderAll();
});
$('new-workout').addEventListener('click', () => {
  const nome = $('new-workout-name').value.trim().slice(0, 80) || 'Meu treino';
  state.workouts.push({ id: 'w-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8), nome, objetivo: 'proprio',
    exercises: [{ nome: 'Novo exercício', series: 3, reps: '10', carga: '', descanso: 60 }] });
  $('new-workout-name').value = ''; save(); renderAll();
});
$('perfil-save').addEventListener('click', () => {
  let altura = Number(String($('perfil-altura').value).replace(',', '.')) || '';
  if (altura > 3) altura = altura / 100; // digitou em cm (ex.: 164)
  const peso = Number(String($('perfil-peso').value).replace(',', '.')) || '';
  const idadeRaw = Number($('perfil-idade').value);
  const idade = idadeRaw ? Math.round(idadeRaw) : '';
  const aguaMeta = $('perfil-agua-meta').value === '' ? 2800 : Number($('perfil-agua-meta').value);
  if ((altura && (altura < 0.5 || altura > 2.6)) || (peso && (peso < 20 || peso > 400)) ||
      (idade && (idade < 5 || idade > 120)) || !(aguaMeta >= 500 && aguaMeta <= 10000)) {
    noticeDialog('Confira o perfil', 'Confira altura, peso, idade e meta de água (500 a 10000 ml): algum valor parece errado.', '!'); return;
  }
  state.profile = { altura, peso, idade, aguaMeta };
  if (peso) state.weights[today()] = peso; // peso do perfil também é o registro de hoje
  profileDirty = false;
  save(); renderAll(); noticeDialog('Perfil salvo', 'Perfil salvo neste aparelho.');
});
$('cor-input').addEventListener('input', e => { state.color = e.target.value; applyAppearance(); save(); });
$('cor-reset').addEventListener('click', () => { state.color = '#15803d'; applyAppearance(); save(); });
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

['perfil-altura', 'perfil-peso', 'perfil-idade', 'perfil-agua-meta'].forEach(id =>
  $(id).addEventListener('input', () => { profileDirty = true; }));

// Cordova pronto ou app retomado: reaplica cor/modo nas barras do sistema
// (o Cordova pode restaurar as cores dele ao retomar).
if (document.addEventListener) {
  document.addEventListener('deviceready', applyAppearance, false);
  document.addEventListener('resume', applyAppearance, false);
}
renderSwatches();
applyAppearance();
renderAll();
session = loadSession(); // treino em andamento sobrevive a fechar o app
if (session) renderSession();
