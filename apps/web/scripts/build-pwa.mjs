// Exporta apps/mobile para a web e monta o PWA em public/ e em src/app/app.html/html.ts. O resultado vai no commit:
// assim o deploy de apps/web não depende de ter o app móvel instalado na nuvem.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = fileURLToPath(new URL('..', import.meta.url));
const mobile = join(web, '../mobile');
const target = join(web, 'public');
if (!existsSync(join(mobile, 'node_modules'))) throw new Error('rode "npm install" em apps/mobile antes');

const out = mkdtempSync(join(tmpdir(), 'curtefoz-pwa-'));
try {
  execFileSync('npx', ['expo', 'export', '-p', 'web', '--clear', '--output-dir', out], {
    cwd: mobile, stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, EXPO_PUBLIC_API_URL: '/' },
  });

  const files = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));

  // O Amplify não envia pastas chamadas node_modules, e o Expo põe as fontes em uma.
  renameSync(join(out, 'assets/node_modules'), join(out, 'assets/vendor'));
  for (const file of files(join(out, '_expo')).filter((f) => f.endsWith('.js'))) {
    writeFileSync(file, readFileSync(file, 'utf8').replaceAll('/assets/node_modules/', '/assets/vendor/'));
  }
  // O app só usa um conjunto de ícones; os outros somam 4 MB.
  for (const file of files(join(out, 'assets/vendor/@expo/vector-icons'))) {
    if (file.endsWith('.ttf') && !file.includes('MaterialCommunityIcons')) rmSync(file);
  }

  const scripts = readFileSync(join(out, 'index.html'), 'utf8').match(/<script src="[^"]+" defer><\/script>/g);
  if (!scripts?.length) throw new Error('o Expo mudou o index.html: nenhum script encontrado');

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Curte Foz</title>
<meta name="description" content="Atrativos, restaurantes, hotéis, guias e motoristas em Foz do Iguaçu.">
<meta name="theme-color" content="#07472D">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/pwa/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="/pwa/icon-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Curte Foz">
<style>
html,body{height:100%}
body{margin:0;overflow:hidden;background:#E3F2EA;-webkit-tap-highlight-color:transparent;overscroll-behavior:none}
#root{display:flex;height:100%;flex:1}
@supports(height:100dvh){#root{height:100dvh}}
</style>
<script>
(function(){var e=new URLSearchParams(location.search).get('erro');if(e){window.loginError=e;history.replaceState(null,'',location.pathname)}})();
addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.installEvent=e;dispatchEvent(new Event('installready'))});
if('serviceWorker'in navigator)addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(e){console.error('PWA sem modo offline',e)})});
</script>
</head>
<body>
<noscript>Ative o JavaScript para usar o Curte Foz.</noscript>
<div id="root"></div>
${scripts.join('\n')}
</body>
</html>
`;

  const manifest = {
    id: '/', name: 'Curte Foz', short_name: 'Curte Foz', lang: 'pt-BR',
    description: 'Atrativos, restaurantes, hotéis, guias e motoristas em Foz do Iguaçu.',
    start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait',
    background_color: '#FFFFFF', theme_color: '#07472D', categories: ['travel'],
    icons: [
      { src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/pwa/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Montar roteiro', url: '/roteiro', icons: [{ src: '/pwa/icon-192.png', sizes: '192x192' }] },
      { name: 'Explorar', url: '/explorar', icons: [{ src: '/pwa/icon-192.png', sizes: '192x192' }] },
    ],
  };

  const urls = (dir) => files(join(out, dir)).map((f) => `/${relative(out, f).split(sep).join('/')}`);
  const shell = ['/app.html', ...urls('_expo'), ...urls('assets').filter((u) => u.endsWith('.ttf') || u.includes('/hero-cataratas.') || u.includes('back-icon'))].sort();
  const worker = readFileSync(join(web, 'pwa/sw.js'), 'utf8');
  const hash = createHash('sha256').update(html).update(worker);
  for (const u of shell.filter((u) => u !== '/app.html')) hash.update(u).update(readFileSync(join(out, u)));
  // encodeURI: nomes como back-icon@2x viram o mesmo endereço que o navegador pede.
  const sw = worker.replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__SHELL__', JSON.stringify(shell.map(encodeURI), null, 2));

  for (const dir of ['_expo', 'assets']) {
    rmSync(join(target, dir), { recursive: true, force: true });
    cpSync(join(out, dir), join(target, dir), { recursive: true });
  }
  writeFileSync(join(web, 'src/app/app.html/html.ts'), `// Gerado por scripts/build-pwa.mjs.\nexport default ${JSON.stringify(html)};\n`);
  writeFileSync(join(target, 'sw.js'), sw);
  writeFileSync(join(target, 'manifest.webmanifest'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`PWA pronto em public/ (${shell.length} arquivos para uso offline)`);
} finally {
  rmSync(out, { recursive: true, force: true });
}
