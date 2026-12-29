// Treino KMZ — dados e funções puras (usado no app e nos testes Node).
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TreinoKMZ = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const ex = (nome, series, reps, descanso) => ({ nome, series, reps, carga: '', descanso });
  const GOALS = {
    emagrecer: { label: 'Emagrecer', desc: 'Circuito com descansos curtos e cardio leve no fim.', days: {
      A: [ex('Agachamento livre',3,'12',60),ex('Supino máquina',3,'12',60),ex('Remada baixa',3,'12',60),ex('Desenvolvimento máquina',2,'12',60),ex('Prancha',3,'40s',45),ex('Esteira inclinada',1,'15 min',0)],
      B: [ex('Leg press',3,'12',60),ex('Puxada frente',3,'12',60),ex('Flexão de braço',3,'10',60),ex('Cadeira extensora',2,'12',60),ex('Abdominal supra',3,'15',45),ex('Bike',1,'15 min',0)],
      C: [ex('Afundo alternado',3,'10 cada',60),ex('Crucifixo máquina',3,'12',60),ex('Remada curvada halteres',3,'12',60),ex('Elevação lateral',2,'12',45),ex('Prancha lateral',3,'30s cada',45),ex('Esteira inclinada',1,'15 min',0)],
      D: [ex('Mesa flexora',3,'12',60),ex('Puxada neutra',3,'12',60),ex('Supino inclinado halteres',3,'12',60),ex('Panturrilha em pé',3,'15',45),ex('Abdominal infra',3,'12',45),ex('Bike',1,'15 min',0)] } },
    massa: { label: 'Massa muscular', desc: 'Progressão de carga com volume moderado.', days: {
      A: [ex('Supino reto',4,'8-10',90),ex('Supino inclinado halteres',3,'10',90),ex('Crucifixo máquina',3,'12',60),ex('Tríceps corda',3,'12',60),ex('Tríceps testa',2,'10',60)],
      B: [ex('Puxada frente',4,'8-10',90),ex('Remada curvada',3,'10',90),ex('Remada baixa',3,'12',60),ex('Rosca direta',3,'10',60),ex('Rosca martelo',2,'12',60)],
      C: [ex('Agachamento livre',4,'8-10',120),ex('Leg press',3,'10',90),ex('Cadeira extensora',3,'12',60),ex('Mesa flexora',3,'12',60),ex('Panturrilha em pé',4,'12',60)],
      D: [ex('Desenvolvimento halteres',4,'8-10',90),ex('Elevação lateral',3,'12',60),ex('Crucifixo inverso',3,'12',60),ex('Encolhimento',3,'12',60),ex('Abdominal supra',3,'15',45)] } },
    condicionamento: { label: 'Condicionamento físico', desc: 'Corpo todo, ritmo e resistência.', days: {
      A: [ex('Agachamento goblet',3,'12',60),ex('Flexão de braço',3,'10',60),ex('Remada halteres',3,'12',60),ex('Ponte de glúteo',3,'12',45),ex('Prancha',3,'40s',45)],
      B: [ex('Afundo alternado',3,'10 cada',60),ex('Desenvolvimento halteres',3,'10',60),ex('Puxada frente',3,'12',60),ex('Panturrilha em pé',3,'15',45),ex('Bike',1,'10 min',0)],
      C: [ex('Leg press',3,'12',60),ex('Supino máquina',3,'12',60),ex('Remada baixa',3,'12',60),ex('Abdominal supra',3,'15',45),ex('Esteira',1,'10 min',0)],
      D: [ex('Levantamento terra romeno halteres',3,'10',60),ex('Elevação lateral',3,'12',45),ex('Rosca direta',2,'12',45),ex('Tríceps corda',2,'12',45),ex('Prancha lateral',3,'30s cada',45)] } },
    hipertrofia: { label: 'Hipertrofia', desc: 'Volume alto e descanso controlado.', days: {
      A: [ex('Supino reto',4,'6-8',120),ex('Supino inclinado',4,'8-10',90),ex('Crucifixo máquina',3,'12-15',60),ex('Tríceps corda',4,'10-12',60),ex('Tríceps francês',3,'10-12',60)],
      B: [ex('Barra fixa ou puxada',4,'6-10',120),ex('Remada curvada',4,'8-10',90),ex('Remada unilateral',3,'10-12',60),ex('Rosca direta',4,'8-10',60),ex('Rosca concentrada',3,'10-12',60)],
      C: [ex('Agachamento livre',4,'6-8',150),ex('Leg press',4,'10-12',90),ex('Cadeira extensora',3,'12-15',60),ex('Mesa flexora',4,'10-12',60),ex('Panturrilha sentado',4,'12-15',60)],
      D: [ex('Desenvolvimento barra ou halteres',4,'6-8',120),ex('Elevação lateral',4,'12-15',60),ex('Crucifixo inverso',3,'12-15',60),ex('Encolhimento',3,'10-12',60),ex('Abdominal com carga',3,'12',60)] } }
  };
  function cloneWorkouts(goalKey) {
    if (!Object.prototype.hasOwnProperty.call(GOALS, goalKey)) return [];
    const g = GOALS[goalKey];
    return Object.entries(g.days).map(([day, exercises]) => ({
      id: 'w-' + goalKey + '-' + day, nome: 'Treino ' + day, objetivo: goalKey,
      exercises: exercises.map(e => ({ ...e }))
    }));
  }
  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    const full = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1];
    const n = parseInt(full, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function luminance({ r, g, b }) {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function contrastRatio(hexA, hexB) {
    const a = hexToRgb(hexA), b = hexToRgb(hexB);
    if (!a || !b) return 0;
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }
  const PRESETS = [
    { nome: 'Verde KMZ', cor: '#15803d' }, { nome: 'Azul', cor: '#2563eb' },
    { nome: 'Roxo', cor: '#7c3aed' }, { nome: 'Laranja', cor: '#ea580c' },
    { nome: 'Vermelho', cor: '#dc2626' }, { nome: 'Rosa', cor: '#db2777' },
    { nome: 'Ciano', cor: '#0891b2' }, { nome: 'Âmbar', cor: '#d97706' }
  ];
  const MODES = ['claro', 'escuro', 'sistema'];
  function resolveMode(mode, systemDark) {
    if (mode === 'claro') return 'claro';
    if (mode === 'escuro') return 'escuro';
    return systemDark ? 'escuro' : 'claro';
  }
  const toHex = c => '#' + [c.r, c.g, c.b].map(v =>
    Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (hexA, hexB, amount) => {
    const a = hexToRgb(hexA) || { r: 0, g: 0, b: 0 };
    const b = hexToRgb(hexB) || { r: 0, g: 0, b: 0 };
    return toHex({ r: a.r + (b.r - a.r) * amount,
      g: a.g + (b.g - a.g) * amount, b: a.b + (b.b - a.b) * amount });
  };
  // Cor livre do usuário; texto sobre ela e variante de leitura ajustam
  // para o fundo claro ou escuro, sempre com contraste >= 4.5.
  function themeFor(hex, mode) {
    const rgb = hexToRgb(hex) || { r: 21, g: 128, b: 61 };
    const norm = toHex(rgb);
    const dark = mode === 'escuro';
    const onAccent = contrastRatio(norm, '#ffffff') >= contrastRatio(norm, '#000000') ? '#ffffff' : '#000000';
    // Toda a interface nasce da cor escolhida: fundos, superfícies, texto,
    // bordas e topo são misturas dela com neutros do modo claro/escuro.
    // Assim trocar a cor não deixa restos do verde original em nenhum canto.
    const palette = dark ? {
      bg: mix(norm, '#0c0e12', 0.93), card: mix(norm, '#161a20', 0.92),
      surface: mix(norm, '#20242c', 0.90), input: mix(norm, '#11141a', 0.93),
      text: mix(norm, '#f4f6f8', 0.92), muted: mix(norm, '#aeb6c0', 0.82),
      line: mix(norm, '#313842', 0.75)
    } : {
      bg: mix(norm, '#f2f4f7', 0.94), card: mix(norm, '#ffffff', 0.98),
      surface: mix(norm, '#f6f7f9', 0.94), input: mix(norm, '#ffffff', 0.98),
      text: mix(norm, '#161a20', 0.88), muted: mix(norm, '#525d69', 0.80),
      line: mix(norm, '#d2d9e1', 0.78)
    };
    // Topo/status: versão escura e saturada da cor escolhida, com texto
    // branco legível (>= 4.5) mesmo para cores claras como amarelo.
    let header2 = mix(norm, '#000000', 0.25), guardH = 0;
    while (contrastRatio(header2, '#ffffff') < 4.5 && guardH++ < 40)
      header2 = mix(header2, '#000000', 0.12);
    const header = mix(header2, '#000000', 0.35);
    const bg = palette.surface; // pior superfície real para texto de destaque
    let text = norm, guard = 0;
    const cur = { ...rgb };
    while (contrastRatio(text, bg) < 4.5 && guard++ < 60) {
      if (dark) { // clareia em direção ao branco
        cur.r += (255 - cur.r) * 0.12; cur.g += (255 - cur.g) * 0.12; cur.b += (255 - cur.b) * 0.12;
      } else {
        cur.r *= 0.9; cur.g *= 0.9; cur.b *= 0.9;
      }
      text = toHex(cur);
    }
    return { accent: norm, onAccent, accentText: text,
      header, header2, onHeader: '#ffffff', ...palette };
  }
  // Data local (não UTC): à noite no Brasil o dia não pode virar antes da hora.
  function localDateKey(d) {
    const x = d instanceof Date ? d : new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') +
      '-' + String(x.getDate()).padStart(2, '0');
  }
  function defaultState() {
    return { profile: { altura: '', peso: '', idade: '', aguaMeta: 2800 },
      color: '#15803d', mode: 'sistema', workouts: [], history: [], water: {}, weights: {} };
  }
  // Estado salvo antigo/corrompido nunca pode derrubar o app: sanitiza fundo.
  const isObj = v => !!(v && typeof v === 'object' && !Array.isArray(v));
  const str = (v, max, fb) => (typeof v === 'string' && v.trim()) ? v.slice(0, max) : fb;
  const clampNum = (v, min, max, fb) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
  };
  const dateKeyOk = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
  function cleanExercise(e) {
    if (!isObj(e)) return null;
    return { nome: str(e.nome, 80, 'Exercício'),
      series: Math.round(clampNum(e.series, 1, 50, 3)),
      reps: str(typeof e.reps === 'string' || typeof e.reps === 'number' ? String(e.reps) : '', 20, '10'),
      carga: e.carga === '' || e.carga == null ? '' : clampNum(e.carga, 0, 1000, ''),
      descanso: Math.round(clampNum(e.descanso, 0, 3600, 60)) };
  }
  function cleanSessionExercise(e) {
    if (!isObj(e)) return null;
    const sets = (Array.isArray(e.sets) ? e.sets : []).filter(isObj).slice(0, 100).map(x => ({
      reps: x.reps === '' || x.reps == null ? '' : clampNum(x.reps, 0, 10000, ''),
      carga: x.carga === '' || x.carga == null ? '' : clampNum(x.carga, 0, 1000, ''),
      done: !!x.done }));
    return { nome: str(e.nome, 80, 'Exercício'),
      repsAlvo: str(typeof e.repsAlvo === 'string' || typeof e.repsAlvo === 'number' ? String(e.repsAlvo) : '', 20, ''),
      descansoAlvo: Math.round(clampNum(e.descansoAlvo, 0, 3600, 0)),
      descansoReal: e.descansoReal == null ? null : Math.round(clampNum(e.descansoReal, 0, 3600, 0)),
      problema: typeof e.problema === 'string' ? e.problema.slice(0, 500) : '',
      observacao: typeof e.observacao === 'string' ? e.observacao.slice(0, 500) : '',
      sets };
  }
  function cleanHistoryEntry(h) {
    if (!isObj(h) || !Array.isArray(h.exercises)) return null;
    const exercises = h.exercises.map(cleanSessionExercise).filter(Boolean);
    return { nome: str(h.nome, 80, 'Treino'), data: str(h.data, 20, ''),
      workoutId: str(h.workoutId, 80, ''), objetivo: str(h.objetivo, 40, ''),
      duracaoMin: Math.round(clampNum(h.duracaoMin, 0, 100000, 0)) || '',
      volume: Number.isFinite(Number(h.volume)) && h.volume !== null && h.volume !== '' ? clampNum(h.volume, 0, 1e9, 0) : null,
      exercises };
  }
  // Sessão em andamento restaurada após fechar/kill do app.
  function normalizeSession(raw) {
    if (!isObj(raw) || !Array.isArray(raw.exercises)) return null;
    const exercises = raw.exercises.map(cleanSessionExercise).filter(Boolean);
    if (!exercises.length) return null;
    const startedAt = Number(raw.startedAt);
    return { nome: str(raw.nome, 80, 'Treino'), data: str(raw.data, 20, localDateKey()),
      workoutId: str(raw.workoutId, 80, ''), objetivo: str(raw.objetivo, 40, ''),
      startedAt: Number.isFinite(startedAt) && startedAt > 0 ? startedAt : Date.now(),
      currentEx: Math.round(clampNum(raw.currentEx, 0, exercises.length - 1, 0)),
      exercises };
  }
  function normalizeState(raw) {
    const base = defaultState();
    if (!isObj(raw)) return base;
    const p = isObj(raw.profile) ? raw.profile : {};
    let altura = Number(p.altura);
    if (altura > 3) altura = altura / 100; // salvo em cm
    const profile = {
      altura: altura >= 0.5 && altura <= 2.6 ? altura : '',
      peso: Number(p.peso) >= 20 && Number(p.peso) <= 400 ? Number(p.peso) : '',
      idade: Number(p.idade) >= 5 && Number(p.idade) <= 120 ? Math.round(Number(p.idade)) : '',
      aguaMeta: Number(p.aguaMeta) > 0 ? clampNum(p.aguaMeta, 500, 10000, 2800) : 2800 };
    const water = {}, weights = {};
    if (isObj(raw.water)) for (const [k, v] of Object.entries(raw.water))
      if (dateKeyOk(k) && Number.isFinite(Number(v))) water[k] = clampNum(v, 0, 30000, 0);
    if (isObj(raw.weights)) for (const [k, v] of Object.entries(raw.weights))
      if (dateKeyOk(k) && Number(v) >= 20 && Number(v) <= 400) weights[k] = Number(v);
    const rgb = hexToRgb(raw.color);
    return {
      profile,
      color: rgb ? toHex(rgb) : base.color,
      mode: MODES.includes(raw.mode) ? raw.mode : 'sistema',
      workouts: (Array.isArray(raw.workouts) ? raw.workouts : []).filter(isObj)
        .filter(w => Array.isArray(w.exercises)).slice(0, 200).map((w, i) => ({
          id: str(w.id, 80, 'w-' + i), nome: str(w.nome, 80, 'Treino'),
          objetivo: str(w.objetivo, 40, ''),
          exercises: w.exercises.map(cleanExercise).filter(Boolean).slice(0, 100) })),
      history: (Array.isArray(raw.history) ? raw.history : [])
        .map(cleanHistoryEntry).filter(Boolean).slice(0, 2000),
      water, weights
    };
  }
  function sessionVolume(session) {
    let total = 0;
    for (const e of (session && Array.isArray(session.exercises) ? session.exercises : [])) {
      if (!e || !Array.isArray(e.sets)) continue;
      for (const s of e.sets) {
        if (!s || !s.done) continue;
        const reps = Number(s.reps), carga = Number(s.carga);
        if (Number.isFinite(reps) && Number.isFinite(carga) && reps > 0 && carga > 0)
          total += reps * carga;
      }
    }
    return Math.round(total * 10) / 10;
  }
  function imc(pesoKg, alturaM) {
    const p = Number(pesoKg); let a = Number(alturaM);
    if (a > 3) a = a / 100; // cm
    if (!(p >= 20 && p <= 400) || !(a >= 0.5 && a <= 2.6)) return null;
    return Math.round((p / (a * a)) * 10) / 10;
  }
  function weekSummary(state, todayKey) {
    const end = new Date((todayKey || localDateKey()) + 'T12:00:00');
    const start = new Date(end); start.setDate(end.getDate() - 6);
    const inWeek = k => { const d = new Date(String(k || '') + 'T12:00:00');
      return Number.isFinite(d.getTime()) && d >= start && d <= end; };
    const hist = (state && Array.isArray(state.history) ? state.history : []).filter(h => inWeek(h.data));
    const volume = hist.reduce((n,h)=>n+(h.volume ?? sessionVolume(h)),0);
    const pesos = Object.entries((state&&state.weights)||{}).filter(([k])=>inWeek(k)).sort();
    const aguaHoje = Number(state&&state.water&&state.water[todayKey||localDateKey()])||0;
    return { treinos: hist.length, volume: Math.round(volume*10)/10,
      ultimo: (state&&state.history&&state.history[0])||null, aguaHoje,
      pesoAtual: pesos.length?pesos[pesos.length-1][1]:null,
      pesoVariacao: pesos.length>1?Math.round((pesos[pesos.length-1][1]-pesos[0][1])*10)/10:null };
  }
  return { GOALS, PRESETS, MODES, resolveMode, cloneWorkouts, hexToRgb, contrastRatio, themeFor, localDateKey, defaultState, normalizeState, normalizeSession, sessionVolume, imc, weekSummary };
});
