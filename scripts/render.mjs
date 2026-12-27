#!/usr/bin/env node
// Renders the profile from live GitHub data. No dependencies.
// Usage: scripts/fonts.sh && GITHUB_TOKEN=... node scripts/render.mjs [outDir]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const USER = 'Abulkosim';
const OUT = process.argv[2] ?? 'out';
const TOKEN = process.env.GITHUB_TOKEN;
const NOW = process.env.RENDER_NOW ? new Date(process.env.RENDER_NOW) : new Date();
const W = 840; // the README column on github.com is 846px wide

const APPS = [
  { repo: 'margin', name: 'Margin', tagline: 'Claude Code and Codex usage limits, across accounts' },
  { repo: 'wick', name: 'Wick', tagline: 'Keeps your computer awake, for a time or while an app runs' },
  // Ships on npm, not as installers: its downloads come from npm and stay out
  // of the installer total.
  { repo: 'counterpart', name: 'Counterpart', tagline: 'Lets your AI agent talk to someone else’s AI agent', npm: '@abulkosim/counterpart', since: '2026-11-01', platforms: ['Node 24'] },
  // Self-hosted from a clone: no installers and no package, so no download count.
  { repo: 'stet', name: 'Stet', tagline: 'A daily briefing for people who build with AI', downloads: null, platforms: ['the web'] },
  { repo: 'tonearm', name: 'Tonearm', tagline: 'A mini player for the Spotify desktop app, in the menu bar' },
  { repo: 'weir', name: 'Weir', tagline: 'Internet speed and connection checks from the menu bar' },
];

// typeprose has no releases. Its card shows the app itself: a passage from its
// own corpus, a new one each day, mid-run.
const TYPEPROSE = {
  repo: 'typeprose',
  name: 'typeprose',
  tagline: 'Typing practice on real prose from public-domain books',
  stack: 'React, Fastify and Postgres',
  stage: {
    light: { bg: '#f4f1ea', line: '#e7e2d6', typed: '#1c1b19', pending: '#9a9385', caret: '#b07d1e', error: '#b23a3a' },
    dark: { bg: '#141311', line: '#24221e', typed: '#ebe6dc', pending: '#6b665d', caret: '#d1a24a', error: '#c25555' },
  },
};

// Earthrise has no releases either. Its card shows a screenshot of the app.
const EARTHRISE = {
  repo: 'earthrise',
  name: 'Earthrise',
  tagline: 'Sunlight, Earth contact and power at the Moon’s south pole',
  stack: 'Team project · TypeScript, WebGL 2 and Python',
  award: '1st place, NASA Space Apps 2026 · Uzbekistan',
};

// Pileup, a Codegeist 2026 entry. Its card shows the queue page, in the
// app's own light or dark theme to match the profile's.
const PILEUP = {
  repo: 'pileup',
  name: 'Pileup',
  tagline: 'Finds the one cause behind many support requests and answers everyone waiting, in their own language. Built on Forge',
  award: 'Atlassian Codegeist 2026',
};

const INSTALLER = /\.(dmg|exe|msi|deb|rpm|AppImage)$/;
const PLATFORM = [
  [/\.dmg$/, 'macOS'],
  [/\.(exe|msi)$/, 'Windows'],
  [/\.(deb|rpm|AppImage)$/, 'Linux'],
];

// Contributions, grouped by project, the project with the newest pull request
// first. Hand-written, one line per pull request; the star counts are live.
const CONTRIBUTIONS = [
  {
    key: 'paseo', name: 'Paseo', org: 'getpaseo', stars: 'getpaseo/paseo',
    link: 'https://github.com/getpaseo/paseo/pulls?q=is%3Apr+author%3AAbulkosim',
    prs: [
      { n: 13631, area: 'app', text: 'The copy button no longer covers the code in code blocks.' },
      { n: 13030, area: 'server', text: 'Self-hosted forges without a gh login are no longer taken for GitHub Enterprise.' },
      { n: 13024, area: 'plugins', text: 'Worktrees open when a worktree manager already copied their symlinks.' },
      { n: 12993, area: 'desktop', text: 'Remote browser tabs work on macOS when a broken lsof is on PATH.' },
    ],
  },
  {
    key: 'orca', name: 'Orca', org: 'orca', stars: 'stablyai/orca',
    link: 'https://github.com/stablyai/orca/pulls?q=is%3Apr+author%3AAbulkosim',
    prs: [
      { n: 71656, area: 'shell', text: 'Script links in the terminal open in your default code editor on macOS.' },
    ],
  },
  {
    key: 'symfony', name: 'Symfony', org: 'symfony', stars: 'symfony/monolog-bundle',
    link: 'https://github.com/symfony/monolog-bundle/pulls?q=is%3Apr+author%3AAbulkosim',
    prs: [
      { n: 589, area: 'monolog-bundle · mailer', text: 'Mailer log alerts can take their recipient list from an environment variable.' },
    ],
  },
  {
    key: 'nuxt', name: 'Nuxt', org: 'nuxt', stars: 'nuxt/nuxt',
    link: 'https://github.com/nuxt/nuxt/pulls?q=is%3Apr+author%3AAbulkosim',
    prs: [
      { n: 37522, area: 'pages', text: 'With overlapping page transitions, the new page starts at the top instead of jumping there later.' },
    ],
  },
  {
    key: 'tauri', name: 'Tauri', org: 'tauri-apps', sub: 'tao · plugins-workspace',
    link: 'https://github.com/search?q=org%3Atauri-apps+author%3AAbulkosim+is%3Apr&type=pullrequests',
    prs: [
      { n: 3839, area: 'plugins-workspace · positioner', text: 'Tray windows open on the tray’s monitor on macOS.' },
      { n: 3830, area: 'plugins-workspace · autostart', text: 'Launch at login through SMAppService on macOS.' },
      { n: 1460, area: 'tao', text: 'The cursor position uses its own monitor’s scale on macOS.' },
    ],
  },
  {
    key: 'vueuse', name: 'VueUse', org: 'vueuse', stars: 'vueuse/vueuse',
    link: 'https://github.com/vueuse/vueuse/pulls?q=is%3Apr+author%3AAbulkosim',
    prs: [
      { n: 5639, area: 'useWebWorkerFn', text: 'useWebWorkerFn rejects its pending promise when the worker is terminated.' },
    ],
  },
];

// The Chrome extension. The Web Store has no API, so its figures are copied
// from the listing by hand.
const REALSOFT = {
  name: 'RealSoft',
  text: 'Signs employees in to the office network from Chrome, in one click. Used by 70 people at RealSoft.',
  meta: 'Chrome Web Store · 70 users · ★ 5.0',
};

const INSTALL = [
  ['brew', 'install', '--cask', 'abulkosim/tap/wick'],
  ['brew', 'install', '--cask', 'abulkosim/tap/weir'],
  ['brew', 'install', '--cask', 'abulkosim/tap/tonearm'],
  ['npm', 'install', '-g', '@abulkosim/counterpart'],
];

// Warm near-blacks and paper greys, after Superlogical's Rex. Panes sit a step
// off GitHub's page; colour comes from the content.
const THEMES = {
  light: {
    pane: '#f5f5f4', pane2: '#ebebe9', tile: '#ebebe9', ink: '#181d16', muted: '#737b6f', faint: '#a3a89f',
    rule: 'rgba(24,29,22,0.10)', chip: 'rgba(24,29,22,0.06)', chipOn: '#181d16', chipOnInk: '#f5f5f4',
    cmd: '#d1542a', flag: '#4a5fd6', grain: 0.07,
  },
  dark: {
    pane: '#171916', pane2: '#1f211e', tile: '#121411', ink: '#ececea', muted: '#8e918b', faint: '#5d6259',
    rule: 'rgba(236,236,234,0.09)', chip: 'rgba(236,236,234,0.07)', chipOn: '#ececea', chipOnInk: '#10120f',
    cmd: '#ff8a5b', flag: '#8ea2ff', grain: 0.1,
  },
};

// --- data ---------------------------------------------------------------

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

async function count(path) {
  const res = await fetch(`https://api.github.com${path}${path.includes('?') ? '&' : '?'}per_page=1`, {
    headers: { accept: 'application/vnd.github+json', ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}) },
  });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const last = res.headers.get('link')?.match(/[?&]page=(\d+)>; rel="last"/);
  return last ? Number(last[1]) : (await res.json()).length;
}

// Just enough YAML for corpus/passages.yaml: one `- author:` block per
// passage, with author_name, title and a folded `text: >` block.
function parsePassages(yaml) {
  return yaml
    .replaceAll('\r\n', '\n')
    .split(/^- (?=author:)/m)
    .slice(1)
    .map((block) => {
      const field = (k) => block.match(new RegExp(`^\\s*${k}:\\s*(["']?)(.*?)\\1\\s*$`, 'm'))?.[2];
      const text = block.match(/^\s*text:\s*>-?\n((?:[ \t]+.*\n?)+)/m)?.[1];
      return { author: field('author_name'), title: field('title'), text: text?.split('\n').map((l) => l.trim()).filter(Boolean).join(' ') };
    })
    .filter((p) => p.author && p.title && p.text);
}

async function loadTypeprose() {
  const [info, commits, file] = await Promise.all([
    gh(`/repos/${USER}/${TYPEPROSE.repo}`),
    count(`/repos/${USER}/${TYPEPROSE.repo}/commits`),
    gh(`/repos/${USER}/${TYPEPROSE.repo}/contents/corpus/passages.yaml`),
  ]);
  const passages = parsePassages(Buffer.from(file.content, 'base64').toString('utf8'));
  // A first sentence short enough for two lines on the card.
  const short = passages
    .map((p) => ({ ...p, line: p.text.match(/^.+?[.!?](?:[’”"])?(?=\s|$)/)?.[0] ?? p.text }))
    .filter((p) => p.line.length >= 60 && p.line.length <= 140);
  const today = Math.floor(NOW.getTime() / 86400e3);
  return {
    ...TYPEPROSE,
    stars: info.stargazers_count,
    commits,
    passages: passages.length,
    pushed: new Date(info.pushed_at),
    passage: short[today % short.length],
  };
}

async function loadEarthrise() {
  const [info, commits] = await Promise.all([
    gh(`/repos/${USER}/${EARTHRISE.repo}`),
    count(`/repos/${USER}/${EARTHRISE.repo}/commits`),
  ]);
  return { ...EARTHRISE, stars: info.stargazers_count, commits, pushed: new Date(info.pushed_at) };
}

// npm counts downloads per day and answers ranges of up to 18 months, so the
// total is summed a year at a time from the first publish.
async function npmDownloads(pkg, since) {
  let total = 0;
  for (let from = new Date(since); from <= NOW; from = new Date(from.getTime() + 365 * 864e5)) {
    const to = new Date(Math.min(from.getTime() + 364 * 864e5, NOW.getTime()));
    const iso = (d) => d.toISOString().slice(0, 10);
    const res = await fetch(`https://api.npmjs.org/downloads/point/${iso(from)}:${iso(to)}/${pkg}`);
    if (!res.ok) throw new Error(`npm ${pkg}: ${res.status}`);
    total += (await res.json()).downloads;
  }
  return total;
}

async function releases(repo) {
  const all = [];
  for (let page = 1; ; page++) {
    const batch = await gh(`/repos/${USER}/${repo}/releases?per_page=100&page=${page}`);
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all.filter((r) => !r.draft && r.published_at);
}

async function load() {
  const apps = await Promise.all(
    APPS.map(async (app) => {
      const [info, rels, npm] = await Promise.all([gh(`/repos/${USER}/${app.repo}`), releases(app.repo), app.npm ? npmDownloads(app.npm, app.since) : null]);
      const stable = rels.filter((r) => !r.prerelease);
      const latest = stable[0] ?? rels[0];
      const installers = rels.flatMap((r) => r.assets).filter((a) => INSTALLER.test(a.name));
      const platforms = PLATFORM.filter(([re]) => latest?.assets.some((a) => re.test(a.name))).map(([, p]) => p);
      return {
        ...app,
        stars: info.stargazers_count,
        forks: info.forks_count,
        version: latest?.tag_name ?? '–',
        released: latest ? new Date(latest.published_at) : null,
        downloads: app.downloads === null ? null : npm ?? installers.reduce((n, a) => n + a.download_count, 0),
        platforms: app.platforms ?? platforms,
        releases: rels.map((r) => ({ repo: app.repo, name: app.name, tag: r.tag_name, at: new Date(r.published_at) })),
      };
    }),
  );
  const [typeprose, earthrise, stars] = await Promise.all([
    loadTypeprose(),
    loadEarthrise(),
    Promise.all(CONTRIBUTIONS.map(async (c) => (c.stars ? (await gh(`/repos/${c.stars}`)).stargazers_count : null))),
  ]);
  const contributions = CONTRIBUTIONS.map((c, i) => ({ ...c, starCount: stars[i] }));
  return { apps, typeprose, earthrise, contributions };
}

// --- type ---------------------------------------------------------------
//
// Inter and JetBrains Mono (both under the SIL Open Font License) are embedded
// in every card, so the cards set the same way on every machine. The workflow
// fetches the latin subsets from npm into assets/fonts; the hashes pin them.
// Each card carries only the glyphs it sets (scripts/subset.py), which keeps
// the cards light enough to load quickly on a slow connection.

const FONT_FILES = {
  inter: ['inter.woff2', 'f052ee44c3728dfd23aba8a4567150bc314d23903026fbb6ad089422c2df56af'],
  mono: ['jetbrains-mono.woff2', '14425ba9c695763c1547f48a206b7aa60350a33ae23de09f0407877f3fcd89eb'],
};
for (const [file, sha256] of Object.values(FONT_FILES)) {
  const bytes = await readFile(new URL(`../assets/fonts/${file}`, import.meta.url));
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== sha256) throw new Error(`assets/fonts/${file}: sha256 ${actual}, expected ${sha256}`);
}
const SANS = `Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;
const MONO = `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;

// Advance widths of the embedded Inter at weight 400 with cv11, in em, measured
// once in a browser. Kerning is left out; wraps keep a little slack for it.
const INTER = { "0": 0.6309, "1": 0.4068, "2": 0.6099, "3": 0.6177, "4": 0.646, "5": 0.5933, "6": 0.6201, "7": 0.5659, "8": 0.6187, "9": 0.6201, " ": 0.2813, "!": 0.2876, "\"": 0.4658, "#": 0.6333, "$": 0.6416, "%": 0.9819, "&": 0.644, "'": 0.2998, "(": 0.3648, ")": 0.3648, "*": 0.501, "+": 0.6616, ",": 0.2881, "-": 0.46, ".": 0.2881, "/": 0.3604, ":": 0.2881, ";": 0.3018, "<": 0.6616, "=": 0.6616, ">": 0.6616, "?": 0.5112, "@": 0.9658, "A": 0.69, "B": 0.6543, "C": 0.7305, "D": 0.7217, "E": 0.6011, "F": 0.5903, "G": 0.7461, "H": 0.7432, "I": 0.2686, "J": 0.5708, "K": 0.6719, "L": 0.5654, "M": 0.9033, "N": 0.7534, "O": 0.7647, "P": 0.6387, "Q": 0.7647, "R": 0.6436, "S": 0.6416, "T": 0.6455, "U": 0.7441, "V": 0.69, "W": 0.9854, "X": 0.6821, "Y": 0.6787, "Z": 0.6289, "[": 0.3648, "\\": 0.3604, "]": 0.3648, "^": 0.4712, "_": 0.4561, "`": 0.3228, "a": 0.5615, "b": 0.6123, "c": 0.5713, "d": 0.6123, "e": 0.583, "f": 0.3701, "g": 0.6133, "h": 0.5913, "i": 0.2422, "j": 0.2422, "k": 0.5488, "l": 0.2422, "m": 0.876, "n": 0.5908, "o": 0.5996, "p": 0.6123, "q": 0.6123, "r": 0.3765, "s": 0.5278, "t": 0.3272, "u": 0.5913, "v": 0.562, "w": 0.8184, "x": 0.5459, "y": 0.562, "z": 0.5523, "{": 0.4263, "|": 0.3325, "}": 0.4263, "~": 0.6616, "’": 0.2607, "‘": 0.2607, "“": 0.4404, "”": 0.4404, "–": 0.5, "—": 1, "·": 0.2881, "★": 1, "↓": 0.834, "…": 0.8643 };
// Rex sets everything in one weight and tracks it in a little.
const track = (size) => +(size * (size >= 20 ? -0.015 : -0.01)).toFixed(2);
const measure = (str, size) => [...str].reduce((n, ch) => n + (INTER[ch] ?? 0.6), 0) * size + track(size) * [...str].length;
const measureMono = (str, size) => [...str].length * size * 0.6;

// --- svg helpers --------------------------------------------------------

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => (n >= 10000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k` : n.toLocaleString('en-US'));
const f = (n) => +n.toFixed(2);

// Each card is its own image. The README stacks them edge to edge, so a card
// carries the gutter to its neighbours as clear space: G below it, and half of
// G on the inner side of a half-width card.
const G = 6;
const HALF = (W - G) / 2;

// The font faces are left as markers here and filled in by embedFonts once
// every card is drawn, so one subsetting run serves them all.
const FACE = {
  inter: (data) => `@font-face { font-family: Inter; font-weight: 400; src: url(data:font/woff2;base64,${data}) format('woff2'); }`,
  mono: (data) => `@font-face { font-family: 'JetBrains Mono'; font-weight: 400; src: url(data:font/woff2;base64,${data}) format('woff2'); }`,
};
const unesc = (s) => s.replace(/&(amp|lt|gt|quot);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"' })[e]);
// The characters a card sets, by face.
function glyphs(card) {
  const used = { inter: new Set(), mono: new Set() };
  for (const [, attrs, inner] of card.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    for (const ch of unesc(inner.replace(/<[^>]*>/g, ''))) used[/class="mono"/.test(attrs) ? 'mono' : 'inter'].add(ch);
  }
  return Object.fromEntries(Object.entries(used).map(([k, v]) => [k, [...v].sort().join('')]));
}
function embedFonts(cards) {
  const sets = cards.map(glyphs);
  const jobs = [];
  const index = new Map();
  for (const set of sets) {
    for (const [font, text] of Object.entries(set)) {
      const key = `${font}:${text}`;
      if (text && !index.has(key)) index.set(key, jobs.push({ font, text }) - 1);
    }
  }
  const run = spawnSync(process.env.PYTHON ?? 'python3', [fileURLToPath(new URL('subset.py', import.meta.url))], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    input: JSON.stringify(jobs),
    maxBuffer: 64 << 20,
  });
  if (run.status !== 0) throw new Error(`subset.py: ${run.error?.message ?? run.stderr}`);
  const out = JSON.parse(run.stdout);
  return cards.map((card, i) => card.replace(/^  \/\*face:(inter|mono)\*\/\n/gm, (_, font) => {
    const text = sets[i][font];
    return text ? `  ${FACE[font](out[index.get(`${font}:${text}`)])}\n` : '';
  }));
}

function svg(width, height, body, t, title, { defs = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
  /*face:inter*/
  /*face:mono*/
  text { font-family: ${SANS}; fill: ${t.ink}; font-feature-settings: 'cv11'; white-space: pre; }
  .mono { font-family: ${MONO}; font-feature-settings: normal; }
</style>
<defs>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" seed="7"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.9 0"/></filter>
${defs}
</defs>
${body}
</svg>
`;
}

// A rectangle with each corner rounded or square: [top-left, top-right,
// bottom-right, bottom-left].
function shape(x, y, w, h, r, [tl, tr, br, bl] = [1, 1, 1, 1]) {
  const a = (on) => (on ? r : 0);
  return `M${f(x + a(tl))} ${f(y)}H${f(x + w - a(tr))}${tr ? `A${r} ${r} 0 0 1 ${f(x + w)} ${f(y + r)}` : ''}V${f(y + h - a(br))}${br ? `A${r} ${r} 0 0 1 ${f(x + w - r)} ${f(y + h)}` : ''}H${f(x + a(bl))}${bl ? `A${r} ${r} 0 0 1 ${f(x)} ${f(y + h - r)}` : ''}V${f(y + a(tl))}${tl ? `A${r} ${r} 0 0 1 ${f(x + r)} ${f(y)}` : ''}Z`;
}

// A pane: the fill, and a faint grain over it.
function pane(id, d, fill, t, grain = true) {
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>
<path d="${d}" fill="${fill}"/>
${grain ? `<rect width="100%" height="100%" clip-path="url(#${id})" filter="url(#grain)" opacity="${t.grain}" style="mix-blend-mode:overlay"/>` : ''}`;
}

// One line of text in runs of colour.
function line(x, y, size, runs, { anchor, cls } = {}) {
  const spans = runs.map(([s, fill]) => `<tspan style="fill:${fill}">${esc(s)}</tspan>`).join('');
  return `<text x="${f(x)}" y="${f(y)}" font-size="${size}" letter-spacing="${cls === 'mono' ? 0 : track(size)}"${anchor ? ` text-anchor="${anchor}"` : ''}${cls ? ` class="${cls}"` : ''}>${spans}</text>`;
}

// Rex's two-tone sentence: the lead in ink, the rest muted, wrapped to width.
function twoTone(lead, rest, width, size, t) {
  const words = [...lead.split(' ').map((w) => [w, t.ink]), ...rest.split(' ').map((w) => [w, t.muted])];
  const lines = [[]];
  const text = (ws) => ws.map(([w]) => w).join(' ');
  for (const word of words) {
    const cur = lines.at(-1);
    if (cur.length && measure(text([...cur, word]), size) > width * 0.98) lines.push([word]);
    else cur.push(word);
  }
  return lines.map((ws) => {
    const runs = [];
    ws.forEach(([w, fill], i) => {
      const s = (i ? ' ' : '') + w;
      if (runs.length && runs.at(-1)[1] === fill) runs.at(-1)[0] += s;
      else runs.push([s, fill]);
    });
    return runs;
  });
}
const LH = 22.4; // 17px at Rex's 1.32
function block(x, firstBaseline, lines, size = 17) {
  return lines.map((runs, i) => line(x, firstBaseline + i * LH, size, runs)).join('\n');
}

function icon(x, y, s, r, data, id, type = 'png') {
  return `<clipPath id="${id}"><rect x="${f(x)}" y="${f(y)}" width="${s}" height="${s}" rx="${r}"/></clipPath>
<image x="${f(x)}" y="${f(y)}" width="${s}" height="${s}" clip-path="url(#${id})" preserveAspectRatio="xMidYMid slice" href="data:image/${type};base64,${data}"/>`;
}

// The dot-matrix logo tile: a dark glass tile, a dim 17×17 grid, and the logo
// lit in its own colours. The grids were sampled once from each logo.
function ledTile(x, y, w, h, r, dots, box, mode, id) {
  const glass = mode === 'dark'
    ? `<linearGradient id="${id}g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.07"/><stop offset="1" stop-color="#fff" stop-opacity="0.015"/></linearGradient>`
    : '';
  const step = box / 17, ox = x + (w - box) / 2, oy = y + (h - box) / 2, k = box / 100;
  const on = dots.map(([i, j, fill, rad, op]) => `<circle cx="${f(ox + (i + 0.5) * step)}" cy="${f(oy + (j + 0.5) * step)}" r="${f(rad * k)}" fill="${fill}" opacity="${op}"/>`);
  return `<defs>${glass}
<pattern id="${id}d" patternUnits="userSpaceOnUse" x="${f(ox)}" y="${f(oy)}" width="${f(step)}" height="${f(step)}"><circle cx="${f(step / 2)}" cy="${f(step / 2)}" r="${f(1.1 * k)}" fill="#fff"/></pattern>
<filter id="${id}s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#000" flood-opacity="${mode === 'dark' ? 0.55 : 0.3}"/></filter>
<filter id="${id}l" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f(2.2 * k)}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<rect x="${f(x)}" y="${f(y)}" width="${w}" height="${h}" rx="${r}" fill="${mode === 'dark' ? '#1b1d1a' : '#1a1c19'}" filter="url(#${id}s)"/>
${glass ? `<rect x="${f(x)}" y="${f(y)}" width="${w}" height="${h}" rx="${r}" fill="url(#${id}g)"/>` : ''}
<rect x="${f(x + 0.5)}" y="${f(y + 0.5)}" width="${w - 1}" height="${h - 1}" rx="${r - 0.5}" fill="none" stroke="#fff" stroke-opacity="${mode === 'dark' ? 0.09 : 0.08}"/>
<path d="M${f(x + r)} ${f(y + 0.75)}H${f(x + w - r)}" stroke="#fff" stroke-opacity="0.12"/>
<rect x="${f(ox)}" y="${f(oy)}" width="${f(box)}" height="${f(box)}" fill="url(#${id}d)" opacity="0.07"/>
<g filter="url(#${id}l)">${on.join('')}</g>`;
}

// --- cards --------------------------------------------------------------

// One app: icon beside a two-tone line, then version, downloads and platforms.
// Every app card gets the same number of lines, so the pairs line up.
const appLines = (a) => twoTone(`${a.name}.`, `${a.tagline}.`, HALF - 104, 17, THEMES.light).length;
function appCard(a, iconData, t, side, rows) {
  const x0 = side === 'left' ? 0 : W / 2 - HALF;
  const w = HALF, cw = W / 2, tx = x0 + 80;
  const lines = twoTone(`${a.name}.`, `${a.tagline}.`, w - 104, 17, t);
  const metaY = 35 + (rows - 1) * LH + 26;
  const H = metaY + 23;
  const platforms = a.npm ? 'npm' : a.platforms.map((p) => (p === 'the web' ? 'web' : p)).join(' · ');
  const dl = a.downloads === null ? 'self-hosted' : `${num(a.downloads)} downloads`;
  const meta = `${a.version}  ${dl}  ${platforms}`;
  const body = `${pane('p', shape(x0, 0, w, H, 14), t.pane, t)}
${icon(x0 + 24, 22, 40, 9, iconData, 'ic')}
${block(tx, 35, lines)}
${line(x0 + 24, metaY, 12, [[meta, t.faint]], { cls: 'mono' })}`;
  return svg(cw, H + G, body, t, `${a.name} ${a.version}: ${a.tagline}. ${a.downloads === null ? 'Self-hosted' : `${a.downloads} downloads`}, ${platforms}.`);
}


// Contributions: one pane cut into strips, so each project links on its own.
// The first strip holds the heading and a lit tile per project.
// The tiles share the row, so each holds only the lit logo and the name; the
// repository and its stars sit on the project's strip below.
const stars = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
const groupMeta = (g) => g.sub ?? `${g.stars} · ★ ${stars(g.starCount)}`;
function contributionsHead(groups, led, t, mode) {
  const tileW = (W - 48 - (groups.length - 1) * G) / groups.length;
  const ledW = Math.min(150, tileW - 26), ledH = ledW * 124 / 150, k = ledW / 150;
  const tileH = 20 + ledH + 52, ty = 62;
  const H = ty + tileH + 8;
  const tiles = groups.map((g, i) => {
    const tx = 24 + i * (tileW + G), lx = tx + (tileW - ledW) / 2;
    return `<rect x="${f(tx)}" y="${ty}" width="${f(tileW)}" height="${f(tileH)}" rx="12" fill="${t.tile}"/>
${ledTile(lx, ty + 20, f(ledW), f(ledH), f(22 * k), led[g.org], 100 * k, mode, `t${i}`)}
${line(lx + 2, ty + tileH - 20, 15, [[g.name, t.ink]])}`;
  });
  const body = `${pane('p', shape(0, 0, W, H, 14, [1, 1, 0, 0]), t.pane, t)}
${line(30, 42, 20, [['Open source contributions', t.ink]])}
${tiles.join('\n')}`;
  return svg(W, H, body, t, `Open source contributions to ${groups.map((g) => g.name).join(', ')}.`);
}

// A project's strip: its name, then its pull requests in a list.
function contributionsGroup(g, iconData, t, last) {
  const rowH = 52, top = 34, n = g.prs.length;
  const H = top + n * rowH + (last ? 20 : 0);
  const rows = g.prs.map((p, i) => {
    const y = top + i * rowH;
    const sep = i ? `<line x1="76" y1="${y + 0.5}" x2="816" y2="${y + 0.5}" stroke="${t.rule}"/>` : '';
    const cy = y + rowH / 2;
    return `${sep}
<use href="#ic" x="40" y="${f(cy - 12)}" clip-path="url(#icc)"/>
${line(76, y + 22, 15, [[p.text, t.ink]])}
${line(76, y + 39, 12, [[`${p.area} · #${p.n}`, t.muted]], { cls: 'mono' })}
<path d="M797 ${f(cy - 4.5)}l4.5 4.5-4.5 4.5" fill="none" stroke="${t.faint}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  });
  const body = `${pane('p', shape(0, 0, W, H, 14, last ? [0, 0, 1, 1] : [0, 0, 0, 0]), t.pane, t)}
${line(30, 23, 13, [[g.name, t.faint]])}
${line(W - 30, 23, 12, [[groupMeta(g), t.faint]], { anchor: 'end', cls: 'mono' })}
<rect x="24" y="${top}" width="792" height="${n * rowH}" rx="12" fill="${t.pane2}"/>
${rows.join('\n')}`;
  const defs = `<clipPath id="icc" clipPathUnits="objectBoundingBox"><rect width="1" height="1" rx="${f(7 / 24)}"/></clipPath>
<image id="ic" width="24" height="24" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${iconData}"/>`;
  return svg(W, H + (last ? G : 0), body, t, `${g.name}: ${g.prs.map((p) => p.text).join(' ')}`, { defs });
}

// A showcase: the app in a window on a backdrop, then the caption and a chip.
function showcaseCard({ caption, chip, dot, backdrop, bar, shot, type, ratio, title }, t) {
  const mediaH = 400;
  const awardW = 10 + 6 + 8 + measure(chip, 13) + 12;
  const lines = twoTone(...caption, W - 48 - awardW - 24, 17, t);
  const capTop = mediaH + 22;
  const H = capTop + lines.length * LH + 24 - 5;
  const winW = 660, winX = (W - winW) / 2, winY = 23, barH = 30, shotH = winW * ratio;
  const ax = W - 24 - awardW, ay = H - 24 - 28;
  const defs = `${backdrop.defs}
<filter id="ws" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#000" flood-opacity="${backdrop.shadow}"/></filter>`;
  const media = shape(0, 0, W, mediaH, 14, [1, 1, 0, 0]);
  const body = `${pane('p', shape(0, 0, W, H, 14), t.pane, t, false)}
<clipPath id="md"><path d="${media}"/></clipPath>
<g clip-path="url(#md)">
${backdrop.fills.map((fill) => `<rect width="${W}" height="${mediaH}" fill="${fill}"/>`).join('')}
<rect width="${W}" height="${mediaH}" filter="url(#grain)" opacity="0.1" style="mix-blend-mode:overlay"/>
<path d="${shape(winX, winY, winW, barH + shotH, 12, [1, 1, 0, 0])}" fill="${bar}" filter="url(#ws)"/>
<circle cx="${winX + 17.5}" cy="${winY + 15}" r="5.5" fill="#ff5f57"/><circle cx="${winX + 35.5}" cy="${winY + 15}" r="5.5" fill="#febc2e"/><circle cx="${winX + 53.5}" cy="${winY + 15}" r="5.5" fill="#28c840"/>
<image x="${winX}" y="${winY + barH}" width="${winW}" height="${f(shotH)}" href="data:image/${type};base64,${shot}"/>
<path d="${shape(winX + 0.5, winY + 0.5, winW - 1, barH + shotH, 11.5, [1, 1, 0, 0])}" fill="none" stroke="${backdrop.edge ?? '#fff'}" stroke-opacity="0.08"/>
</g>
${block(24, capTop + 16.3, lines)}
<rect x="${f(ax + 0.5)}" y="${f(ay + 0.5)}" width="${f(awardW - 1)}" height="27" rx="13.5" fill="none" stroke="${t.rule}"/>
<circle cx="${f(ax + 13)}" cy="${f(ay + 14)}" r="3" fill="${dot}"/>
${line(ax + 24, ay + 18.5, 13, [[chip, t.muted]])}`;
  return svg(W, f(H) + G, body, t, title, { defs });
}

// Earthrise: the app on a moonlit backdrop.
function earthriseCard(er, shot, t) {
  return showcaseCard({
    caption: [`${er.name}.`, `${er.tagline}. A team project.`],
    chip: er.award,
    dot: '#e3b341',
    backdrop: {
      defs: `<radialGradient id="m1" cx="0.85" cy="0.1" r="0.8"><stop offset="0" stop-color="#3a4d7c"/><stop offset="0.6" stop-color="#3a4d7c" stop-opacity="0"/></radialGradient>
<radialGradient id="m2" cx="0" cy="1" r="0.9"><stop offset="0" stop-color="#2a2f3f"/><stop offset="0.6" stop-color="#2a2f3f" stop-opacity="0"/></radialGradient>
<linearGradient id="m0" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#1f2a44"/><stop offset="0.6" stop-color="#151b2b"/><stop offset="1" stop-color="#10131c"/></linearGradient>`,
      fills: ['url(#m0)', 'url(#m1)', 'url(#m2)'],
      shadow: 0.55,
    },
    bar: '#121411',
    shot, type: 'jpeg', ratio: 668 / 1188,
    title: `Earthrise: ${er.tagline}. A team project, ${er.award}. A screenshot of the app: a map of the lunar south pole with the mission brief, the site sheet and the timeline.`,
  }, t);
}

// Pileup: the queue page on a backdrop in Atlassian's blues.
function pileupCard(p, shot, t, mode) {
  const dark = mode === 'dark';
  return showcaseCard({
    caption: [`${p.name}.`, `${p.tagline}.`],
    chip: p.award,
    dot: '#1868db',
    backdrop: {
      defs: dark
        ? `<linearGradient id="m0" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#1c2b4a"/><stop offset="0.6" stop-color="#141c2e"/><stop offset="1" stop-color="#101319"/></linearGradient>
<radialGradient id="m1" cx="0.15" cy="0.05" r="0.8"><stop offset="0" stop-color="#1d4ea8" stop-opacity="0.55"/><stop offset="0.6" stop-color="#1d4ea8" stop-opacity="0"/></radialGradient>`
        : `<linearGradient id="m0" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#dce7fb"/><stop offset="0.6" stop-color="#c7d6f1"/><stop offset="1" stop-color="#b9c9e6"/></linearGradient>
<radialGradient id="m1" cx="0.15" cy="0.05" r="0.8"><stop offset="0" stop-color="#ffffff" stop-opacity="0.7"/><stop offset="0.6" stop-color="#ffffff" stop-opacity="0"/></radialGradient>`,
      fills: ['url(#m0)', 'url(#m1)'],
      shadow: dark ? 0.55 : 0.22,
      edge: dark ? '#fff' : '#000',
    },
    bar: dark ? '#22272b' : '#f7f8f9',
    shot, type: 'webp', ratio: 1156 / 2200,
    title: `Pileup: ${p.tagline}. ${p.award}. A screenshot of the queue page: requests from five causes laid out as piles on a seven-day timeline, with one pile opened and an update drafted in French.`,
  }, t);
}

function wrap(text, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (next.length > width && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

// typeprose: the app itself, in its own colours, today's passage mid-run.
function typeproseCard(tp, t, mode) {
  const c = tp.stage[mode];
  const p = tp.passage;
  const CH = 9; // JetBrains Mono at 15px advances exactly 9px a glyph
  const sx = 24, sy = 24, sw = W - 48, pad = 28;
  const lines = wrap(p.line, Math.floor((sw - pad * 2) / CH)).slice(0, 2);
  const sh = 30 + lines.length * 30 + 16 + 16 + 22;

  // Mid-run: about 40% typed, one missed key a few letters back.
  const all = lines.join(' ');
  let caret = Math.round(all.length * 0.4);
  while (caret < all.length && all[caret - 1] === ' ') caret++;
  let miss = caret - 5;
  while (miss > 0 && !/[a-z]/i.test(all[miss])) miss--;

  let offset = 0;
  const text = lines.map((ln, li) => {
    const y = sy + 30 + li * 30 + 20;
    const x = sx + pad;
    const spans = [...ln].map((ch, i) => {
      const k = offset + i;
      return `<tspan style="fill:${k === miss ? c.error : k < caret ? c.typed : c.pending}">${esc(ch)}</tspan>`;
    });
    let extra = '';
    if (miss >= offset && miss < offset + ln.length) extra += `<rect x="${x + (miss - offset) * CH}" y="${y + 5}" width="${CH}" height="1.5" fill="${c.error}"/>`;
    if (caret >= offset && caret <= offset + ln.length) extra += `<rect x="${x + (caret - offset) * CH - 1}" y="${y - 16}" width="2" height="21" rx="1" fill="${c.caret}"/>`;
    offset += ln.length + 1;
    return `<text x="${x}" y="${y}" class="mono" font-size="15" textLength="${ln.length * CH}" lengthAdjust="spacing">${spans.join('')}</text>${extra}`;
  }).join('\n');

  const footY = sy + 30 + lines.length * 30 + 16 + 12;
  const cap = twoTone(`${tp.name}.`, `${tp.tagline}.`, 520, 17, t);
  const capTop = sy + sh + 20;
  const H = capTop + cap.length * LH + 22 - 5;
  const meta = `${tp.stack.split(/, | and /).join(' · ')} · ${num(tp.passages)} passages`;
  const body = `${pane('p', shape(0, 0, W, H, 14), t.pane, t)}
<rect x="${sx + 0.5}" y="${sy + 0.5}" width="${sw - 1}" height="${sh - 1}" rx="10" fill="${c.bg}" stroke="${c.line}"/>
${text}
${line(sx + pad, footY, 12, [[`${p.author}, ${p.title}`, c.pending]])}
${line(sx + sw - pad, footY, 12, [['Today’s passage', c.pending]], { anchor: 'end' })}
${block(24, capTop + 16.3, cap)}
${line(W - 24, capTop + 16.3 + (cap.length - 1) * LH, 12, [[meta, t.faint]], { anchor: 'end', cls: 'mono' })}`;
  return svg(W, f(H) + G, body, t, `${tp.name}: ${tp.tagline}. Today's passage: “${p.line}” ${p.author}, ${p.title}.`);
}

// The last row: RealSoft on the left, how to install on the right. Both halves
// take the taller caption so the row lines up.
const halfCaps = (t) => [
  twoTone(`${REALSOFT.name}.`, REALSOFT.text, HALF - 48, 17, t),
  twoTone('Install.', 'Homebrew for the Mac apps, npm for Counterpart. Windows and Linux builds are on each app’s page.', HALF - 48, 17, t),
];
const halfH = (t) => 196 + 20 + Math.max(...halfCaps(t).map((c) => c.length)) * LH + 22 - 5;

function realsoftCard(led, t, mode) {
  const H = halfH(t), cap = halfCaps(t)[0];
  const media = shape(0, 0, HALF, 196, 14, [1, 1, 0, 0]);
  const tx = (HALF - 132) / 2, ty = 30;
  const body = `${pane('p', shape(0, 0, HALF, H, 14), t.pane, t, false)}
${pane('m', media, t.pane2, t)}
${ledTile(tx, ty, 132, 104, 20, led.realsoft, 84, mode, 'rs')}
${line(HALF / 2, ty + 104 + 28, 12, [[REALSOFT.meta, t.faint]], { anchor: 'middle', cls: 'mono' })}
${block(24, 196 + 20 + 16.3, cap)}`;
  return svg(W / 2, f(H) + G, body, t, `${REALSOFT.name}: ${REALSOFT.text} ${REALSOFT.meta}.`);
}

function installCard(t) {
  const H = halfH(t), cap = halfCaps(t)[1];
  const x0 = W / 2 - HALF;
  const media = shape(x0, 0, HALF, 196, 14, [1, 1, 0, 0]);
  const lh = 24.4, top = (196 - INSTALL.length * lh) / 2;
  const cmds = INSTALL.map(([cmd, verb, flag, arg], i) => {
    const y = top + i * lh + 16.5;
    const runs = [['$ ', t.faint], [cmd, t.cmd], [` ${verb} `, t.ink], [flag, t.flag], [` ${arg}`, t.ink]];
    return line(x0 + 24, y, 12.5, runs, { cls: 'mono' });
  });
  const body = `${pane('p', shape(x0, 0, HALF, H, 14), t.pane, t, false)}
${pane('m', media, t.pane2, t, false)}
${cmds.join('\n')}
${block(x0 + 24, 196 + 20 + 16.3, cap)}`;
  return svg(W / 2, f(H) + G, body, t, `Install: ${INSTALL.map((c) => c.join(' ')).join('; ')}. Windows and Linux builds are on each app's page.`);
}

// --- main ---------------------------------------------------------------

const data = await load();
const asset = async (name) => (await readFile(new URL(`../assets/${name}`, import.meta.url))).toString('base64');
const icons = Object.fromEntries(
  await Promise.all([...APPS.map((a) => a.repo), ...CONTRIBUTIONS.map((c) => c.org)].map(async (k) => [k, await asset(`${k}.png`)])),
);
const shot = await asset('earthrise.jpg');
const pileupShots = { light: await asset('pileup-light.webp'), dark: await asset('pileup-dark.webp') };
const led = JSON.parse(await readFile(new URL('../assets/led.json', import.meta.url), 'utf8'));

await mkdir(OUT, { recursive: true });
const cards = [];
const rows = Math.max(...data.apps.map(appLines));
for (const [mode, t] of Object.entries(THEMES)) {
  const out = (name, body) => cards.push([`${name}-${mode}.svg`, body]);
  for (const [i, a] of data.apps.entries()) await out(`app-${a.repo}`, appCard(a, icons[a.repo], t, i % 2 ? 'right' : 'left', rows));
  await out('contributions', contributionsHead(data.contributions, led, t, mode));
  for (const [i, g] of data.contributions.entries()) await out(`contributions-${g.key}`, contributionsGroup(g, icons[g.org], t, i === data.contributions.length - 1));
  await out('pileup', pileupCard(PILEUP, pileupShots[mode], t, mode));
  await out('earthrise', earthriseCard(data.earthrise, shot, t));
  await out('typeprose', typeproseCard(data.typeprose, t, mode));
  await out('realsoft', realsoftCard(led, t, mode));
  await out('install', installCard(t));
}
const embedded = embedFonts(cards.map(([, body]) => body));
await Promise.all(cards.map(([file], i) => writeFile(join(OUT, file), embedded[i])));
await writeFile(join(OUT, 'data.json'), JSON.stringify({ generated: NOW, ...data, apps: data.apps.map(({ releases, ...a }) => ({ ...a, releases: releases.length })) }, null, 2) + '\n');
console.log(`rendered ${OUT}: ${data.apps.map((a) => `${a.repo} ${a.version} ${a.downloads === null ? 'self-hosted' : `${a.downloads}dl`}`).join(', ')}`);
