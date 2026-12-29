import test from 'node:test';
import assert from 'node:assert/strict';
import { render, normalise, safeLink, safeImage, escapeHtml, textOn, contrast, fileName, LAYOUTS } from '../core.js';

const EVIL = [`<script>alert(1)</script>`, `"><img src=x onerror=alert(1)>`, `' onmouseover='alert(1)`, `</title><script>alert(1)</script>`, `</style><svg onload=alert(1)>`, '`${alert(1)}`', `<!--`, `&lt;script&gt;`];
// Structure of a page: its tags and attribute names, without text or values.
const shape = (html) => [...html.matchAll(/<\/?([a-z][a-z0-9]*)((?:\s+[a-z-]+(?:="[^"]*")?)*)\s*>/gi)].map((m) => m[1] + [...m[2].matchAll(/([a-z-]+)(?:="[^"]*")?/gi)].map((a) => ' ' + a[1]).join('')).join('|');
const full = (t) => ({ name: t, headline: t, intro: t, button: t, buttonLink: 'https://example.com/', second: t, secondLink: 'a@example.com', points: [{ title: t, text: t }], about: t, footer: t, alt: t, image: 'data:image/png;base64,AAAA' });

test('hostile text in any field leaves the page structure unchanged', () => {
  for (const layout of Object.keys(LAYOUTS)) {
    const plain = shape(render({ ...full('plain'), layout }));
    for (const x of EVIL) {
      const html = render({ ...full(x), layout });
      assert.equal(shape(html), plain, `${layout} ${x}`);
      assert.doesNotMatch(html, /<script|<svg|<!--/i);
    }
  }
});
test('hostile layout, colour, language and image values are dropped', () => {
  const html = render({ headline: 'x', layout: '__proto__', accent: 'red}</style><script>', lang: '"><script>', image: 'data:image/svg+xml;base64,AAAA' });
  assert.doesNotMatch(html, /<script|<img/); assert.match(html, /<html lang="en">/); assert.match(html, /--a:#1746a2/);
  for (const bad of ['https://x.test/a.png', 'data:text/html;base64,AAAA', 'data:image/png;base64,AA" onerror="x', 'data:image/png,abc', null]) assert.equal(safeImage(bad), '');
});
test('only http, https and mailto links pass', () => {
  for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)', 'java\nscript:alert(1)', '\u0001javascript:alert(1)', 'data:text/html,x', 'vbscript:x', 'file:///etc/passwd', 'blob:https://x', '//evil.test', '/local', '#top', 'ftp://x.test', 'https:evil', 'https://user:pw@x.test', 'mailto:', 'mailto:nobody', 'a b', '', null, {}]) assert.equal(safeLink(bad), null, String(bad));
  assert.equal(safeLink('https://example.com/a?b=1&c=2'), 'https://example.com/a?b=1&c=2');
  assert.equal(safeLink('example.com/x'), 'https://example.com/x');
  assert.equal(safeLink('me@example.com'), 'mailto:me@example.com');
  assert.equal(safeLink('mailto:me@example.com?subject=Hi'), 'mailto:me@example.com?subject=Hi');
});
test('quotes inside links are escaped in the export', () => {
  const html = render({ headline: 'x', button: 'Go', buttonLink: `https://example.com/?q='"><b>&z` });
  const href = /href="([^"]*)"/.exec(html)[1];
  assert.doesNotMatch(href, /[<>']/); assert.match(href, /&amp;z$/);
});
test('bad links are reported and left out of the export', () => {
  const d = { headline: 'x', button: 'Go', buttonLink: 'javascript:alert(1)' };
  assert.deepEqual(normalise(d).errors.map((e) => e.field), ['buttonLink']);
  assert.doesNotMatch(render(d), /javascript|<a/);
  assert.deepEqual(normalise({}).errors.map((e) => e.field), ['headline']);
  assert.deepEqual(normalise({ headline: 'x', lang: 'english!' }).errors.map((e) => e.field), ['lang']);
  assert.deepEqual(normalise({ headline: 'x', lang: 'en', button: 'Go' }).errors.map((e) => e.field), ['buttonLink']);
});
test('preview has no live links', () => assert.doesNotMatch(render(full('x'), { preview: true }), /href=/));
test('the export needs nothing from outside', () => {
  for (const layout of Object.keys(LAYOUTS)) {
    const html = render({ ...full('x'), layout });
    assert.match(html, /default-src 'none'/); assert.doesNotMatch(html, /<link|@import|url\(|src="http/);
  }
});
test('empty parts are omitted and layouts differ', () => {
  assert.doesNotMatch(render({ headline: 'x' }), /<ul|<footer|<img|class="links"|class="about"/);
  assert.equal(new Set(Object.keys(LAYOUTS).map((layout) => shape(render({ ...full('x'), layout })))).size, 3);
});
test('odd input does not throw', () => {
  for (const x of [null, 5, 'x', { points: 'x' }, { points: [null, 3, {}] }, { headline: 'a'.repeat(1e6) }, { headline: '\ud800 x' }]) assert.match(render(x), /^<!doctype html>/);
  assert.ok(render({ headline: 'a'.repeat(1e6) }).length < 6000);
});
test('button text always reaches AA', () => {
  for (let i = 0; i < 0xffffff; i += 40503) { const h = '#' + i.toString(16).padStart(6, '0'); assert.ok(contrast(h, textOn(h)) >= 4.5, h); }
});
test('escaping and file names', () => {
  assert.equal(escapeHtml(`<a b="c">&'`), '&lt;a b=&quot;c&quot;&gt;&amp;&#39;');
  assert.equal(fileName('Café & Co!'), 'cafe-co.html'); assert.equal(fileName('../../'), 'page.html'); assert.equal(fileName('日本'), 'page.html');
});
