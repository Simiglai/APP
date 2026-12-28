// Renders public/og.png (link preview, 1200×630) with Patrick's mountain photo.
const { chromium } = require('playwright');
const fs = require('fs');
const data = (f, m) => `data:${m};base64,${fs.readFileSync(f).toString('base64')}`;
const f700 = data('node_modules/@fontsource/montserrat/files/montserrat-latin-700-normal.woff2', 'font/woff2');
const f500 = data('node_modules/@fontsource/montserrat/files/montserrat-latin-500-normal.woff2', 'font/woff2');
const photo = data('public/photos/mountain.webp', 'image/webp');
const logo = data('public/brand/logo-white.png', 'image/png');
const html = `<style>
@font-face { font-family: M; font-weight: 700; src: url(${f700}); } @font-face { font-family: M; font-weight: 500; src: url(${f500}); }
body { margin: 0; width: 1200px; height: 630px; font-family: M; color: #fff; overflow: hidden;
  background: linear-gradient(90deg, #12264a 0%, #12264a 40%, rgba(18,38,74,.6) 52%, rgba(18,38,74,0) 66%), url(${photo}) right 30% / auto 115% no-repeat, #12264a; }
.w { padding: 64px 72px; display: flex; flex-direction: column; gap: 22px; width: 640px; }
img { width: 150px; } h1 { font-size: 64px; line-height: 1.05; margin: 10px 0 0; } p { font-size: 28px; font-weight: 500; margin: 0; line-height: 1.35; opacity: .92; }
.tag { align-self: flex-start; font-size: 22px; font-weight: 700; border: 2px solid rgba(255,255,255,.6); border-radius: 999px; padding: 10px 22px; }
</style><div class="w"><img src="${logo}"><h1>Personlig rådgivning</h1><p>Hav Patrick med i lommen.<br>Fleksibelt og nemt.</p><span class="tag">Tilpas din pakke måned efter måned</span></div>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(html); await p.waitForTimeout(400); await p.screenshot({ path: 'public/og.png' }); await b.close(); })();
