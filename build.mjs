// Statischer Site-Generator für „BlutdruckHelfer“ – ohne Laufzeit-Abhängigkeiten.
// Aufgaben: Partials einsetzen, Fachbegriff-Tooltips & Quellen-Badges aus JSON erzeugen,
// Freigabe-Markierungen sammeln (REVIEW-FREIGABE.md), Assets/Fonts kopieren, Tailwind bauen.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const SRC = join(root, 'src');
const OUT = root;

const glossary = JSON.parse(readFileSync(join(SRC, 'data/glossary.json'), 'utf8')).terms;
const sourcesData = JSON.parse(readFileSync(join(SRC, 'data/sources.json'), 'utf8'));
const sources = Object.fromEntries(sourcesData.sources.map((s) => [s.id, s]));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const reviews = [];
const errors = [];
let ttCounter = 0;

const extIcon = '<svg aria-hidden="true" viewBox="0 0 20 20" class="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 10h9M9 5l5 5-5 5"/></svg>';

function badge(id) {
  const s = sources[id];
  if (!s) { errors.push(`Unbekannte Quelle: ${id}`); return `<span class="placeholder">[PLATZHALTER: Verifizierte Leitlinien-Quelle &amp; echte URL einfügen – „${esc(id)}“]</span>`; }
  const check = s.status === 'check' ? ' <span class="url-check">[URL-Check erforderlich]</span>' : '';
  return `<a class="src-badge" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.org)} – ${esc(s.title)}">${extIcon}<span>Quelle: ${esc(s.badge)}&nbsp;↗</span><span class="sr-only"> (externer Link, öffnet in neuem Tab)</span></a>${check}`;
}
const badgeRow = (ids) => `<span class="src-row">${ids.split(',').map((i) => badge(i.trim())).join('')}</span>`;

function term(key, label, page) {
  const g = glossary[key];
  if (!g) { errors.push(`Unbekannter Begriff: ${key} (${page})`); return label || key; }
  const id = `tt-${++ttCounter}`;
  const text = label || g.term;
  return `<span class="term"><button type="button" class="term-btn" aria-expanded="false" aria-controls="${id}" aria-describedby="${id}">${esc(text)}<span class="term-i" aria-hidden="true">ⓘ</span></button><span class="term-pop" id="${id}"><strong>${esc(g.term)}:</strong> ${esc(g.def)} <a class="term-more" href="glossar.html#g-${key}">Im Glossar ansehen</a></span></span>`;
}

function review(text, page) {
  reviews.push({ page, text });
  return `<span class="review-flag" role="note"><svg aria-hidden="true" viewBox="0 0 20 20" class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 2v6m0 4h.01M3 17h14L10 3 3 17z"/></svg><span><strong>Ärztliche Freigabe erforderlich:</strong> ${text}</span></span>`;
}

function glossaryList() {
  const entries = Object.entries(glossary).sort((a, b) => a[1].term.localeCompare(b[1].term, 'de'));
  let letter = '';
  let html = '';
  const letters = [];
  for (const [key, g] of entries) {
    const L = g.term[0].toUpperCase();
    if (L !== letter) {
      if (letter) html += '</dl></section>';
      letter = L; letters.push(L);
      html += `<section aria-labelledby="gl-${L}" class="mt-10"><h3 id="gl-${L}" class="glossary-letter">${L}</h3><dl class="mt-4 space-y-4">`;
    }
    html += `<div id="g-${key}" class="card scroll-mt-32 p-5 sm:p-6"><dt class="font-serif text-xl font-semibold text-navy">${esc(g.term)}</dt><dd class="mt-2">${esc(g.def)}${g.review ? review(esc(g.review), 'glossar.html') : ''}<span class="src-row">${g.src.map(badge).join('')}</span></dd></div>`;
  }
  html += '</dl></section>';
  const nav = `<nav aria-label="Glossar nach Anfangsbuchstaben" class="flex flex-wrap gap-2">${letters.map((L) => `<a class="letter-chip" href="#gl-${L}">${L}</a>`).join('')}</nav>`;
  return nav + html;
}

function sourcesList() {
  const groups = {};
  for (const s of sourcesData.sources) (groups[s.group] ??= []).push(s);
  const label = { verified: 'Link geprüft', domain: 'Haupt-Domain', check: 'URL-Check erforderlich' };
  return Object.entries(groups).map(([g, list]) => `<section class="mt-10" aria-labelledby="src-${g}"><h3 id="src-${g}" class="font-serif text-2xl font-semibold text-navy">${esc(g)}</h3><ul class="mt-4 space-y-4" role="list">${list.map((s) => `<li id="q-${s.id}" class="card p-5 sm:p-6"><p class="text-sm font-bold uppercase tracking-wide text-sage-700">${esc(s.org)}</p><p class="mt-1">${esc(s.title)}</p><p class="mt-3 flex flex-wrap items-center gap-3"><a class="link break-all" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.url)}<span class="sr-only"> (externer Link, öffnet in neuem Tab)</span></a><span class="status-chip status-${s.status}">${label[s.status]}</span></p></li>`).join('')}</ul></section>`).join('') + `<p class="mt-8 text-base text-ink-soft">Links zuletzt geprüft am ${new Date(sourcesData.lastChecked).toLocaleDateString('de-DE')}.</p>`;
}

function render(file) {
  const page = file;
  let html = readFileSync(join(SRC, 'pages', file), 'utf8');
  const metaMatch = html.match(/<!--\s*@meta\s*(\{[\s\S]*?\})\s*-->/);
  const meta = metaMatch ? JSON.parse(metaMatch[1]) : {};
  html = html.replace(metaMatch?.[0] ?? '', '');

  html = html.replace(/<!--\s*@include\s+([\w-]+)\s*-->/g, (_, name) => readFileSync(join(SRC, 'partials', `${name}.html`), 'utf8'));
  html = html.replaceAll('{{title}}', esc(meta.title ?? 'BlutdruckHelfer'))
             .replaceAll('{{description}}', esc(meta.description ?? ''))
             .replaceAll('{{year}}', String(new Date().getFullYear()));
  if (meta.nav) html = html.replace(new RegExp(`data-nav="${meta.nav}"`, 'g'), `data-nav="${meta.nav}" aria-current="page"`);

  html = html.replace(/\[\[glossary\]\]/g, glossaryList);
  html = html.replace(/\[\[sources\]\]/g, sourcesList);
  html = html.replace(/\[\[term:([\w-]+)(?:\|([^\]]+))?\]\]/g, (_, k, l) => term(k, l, page));
  html = html.replace(/\[\[src:([\w,\s-]+)\]\]/g, (_, ids) => badgeRow(ids));
  html = html.replace(/\[\[review:([^\]]+)\]\]/g, (_, t) => review(t, page));
  html = html.replace(/\[\[placeholder:([^\]]+)\]\]/g, (_, t) => `<span class="placeholder">[PLATZHALTER: ${t}]</span>`);

  const leftover = html.match(/\[\[[^\]]*\]\]/g);
  if (leftover) errors.push(`Nicht ersetzte Marker in ${page}: ${leftover.join(', ')}`);
  return html;
}

// ---- Build (direkt ins Repo-Root für GitHub Pages auf main/) ----
const assetsOut = join(OUT, 'assets');
if (existsSync(assetsOut)) rmSync(assetsOut, { recursive: true });
mkdirSync(join(assetsOut, 'img'), { recursive: true });
mkdirSync(join(assetsOut, 'fonts'), { recursive: true });
mkdirSync(join(assetsOut, 'js'), { recursive: true });
writeFileSync(join(OUT, '.nojekyll'), '');

for (const f of readdirSync(join(SRC, 'pages')).filter((f) => f.endsWith('.html'))) {
  writeFileSync(join(OUT, f), render(f));
}
for (const f of readdirSync(join(SRC, 'assets/img'))) copyFileSync(join(SRC, 'assets/img', f), join(OUT, 'assets/img', f));
for (const f of readdirSync(join(SRC, 'js'))) copyFileSync(join(SRC, 'js', f), join(OUT, 'assets/js', f));

const fonts = [
  ['@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2', 'atkinson-400.woff2'],
  ['@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2', 'atkinson-700.woff2'],
  ['@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-italic.woff2', 'atkinson-400-italic.woff2'],
  ['@fontsource/source-serif-4/files/source-serif-4-latin-600-normal.woff2', 'source-serif-600.woff2'],
  ['@fontsource/source-serif-4/files/source-serif-4-latin-700-normal.woff2', 'source-serif-700.woff2'],
];
for (const [from, to] of fonts) copyFileSync(join(root, 'node_modules', from), join(OUT, 'assets/fonts', to));

execSync(`npx tailwindcss -i ${join(SRC, 'css/input.css')} -o ${join(OUT, 'assets/site.css')} --minify`, { stdio: 'inherit', cwd: root });

// Freigabe-Liste für das medizinische Review
const md = ['# Ärztliche Freigabe vor Live-Schaltung', '', '_Automatisch erzeugt von `build.mjs` – nicht manuell bearbeiten._', '', 'Jede Zeile entspricht einer auf der Website sichtbar markierten Stelle („Ärztliche Freigabe erforderlich“).', '', '| # | Seite | Prüfauftrag | Freigegeben von / Datum |', '|---|---|---|---|',
  ...reviews.map((r, i) => `| ${i + 1} | ${r.page} | ${r.text.replace(/<[^>]+>/g, '').replace(/\|/g, '/')} | |`),
  '', `Quellen mit Status „URL-Check erforderlich“: ${sourcesData.sources.filter((s) => s.status === 'check').map((s) => s.url).join(', ') || '–'}`, ''];
writeFileSync(join(root, 'REVIEW-FREIGABE.md'), md.join('\n'));

if (errors.length) { console.error('\nBuild-Warnungen:\n- ' + errors.join('\n- ')); process.exitCode = 1; }
console.log(`✓ Build fertig: ${readdirSync(OUT).filter((f) => f.endsWith('.html')).length} Seiten, ${ttCounter} Fachbegriff-Tooltips, ${reviews.length} Freigabe-Markierungen.`);
