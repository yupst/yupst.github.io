import { render, normalise, fileName, EMPTY, LIMITS } from './core.js';
const $ = (id) => document.getElementById(id);
const el = (t, text, cls) => { const e = document.createElement(t); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const FIELDS = ['accent', 'lang', 'name', 'headline', 'intro', 'button', 'buttonLink', 'second', 'secondLink', 'about', 'footer', 'alt'];
const EXAMPLE = {
  ...EMPTY, layout: 'poster', accent: '#1746a2', name: 'Example Bike Workshop', headline: 'Fix your own bike on Saturday',
  intro: 'Bring a bike that needs work. We have the stands, the tools and someone to show you how.',
  button: 'Ask a question', buttonLink: 'hello@example.com', second: 'Find us', secondLink: 'https://example.com/map',
  points: [{ title: 'Every Saturday', text: '10am to 2pm, no booking.' }, { title: 'Pay for parts', text: 'Tool use is free. New parts are sold at cost.' }, { title: 'All levels', text: 'Never held a spanner? Start with a puncture.' }],
  about: 'This is example text. Replace it with your own, or clear the form to start again.', footer: 'Example Bike Workshop',
};
let data = structuredClone(EXAMPLE), timer = 0, uid = 0;
try { const s = JSON.parse(localStorage.getItem('yupst')); if (s && typeof s === 'object' && Array.isArray(s.points)) { data = { ...EMPTY, image: '' }; for (const f of [...FIELDS, 'layout']) if (typeof s[f] === 'string') data[f] = s[f]; data.points = s.points.slice(0, LIMITS.points).map((p) => ({ title: String(p?.title ?? ''), text: String(p?.text ?? '') })); } } catch {}

function points() {
  $('points').replaceChildren(...data.points.map((p, i) => {
    const d = el('div', null, 'point');
    for (const [k, name, tag, max] of [['title', 'Title', 'input', LIMITS.pointTitle], ['text', 'Text', 'textarea', LIMITS.pointText]]) {
      const l = el('label', `${name} ${i + 1}`), f = el(tag); f.id = 'p' + ++uid; l.htmlFor = f.id; f.maxLength = max; f.value = p[k]; if (tag === 'textarea') f.rows = 2; f.oninput = () => { p[k] = f.value; later(); }; d.append(l, f);
    }
    const b = el('button', 'Remove'); b.type = 'button'; b.setAttribute('aria-label', `Remove point ${i + 1}`); b.onclick = () => { data.points.splice(i, 1); points(); draw(); $('add').focus(); }; d.append(b); return d;
  }));
  $('add').disabled = data.points.length >= LIMITS.points;
}
function show() {
  for (const f of FIELDS) $(f).value = data[f];
  document.querySelector(`[name=layout][value="${data.layout}"]`)?.click(); points(); $('imgrow').hidden = !data.image;
}
function draw() {
  clearTimeout(timer);
  $('frame').srcdoc = render(data, { preview: true });
  document.documentElement.style.setProperty('--accent', data.accent);
  const kb = new Blob([render(data)]).size / 1024; $('weight').textContent = kb < 100 ? `${kb.toFixed(1)} KB` : `${Math.round(kb)} KB`;
  mark(false);
  try { localStorage.setItem('yupst', JSON.stringify({ ...data, image: '' })); } catch {}
}
const later = () => { clearTimeout(timer); timer = setTimeout(draw, 180); };
// Problems are listed when someone exports, then kept current while they fix them.
let shown = false;
function mark(force) {
  const { errors } = normalise(data);
  if (force) shown = errors.length > 0;
  if (shown || force) { $('msg').replaceChildren(...errors.map((e) => el('p', e.message, 'bad'))); if (!errors.length) shown = false; }
  for (const f of FIELDS) { if (shown && errors.some((e) => e.field === f)) $(f).setAttribute('aria-invalid', 'true'); else $(f).removeAttribute('aria-invalid'); }
  return errors;
}
function ready() { const e = mark(true); if (e.length) $(e[0].field).focus(); return !e.length; }
function fit() {
  const w = Number(document.querySelector('[name=size]:checked').value), W = $('stage').clientWidth, H = $('stage').clientHeight, s = Math.min(1, W / w), f = $('frame').style;
  f.width = w + 'px'; f.height = H / s + 'px'; f.transform = `scale(${s})`; f.left = Math.max(0, (W - w * s) / 2) + 'px';
}
for (const f of FIELDS) $(f).addEventListener('input', () => { data[f] = $(f).value; later(); });
$('form').onsubmit = (e) => e.preventDefault();
$('layouts').onchange = (e) => { data.layout = e.target.value; draw(); };
$('sizes').onchange = fit; new ResizeObserver(fit).observe($('stage'));
$('add').onclick = () => { data.points.push({ title: '', text: '' }); points(); $('points').lastElementChild.querySelector('input').focus(); };
$('blank').onclick = () => { if (!confirm('Clear everything in the form?')) return; data = { ...structuredClone(EMPTY), layout: data.layout, accent: data.accent }; $('file').value = ''; show(); draw(); $('name').focus(); };
$('drop').onclick = () => { data.image = ''; $('file').value = ''; $('imgrow').hidden = true; draw(); $('file').focus(); };
const say = (t, bad) => $('msg').replaceChildren(el('p', t, bad ? 'bad' : ''));
$('file').onchange = async () => {
  const f = $('file').files[0]; if (!f) return;
  const refuse = (t) => { $('file').value = ''; say(t, true); };
  if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) return refuse('Choose a PNG, JPEG, WebP or GIF picture.');
  if (f.size > LIMITS.image) return refuse('That picture is over 1.5 MB. Make it smaller and try again.');
  const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(''); r.readAsDataURL(f); });
  const real = url && await new Promise((ok) => { const i = new Image(); i.onload = () => ok(true); i.onerror = () => ok(false); i.src = url; });
  if (!real) return refuse("That file couldn't be read as a picture.");
  data.image = url; $('imgrow').hidden = false; $('msg').replaceChildren(); draw();
};
$('save').onclick = () => { if (!ready()) return; const a = el('a'), u = URL.createObjectURL(new Blob([render(data)], { type: 'text/html' })); a.href = u; a.download = fileName(data.name || data.headline); a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); say(`Saved ${a.download}`); };
$('copy').onclick = async () => { if (!ready()) return; try { await navigator.clipboard.writeText(render(data)); say('HTML copied'); } catch { say('Your browser blocked copying. Use Download HTML instead.', true); } };
show(); draw(); fit();
