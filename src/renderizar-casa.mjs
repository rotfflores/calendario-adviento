// =====================================================================
//  Genera las imágenes de la casita 3D (media/casa/) a partir de src/casa3d.js.
//  Uso:      node src/renderizar-casa.mjs                 (calidad final)
//            node src/renderizar-casa.mjs --borrador      (rápido, para probar)
//            node src/renderizar-casa.mjs --tema noche --capa fondo
//  Necesita: Node 22 o más, ffmpeg, Microsoft Edge o Chrome, y los paquetes
//            three y esbuild (npm i three@0.187 esbuild en cualquier carpeta;
//            indica esa carpeta node_modules en la variable THREE_MODULES).
// =====================================================================
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opcion = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : null; };
const borrador = args.includes('--borrador');
const temas = opcion('tema') ? [opcion('tema')] : ['noche', 'dia'];
const capas = opcion('capa') ? [opcion('capa')] : ['fondo', 'cajones', 'adornos'];
const escala = Number(opcion('escala') || (borrador ? 0.75 : 1.2));
const muestras = Number(opcion('muestras') || (borrador ? 24 : 256));
const tmp = process.env.CASA_TMP || path.join(os.tmpdir(), 'casa3d');
const salida = opcion('salida') || path.join(raiz, 'media', 'casa');
fs.mkdirSync(tmp, { recursive: true });

const modulos = process.env.THREE_MODULES || path.join(raiz, 'node_modules');
const esbuild = process.env.ESBUILD || path.join(modulos, '@esbuild', 'win32-x64', 'esbuild.exe');
if (!fs.existsSync(path.join(modulos, 'three'))) throw new Error(`No encuentro three en ${modulos}. Define THREE_MODULES.`);
execFileSync(esbuild, [path.join(raiz, 'src', 'casa3d.js'), '--bundle', '--format=iife', '--global-name=Casa3D', '--target=es2022', `--outfile=${path.join(tmp, 'casa3d.js')}`, '--log-level=warning'], { env: { ...process.env, NODE_PATH: modulos }, stdio: 'inherit' });
const pagina = path.join(tmp, 'render.html');
fs.writeFileSync(pagina, '<!doctype html><meta charset="utf-8"><body style="margin:0"><script src="casa3d.js"></script>');

const navegador = process.env.NAVEGADOR || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'
].find((p) => fs.existsSync(p));
const proceso = spawn(navegador, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${path.join(tmp, 'perfil')}`, '--no-first-run', '--no-default-browser-check',
  '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--disable-gpu-watchdog', '--allow-file-access-from-files', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const direccion = await new Promise((ok, mal) => {
  let texto = '';
  const reloj = setTimeout(() => mal(new Error(`El navegador no respondió:\n${texto}`)), 30000);
  proceso.stderr.on('data', (d) => { texto += d; const m = texto.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(reloj); ok(m[1]); } });
});

const ws = new WebSocket(direccion);
await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
let id = 0; const espera = new Map(); let sesion = null;
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && espera.has(m.id)) { const { ok, mal } = espera.get(m.id); espera.delete(m.id); m.error ? mal(new Error(m.error.message)) : ok(m.result); }
  else if (m.method === 'Runtime.consoleAPICalled') console.log('  [página]', m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 600));
  else if (m.method === 'Runtime.exceptionThrown') console.log('  [error]', m.params.exceptionDetails.exception?.description?.slice(0, 900));
};
const enviar = (method, params = {}) => new Promise((ok, mal) => { const n = ++id; espera.set(n, { ok, mal }); ws.send(JSON.stringify({ id: n, method, params, ...(sesion ? { sessionId: sesion } : {}) })); });
const evaluar = async (expression) => {
  const r = await enviar('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};

try {
  const { targetId } = await enviar('Target.createTarget', { url: 'about:blank' });
  sesion = (await enviar('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await enviar('Runtime.enable'); await enviar('Page.enable');
  await enviar('Page.navigate', { url: pathToFileURL(pagina).href });
  for (let i = 0; i < 100 && (await evaluar('typeof Casa3D')) !== 'object'; i++) await new Promise((r) => setTimeout(r, 150));
  console.log('Tarjeta gráfica:', JSON.stringify(await evaluar('Casa3D.informacion()')));
  fs.mkdirSync(salida, { recursive: true });
  const datos = {};
  for (const tema of temas) for (const capa of capas) {
    const t0 = Date.now();
    const r = await evaluar(`Casa3D.renderizar(${JSON.stringify({ tema, capa, muestras, escala, sombras: borrador ? 2048 : 3072 })})`);
    const png = path.join(tmp, `${tema}-${capa}.png`);
    fs.writeFileSync(png, Buffer.from(r.png.split(',')[1], 'base64'));
    const webp = path.join(salida, `${tema}-${capa}.webp`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-quality', '90', '-compression_level', '6', webp]);
    datos[tema] = r.datos;
    console.log(`${tema}-${capa}: ${r.ancho}×${r.alto} en ${((Date.now() - t0) / 1000).toFixed(1)} s → ${(fs.statSync(webp).size / 1024).toFixed(0)} KB`);
  }
  // posiciones de focos, velas, faroles e iniciales (iguales de día y de noche)
  const d = Object.values(datos)[0];
  fs.writeFileSync(path.join(salida, 'casa-datos.js'), `// Generado por src/renderizar-casa.mjs (no editar a mano)\nwindow.CASA_DATOS = ${JSON.stringify(d)};\n`);
  // vista previa: las tres capas juntas sobre un azul de noche, para revisarlas de un vistazo
  for (const tema of temas) {
    const f = (c) => path.join(tmp, `${tema}-${c}.png`);
    if (!['fondo', 'cajones', 'adornos'].every((c) => fs.existsSync(f(c)))) continue;
    const W = Math.round(1520 * escala), H = Math.round(1710 * escala), x = Math.round((60 + 260) * escala), y = Math.round((150 - 20) * escala);
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `color=c=${tema === 'noche' ? '0x16266b' : '0xc9ddea'}:s=${W}x${H}`, '-i', f('fondo'), '-i', f('cajones'), '-i', f('adornos'),
        '-filter_complex', `[0][1]overlay=0:0:format=auto[a];[a][2]overlay=${x}:${y}:format=auto[b];[b][3]overlay=0:0:format=auto`, '-frames:v', '1', path.join(tmp, `vista-${tema}.png`)]);
      console.log('Vista previa:', path.join(tmp, `vista-${tema}.png`));
    } catch (e) { console.log('No pude armar la vista previa:', e.message.slice(0, 200)); }
  }
} finally {
  try { sesion = null; await enviar('Browser.close'); } catch { /* ya cerrado */ }
  setTimeout(() => proceso.kill(), 1500);
}
