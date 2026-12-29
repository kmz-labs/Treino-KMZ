import { readFileSync, existsSync } from 'node:fs';
const need = ['www/index.html', 'www/css/app.css', 'www/js/data.js', 'www/js/app.js',
  'www/icon.svg', 'res/android/icon.svg', 'config.xml', 'package.json', 'LICENSE', 'README.md'];
for (const f of need) if (!existsSync(f)) { console.error('faltando:', f); process.exit(1); }
const config = readFileSync('config.xml', 'utf8');
for (const s of ['com.kmz.treino', '<name>Treino KMZ</name>', 'icon-192-xxxhdpi'])
  if (!config.includes(s)) { console.error('config.xml sem:', s); process.exit(1); }
if (/cordova-plugin-splashscreen/i.test(config)) { console.error('plugin splash proibido'); process.exit(1); }
const html = readFileSync('www/index.html', 'utf8');
const pkgEarly = JSON.parse(readFileSync('package.json', 'utf8'));
for (const s of ['Treino KMZ', 'Créditos', 'Kauã Mazur dos Reis', '© 2026', 'Todos os direitos reservados',
  'Versão ' + pkgEarly.version, 'data-view="creditos"', 'id="modal-backdrop"', 'role="alertdialog"',
  'kmzsuportt1@gmail.com', 'type="color"', 'data-mode="escuro"', 'data-mode="sistema"', 'id="swatches"'])
  if (!html.includes(s)) { console.error('index.html sem:', s); process.exit(1); }
if (/https?:\/\//.test(html.replace('www.w3.org', ''))) { console.error('URL externa no HTML (app offline)'); process.exit(1); }
for (const f of ['www/js/app.js', 'www/js/data.js', 'www/css/app.css'])
  if (/https?:\/\//.test(readFileSync(f, 'utf8'))) { console.error('URL externa em', f, '(app offline)'); process.exit(1); }
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const cfgVersion = /<widget[^>]*\bversion="([^"]+)"/.exec(config)?.[1];
if (cfgVersion !== pkg.version) { console.error('versão config.xml', cfgVersion, '!= package.json', pkg.version); process.exit(1); }
for (const s of ['AndroidWindowSplashScreenBackground', 'AndroidWindowSplashScreenAnimatedIcon', 'SplashScreenDelay'])
  if (!config.includes(s)) { console.error('config.xml sem splash:', s); process.exit(1); }
const icon = readFileSync('www/icon.svg', 'utf8');
if (!icon.includes('viewBox="0 0 512 512"')) { console.error('icon.svg sem viewBox 512'); process.exit(1); }
if (icon !== readFileSync('res/android/icon.svg', 'utf8')) { console.error('ícones www e res divergem'); process.exit(1); }
const css = readFileSync('www/css/app.css', 'utf8');
if (!css.includes('[data-theme="escuro"]')) { console.error('css sem tema escuro'); process.exit(1); }
const app = readFileSync('www/js/app.js', 'utf8');
if (/\b(alert|confirm|prompt)\s*\(/.test(app)) { console.error('app.js com diálogo nativo'); process.exit(1); }
for (const s of ['applyAppearance', 'normalizeState', 'localDateKey', 'collectSessionInputs', 'confirmDialog', 'noticeDialog'])
  if (!app.includes(s)) { console.error('app.js sem:', s); process.exit(1); }
console.log('check estático OK');
