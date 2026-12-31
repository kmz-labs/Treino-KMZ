import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const need = ['www/index.html', 'www/css/app.css', 'www/js/data.js', 'www/js/app.js',
  'www/icon.svg', 'res/android/icon.svg', 'res/android/icon-data.json', 'res/android/icon_round.xml', 'res/android/icon_kmz.xml',
  'config.xml', 'package.json', 'LICENSE', 'README.md',
  'plugins/kmz-system-bars/plugin.xml', 'plugins/kmz-system-bars/package.json',
  'plugins/kmz-system-bars/www/system-bars.js',
  'plugins/kmz-system-bars/src/android/KMZSystemBars.java'];
for (const f of need) if (!existsSync(f)) { console.error('faltando:', f); process.exit(1); }
const config = readFileSync('config.xml', 'utf8');
for (const s of ['com.kmz.treino', '<name>Treino KMZ</name>', 'icon-192-xxxhdpi'])
  if (!config.includes(s)) { console.error('config.xml sem:', s); process.exit(1); }
if (/BackgroundColor/.test(config.replace(/<!--[\s\S]*?-->/g, ''))) { console.error('BackgroundColor fixo volta a pintar as barras'); process.exit(1); }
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
for (const s of ['AndroidWindowSplashScreenAnimatedIcon', 'SplashScreenDelay',
  'AndroidEdgeToEdge', 'com.kmz.systembars', './plugins/kmz-system-bars'])
  if (!config.includes(s)) { console.error('config.xml sem splash:', s); process.exit(1); }
const icon = readFileSync('www/icon.svg', 'utf8');
if (!icon.includes('viewBox="0 0 512 512"')) { console.error('icon.svg sem viewBox 512'); process.exit(1); }
if (icon !== readFileSync('res/android/icon.svg', 'utf8')) { console.error('ícones www e res divergem'); process.exit(1); }
const css = readFileSync('www/css/app.css', 'utf8');
for (const s of ['env(safe-area-inset-top)', 'env(safe-area-inset-bottom)'])
  if (!css.includes(s)) { console.error('css sem safe-area das barras:', s); process.exit(1); }
if (!css.includes('[data-theme="escuro"]')) { console.error('css sem tema escuro'); process.exit(1); }
const app = readFileSync('www/js/app.js', 'utf8');
if (/\b(alert|confirm|prompt)\s*\(/.test(app)) { console.error('app.js com diálogo nativo'); process.exit(1); }
for (const s of ['applyAppearance', 'normalizeState', 'localDateKey', 'collectSessionInputs', 'confirmDialog', 'noticeDialog',
  'KMZSystemBars.setColors', 'statusbar.setBackgroundColor', "'deviceready'", "'resume'"])
  if (!app.includes(s)) { console.error('app.js sem:', s); process.exit(1); }

// Ícone adaptativo/redondo ic_launcher_kmz: materializa os PNGs de icon-data.json em
// res/android/ (o cordova prepare copia daí; sem foreground/background no
// config.xml o Android moderno não gera ícone adaptativo e o launcher
// mostra o legacy mascarado/antigo). Roda no check, antes do prepare.
{
  const data = JSON.parse(readFileSync('res/android/icon-data.json', 'utf8'));
  const dens = [['ldpi',36,81],['mdpi',48,108],['hdpi',72,162],['xhdpi',96,216],['xxhdpi',144,324],['xxxhdpi',192,432]];
  for (const [d, legacy, adapt] of dens) {
    for (const [name, size] of [[`icon-foreground-${adapt}-${d}.png`, adapt],
                                [`icon-background-${adapt}-${d}.png`, adapt],
                                [`icon-round-${legacy}-${d}.png`, legacy]]) {
      if (!data[name]) { console.error('icon-data.json sem', name); process.exit(1); }
      const png = Buffer.from(data[name], 'base64');
      if (png.readUInt32BE(16) !== size || png.readUInt32BE(20) !== size) {
        console.error(name, 'não é', size + 'x' + size); process.exit(1);
      }
      writeFileSync('res/android/' + name, png);
    }
    for (const s of [`foreground="res/android/icon-foreground-${adapt}-${d}.png"`,
                     `background="res/android/icon-background-${adapt}-${d}.png"`,
                     `src="res/android/icon-${legacy}-${d}.png"`,
                     `mipmap-${d}/ic_launcher_kmz.png`,
                     `mipmap-${d}/ic_launcher_kmz_round.png`,
                     `mipmap-${d}-v26/ic_launcher_kmz_foreground.png`,
                     `mipmap-${d}-v26/ic_launcher_kmz_background.png`])
      if (!config.includes(s)) { console.error('config.xml sem icone:', s); process.exit(1); }
  }
  // Nome novo do recurso (0.4.4): manifesto aponta p/ ic_launcher_kmz e
  // nenhum target/referencia volta ao ic_launcher antigo (cache do
  // launcher). Os <icon> do Cordova geram ic_launcher* no prepare, mas o
  // workflow apaga esses arquivos e confere o APK final.
  for (const s of ['android:icon="@mipmap/ic_launcher_kmz"',
                   'android:roundIcon="@mipmap/ic_launcher_kmz_round"',
                   'mipmap-anydpi-v26/ic_launcher_kmz.xml',
                   'mipmap-anydpi-v26/ic_launcher_kmz_round.xml'])
    if (!config.includes(s)) { console.error('config.xml sem ic_launcher_kmz:', s); process.exit(1); }
  const configNoComment = config.replace(/<!--[\s\S]*?-->/g, '');
  for (const s of ['@mipmap/ic_launcher"', '@mipmap/ic_launcher_round"',
                   '@mipmap/ic_launcher_foreground', '@mipmap/ic_launcher_background',
                   '/ic_launcher.png', '/ic_launcher_round.png',
                   '/ic_launcher_foreground.png', '/ic_launcher_background.png',
                   'mipmap-anydpi-v26/ic_launcher.xml',
                   'mipmap-anydpi-v26/ic_launcher_round.xml'])
    if (configNoComment.includes(s)) { console.error('config.xml voltou ao nome antigo:', s); process.exit(1); }
  for (const f of ['res/android/icon_round.xml', 'res/android/icon_kmz.xml']) {
    const xml = readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    for (const s of ['<adaptive-icon', '@mipmap/ic_launcher_kmz_foreground', '@mipmap/ic_launcher_kmz_background'])
      if (!xml.includes(s)) { console.error(f, 'sem', s); process.exit(1); }
    for (const s of ['@mipmap/ic_launcher_foreground', '@mipmap/ic_launcher_background'])
      if (xml.includes(s)) { console.error(f, 'referencia antiga:', s); process.exit(1); }
  }
}

console.log('check estático OK');
