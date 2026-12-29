// Pure logic: page details in, one HTML file out. No DOM access.
export const LAYOUTS = { poster: 'Poster', split: 'Split', letter: 'Letter' };
export const LIMITS = { name: 60, headline: 140, intro: 500, label: 40, link: 2000, pointTitle: 80, pointText: 400, about: 4000, footer: 200, alt: 200, points: 8, image: 1_500_000 };
export const EMPTY = { layout: 'poster', accent: '#1746a2', lang: 'en', name: '', headline: '', intro: '', button: '', buttonLink: '', second: '', secondLink: '', points: [], about: '', footer: '', image: '', alt: '' };

const str = (v) => (typeof v === 'string' ? v : '');
const clean = (v, max) => str(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').toWellFormed().trim().slice(0, max);
export const escapeHtml = (s) => String(s).replace(/[&<>"'`]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' })[c]);

// Returns a normalised http, https or mailto link, or null.
export function safeLink(input) {
  let s = str(input).trim();
  if (!s || s.length > LIMITS.link || /[\u0000-\u0020\u007f]/.test(s)) return null;
  if (/^[^\s@/:?#]+@[^\s@/:?#]+\.[a-z]{2,}$/i.test(s)) s = 'mailto:' + s;
  else if (/^([a-z0-9-]+\.)+[a-z]{2,}([/?#]|$)/i.test(s)) s = 'https://' + s;
  let u; try { u = new URL(s); } catch { return null; }
  if (u.protocol === 'mailto:') return /^[^@?]+@[^@?]+/.test(u.pathname) ? u.href : null;
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password || !/^https?:\/\//i.test(s)) return null;
  return u.href;
}
export function safeImage(s) {
  return typeof s === 'string' && s.length <= LIMITS.image * 1.4 && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(s) ? s : '';
}
export const safeColour = (s) => (/^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : EMPTY.accent);
const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// Pure black or white: one of them always reaches at least 4.5:1.
export const textOn = (hex) => (contrast(hex, '#ffffff') >= 4.5 ? '#ffffff' : '#000000');

export function normalise(input) {
  const d = input && typeof input === 'object' ? input : {}, errors = [];
  const out = {
    layout: Object.hasOwn(LAYOUTS, d.layout) ? d.layout : 'poster', accent: safeColour(str(d.accent)),
    lang: /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(str(d.lang).trim()) ? d.lang.trim() : str(d.lang).trim() ? '' : 'en',
    name: clean(d.name, LIMITS.name), headline: clean(d.headline, LIMITS.headline), intro: clean(d.intro, LIMITS.intro),
    about: clean(d.about, LIMITS.about), footer: clean(d.footer, LIMITS.footer), image: safeImage(d.image), alt: clean(d.alt, LIMITS.alt), links: [],
    points: (Array.isArray(d.points) ? d.points : []).slice(0, LIMITS.points).map((p) => ({ title: clean(p?.title, LIMITS.pointTitle), text: clean(p?.text, LIMITS.pointText) })).filter((p) => p.title || p.text),
  };
  if (!out.headline) errors.push({ field: 'headline', message: 'Add a headline.' });
  if (!out.lang) { errors.push({ field: 'lang', message: 'Enter a language code, such as en or pt-BR.' }); out.lang = 'en'; }
  for (const [text, link, label] of [['button', 'buttonLink', 'The button'], ['second', 'secondLink', 'The second link']]) {
    const t = clean(d[text], LIMITS.label), raw = str(d[link]).trim();
    if (!t && !raw) continue;
    const href = safeLink(raw);
    if (!t) errors.push({ field: text, message: `${label} needs text.` });
    else if (!raw) errors.push({ field: link, message: `${label} needs a link.` });
    else if (!href) errors.push({ field: link, message: `${label} needs a web address (http or https) or an email address.` });
    if (t) out.links.push({ text: t, href, main: text === 'button' });
  }
  return { page: out, errors };
}

const paras = (s) => s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('\n');
const BASE = `*{box-sizing:border-box}body{margin:0;overflow-wrap:break-word}img{display:block;max-width:100%}h1,h2,h3,p,ul{margin:0}ul{padding:0;list-style:none}h1{text-wrap:balance}a{color:inherit}:focus-visible{outline:3px solid currentColor;outline-offset:3px}`;
const STYLES = {
  poster: `body{font:1.125rem/1.5 "Helvetica Neue",Helvetica,Arial,sans-serif;color:#111;background:#fff}
.hero{background:var(--a);color:var(--on);min-height:92vh;display:flex;flex-direction:column;padding:clamp(20px,4vw,56px)}
.name{font-weight:700}h1{font-size:clamp(2.6rem,10.5vw,9rem);line-height:.92;letter-spacing:-.05em;margin:auto 0 0;padding-top:12vh}
.row{display:flex;flex-wrap:wrap;gap:24px 56px;justify-content:space-between;align-items:end;margin-top:36px}.row>p{max-width:46ch;font-size:1.25rem}
.links{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center}.main{background:var(--on);color:var(--a);padding:14px 26px;font-weight:700;text-decoration:none}
.art{width:100%;max-height:80vh;object-fit:cover}
li{display:grid;grid-template-columns:1fr 1fr;gap:8px 40px;padding:26px clamp(20px,4vw,56px);border-bottom:2px solid #111}h2{font-size:clamp(1.4rem,3vw,2.4rem);line-height:1.1;letter-spacing:-.03em}
.about{padding:64px clamp(20px,4vw,56px);max-width:900px;font-size:1.3rem}.about p+p{margin-top:1em}footer{padding:24px clamp(20px,4vw,56px)}
@media(max-width:640px){li{grid-template-columns:1fr}}`,
  split: `body{font:1.05rem/1.6 "Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#1c2126;background:#fff}
.wrap{display:grid;grid-template-columns:1fr 1fr;min-height:100vh}.side{background:var(--a);min-height:240px}.side img{width:100%;height:100vh;object-fit:cover}.stick{position:sticky;top:0;height:100vh}
.text{padding:clamp(24px,5vw,72px);display:flex;flex-direction:column;gap:28px}.name{font-weight:600}h1{font-size:clamp(2rem,4vw,3.4rem);line-height:1.08;letter-spacing:-.025em;margin-top:6vh}
.lead{font-size:1.2rem}.links{display:flex;flex-wrap:wrap;gap:12px 22px;align-items:center}.main{background:var(--a);color:var(--on);padding:12px 22px;border-radius:6px;font-weight:600;text-decoration:none}
ul{border-top:1px solid #c9ced3}li{padding:18px 0;border-bottom:1px solid #c9ced3}h2{font-size:1.1rem}.about p+p{margin-top:1em}footer{margin-top:auto;padding-top:24px;color:#565e66;font-size:.95rem}
@media(max-width:760px){.wrap{grid-template-columns:1fr}.side{order:-1;min-height:0}.stick{position:static;height:auto;min-height:88px}.side img{height:46vh}h1{margin-top:0}}`,
  letter: `body{font:1.2rem/1.7 Georgia,"Times New Roman",serif;color:#22201c;background:#fff;border-top:14px solid var(--a)}
main{max-width:35em;margin:auto;padding:clamp(40px,10vh,110px) 22px 40px}.name{font-style:italic;margin-bottom:2.4em}h1{font-size:clamp(1.8rem,5vw,2.5rem);line-height:1.2;font-weight:400;margin-bottom:.8em}
p+p,.about{margin-top:1.1em}img{margin:2em 0}ul{margin:1.8em 0}li{padding-left:1.2em;border-left:3px solid var(--a);margin:1.2em 0}h2{font-size:1em;font-weight:700}
.links{margin-top:2em;display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center}.main{background:var(--a);color:var(--on);padding:10px 22px;text-decoration:none}footer{margin-top:4em;font-size:.9em;color:#5d574d}`,
};

export function render(input, { preview = false } = {}) {
  const { page: p } = normalise(input), e = escapeHtml;
  const when = (v, html) => (v ? html + '\n' : '');
  const links = p.links.filter((l) => l.href || preview).map((l) => `<a${l.main ? ' class="main"' : ''}${preview ? ' role="link"' : ` href="${e(l.href)}"`}>${e(l.text)}</a>`).join('\n');
  const nav = when(links, `<div class="links">\n${links}\n</div>`);
  const img = when(p.image, `<img class="art" src="${p.image}" alt="${e(p.alt)}">`);
  const name = when(p.name, `<p class="name">${e(p.name)}</p>`);
  const h1 = `<h1>${e(p.headline || 'Your headline')}</h1>\n`;
  const points = when(p.points.length, `<ul>\n${p.points.map((x) => `<li>${x.title ? `<h2>${e(x.title)}</h2>` : ''}${x.text ? `<p>${e(x.text).replace(/\n/g, '<br>')}</p>` : ''}</li>`).join('\n')}\n</ul>`);
  const about = when(p.about, `<div class="about">\n${paras(p.about)}\n</div>`);
  const footer = when(p.footer, `<footer><p>${e(p.footer)}</p></footer>`);
  const body = {
    poster: () => `<main>\n<div class="hero">\n${name}${h1}${when(p.intro || nav, `<div class="row">\n${p.intro ? `<p>${e(p.intro).replace(/\n/g, '<br>')}</p>\n` : ''}${nav}</div>`)}</div>\n${img}${points}${about}</main>\n${footer}`,
    split: () => `<div class="wrap">\n<main class="text">\n${name}${h1}${when(p.intro, `<p class="lead">${e(p.intro).replace(/\n/g, '<br>')}</p>`)}${nav}${points}${about}${footer}</main>\n<div class="side"><div class="stick">${img.trim()}</div></div>\n</div>\n`,
    letter: () => `<main>\n${name}${h1}${when(p.intro, paras(p.intro))}${img}${about}${points}${nav}${footer}</main>\n`,
  }[p.layout]();
  const title = p.name && p.headline ? `${p.headline} | ${p.name}` : p.headline || p.name || 'Untitled page';
  return `<!doctype html>
<html lang="${e(p.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>${e(title)}</title>
${when(p.intro, `<meta name="description" content="${e(p.intro.replace(/\s+/g, ' ').slice(0, 160))}">`)}<style>
:root{--a:${p.accent};--on:${textOn(p.accent)}}
${BASE}
${STYLES[p.layout]}
</style>
</head>
<body>
${body}</body>
</html>
`;
}
export const fileName = (s) => (clean(s, 60).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'page') + '.html';
