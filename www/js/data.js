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
    const g = GOALS[goalKey]; if (!g) return [];
    return Object.entries(g.days).map(([day, exercises]) => ({
      id: 'w-' + goalKey + '-' + day, nome: 'Treino ' + day, objetivo: goalKey,
      exercises: exercises.map(e => ({ ...e }))
    }));
  }
  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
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
    { nome: 'Verde KMZ', cor: '#16a34a' }, { nome: 'Azul', cor: '#2563eb' },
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
  // Cor livre do usuário; texto sobre ela e variante de leitura ajustam
  // para o fundo claro ou escuro, sempre com contraste >= 4.5.
  function themeFor(hex, mode) {
    const rgb = hexToRgb(hex) || { r: 22, g: 163, b: 74 };
    const norm = toHex(rgb);
    const onAccent = contrastRatio(norm, '#ffffff') >= contrastRatio(norm, '#111111') ? '#ffffff' : '#111111';
    const bg = mode === 'escuro' ? '#161a17' : '#ffffff';
    let text = norm, guard = 0;
    const cur = { ...rgb };
    while (contrastRatio(text, bg) < 4.5 && guard++ < 60) {
      if (mode === 'escuro') { // clareia em direção ao branco
        cur.r += (255 - cur.r) * 0.12; cur.g += (255 - cur.g) * 0.12; cur.b += (255 - cur.b) * 0.12;
      } else {
        cur.r *= 0.9; cur.g *= 0.9; cur.b *= 0.9;
      }
      text = toHex(cur);
    }
    return { accent: norm, onAccent, accentText: text };
  }
  // Data local (não UTC): à noite no Brasil o dia não pode virar antes da hora.
  function localDateKey(d) {
    const x = d instanceof Date ? d : new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') +
      '-' + String(x.getDate()).padStart(2, '0');
  }
  function defaultState() {
    return { profile: { altura: '', peso: '', idade: '', aguaMeta: 2800 },
      color: '#16a34a', mode: 'sistema', workouts: [], history: [], water: {}, weights: {} };
  }
  // Estado salvo antigo/corrompido nunca pode derrubar o app.
  function normalizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
    const arr = v => Array.isArray(v) ? v : [];
    const profile = { ...base.profile, ...obj(raw.profile) };
    if (!(Number(profile.aguaMeta) > 0)) profile.aguaMeta = 2800;
    return {
      profile,
      color: hexToRgb(raw.color) ? raw.color : base.color,
      mode: MODES.includes(raw.mode) ? raw.mode : 'sistema',
      workouts: arr(raw.workouts).filter(w => w && Array.isArray(w.exercises)),
      history: arr(raw.history).filter(h => h && Array.isArray(h.exercises)),
      water: obj(raw.water), weights: obj(raw.weights)
    };
  }
  function sessionVolume(session) {
    let total = 0;
    for (const e of (session && session.exercises) || [])
      for (const s of e.sets || []) if (s.done) total += (Number(s.reps) || 0) * (Number(s.carga) || 0);
    return total;
  }
  function imc(pesoKg, alturaM) {
    const p = Number(pesoKg), a = Number(alturaM);
    if (!p || !a) return null;
    return Math.round((p / (a * a)) * 10) / 10;
  }
  return { GOALS, PRESETS, MODES, resolveMode, cloneWorkouts, hexToRgb, contrastRatio, themeFor, localDateKey, defaultState, normalizeState, sessionVolume, imc };
});
