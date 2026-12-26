// Junta data/ajustes.json + data/notas/*.json en data/notas.json (lo que lee la revista).
// Se ejecuta solo en Cloudflare antes de publicar.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'data', 'notas');
const ajustes = JSON.parse(fs.readFileSync(path.join(root, 'data', 'ajustes.json'), 'utf8'));
// Las notas pueden estar sueltas o dentro de carpetas (data/notas/<carpeta>/<nota>.json).
function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).reduce((acc, e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) return acc.concat(walk(p));
    return e.isFile() && e.name.endsWith('.json') ? acc.concat([p]) : acc;
  }, []);
}
const articles = fs.existsSync(dir) ? walk(dir).map(f => {
  try { const a = JSON.parse(fs.readFileSync(f, 'utf8')); a.id = path.basename(f).replace(/\.json$/, ''); return a; }
  catch (e) { console.warn('Nota con error, se omite:', f, e.message); return null; }
}).filter(Boolean) : [];
articles.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.time || '').localeCompare(String(a.time || '')));
const ldir = path.join(root, 'data', 'links');
if (fs.existsSync(ldir)) {
  ajustes.links = fs.readdirSync(ldir).filter(f => f.endsWith('.json')).map(f => {
    try { return JSON.parse(fs.readFileSync(path.join(ldir, f), 'utf8')); } catch (e) { console.warn('Link con error, se omite:', f); return null; }
  }).filter(l => l && l.name && l.url).sort((a, b) => String(a.name).localeCompare(String(b.name), 'es'));
}
// Datos por día: cada archivo de data/dias es una "carpeta" de un día (se muestra solo cuando le toca).
const ddir = path.join(root, 'data', 'dias');
const datosDias = fs.existsSync(ddir) ? fs.readdirSync(ddir).filter(f => f.endsWith('.json')).map(f => {
  try { return JSON.parse(fs.readFileSync(path.join(ddir, f), 'utf8')); }
  catch (e) { console.warn('Día con error, se omite:', f, e.message); return null; }
}).filter(Boolean).sort((a, b) => String(a.fecha || '').localeCompare(String(b.fecha || ''))) : [];
// Anuncios (publicidad): un archivo por anuncio en data/anuncios.
const adir = path.join(root, 'data', 'anuncios');
const anuncios = fs.existsSync(adir) ? fs.readdirSync(adir).filter(f => f.endsWith('.json')).map(f => {
  try { const x = JSON.parse(fs.readFileSync(path.join(adir, f), 'utf8')); x.id = f.replace(/\.json$/, ''); return x; }
  catch (e) { console.warn('Anuncio con error, se omite:', f, e.message); return null; }
}).filter(Boolean) : [];
fs.writeFileSync(path.join(root, 'data', 'notas.json'), JSON.stringify(Object.assign({}, ajustes, { articles, datosDias, anuncios }), null, 2));
console.log('Sweetie: ' + articles.length + ' notas, ' + (ajustes.links || []).length + ' links y ' + datosDias.length + ' días de datos y ' + anuncios.length + ' anuncios combinados en data/notas.json');

// Páginas de vista previa para compartir (X/Twitter, WhatsApp, Facebook...): una por nota, en /n/<nota>.
// Las redes no ejecutan la revista, así que necesitan una página con la imagen y el texto ya escritos.
const siteUrl = String(ajustes.siteUrl || 'https://sweetie.sweetiemagazine-com.workers.dev').replace(/\/+$/, '');
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = u => {
  u = String(u || '').trim(); if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u;
  return siteUrl + '/' + u.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
};
const plain = t => String(t || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\{\{[^}]*\}\}/g, '').replace(/https?:\/\/\S+/g, '').replace(/[#>*_`~]/g, '').replace(/\s+/g, ' ').trim();
const cut = (t, n) => t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '') + '…';
const ndir = path.join(root, 'n');
fs.rmSync(ndir, { recursive: true, force: true });
fs.mkdirSync(ndir, { recursive: true });
const fallbackImg = abs('marca/sweetie-redes-1200x630.png');
let pages = 0;
articles.filter(a => !a.draft).forEach(a => {
  const title = String(a.title || 'Sweetie'), desc = cut(plain(a.dek) || plain(a.body) || 'Revista digital de Julieta Ochoa.', 200);
  const img = abs(a.image) || fallbackImg, url = siteUrl + '/n/' + encodeURIComponent(a.id), to = '/#nota-' + a.id;
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Sweetie</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Sweetie">
<meta property="og:locale" content="es_AR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(img)}">
${a.imageAlt ? '<meta property="og:image:alt" content="' + esc(a.imageAlt) + '">\n' : ''}${a.date ? '<meta property="article:published_time" content="' + esc(String(a.date).slice(0, 10)) + '">\n' : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(img)}">
<script>location.replace(${JSON.stringify(to)});</script>
</head>
<body>
<h1>${esc(title)}</h1>
<p>${esc(desc)}</p>
<p><a href="${esc(to)}">Leer la nota en Sweetie</a></p>
</body>
</html>
`;
  fs.writeFileSync(path.join(ndir, a.id + '.html'), html);
  pages++;
});
console.log('Sweetie: ' + pages + ' páginas de vista previa para compartir en /n/');
