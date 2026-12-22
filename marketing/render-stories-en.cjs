// English Instagram stories about the Team Simiglai program. Usage: node marketing/render-stories-en.cjs marketing/stories-en
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const data = (f, mime) => `data:${mime};base64,` + fs.readFileSync(path.join(root, f)).toString('base64');
const font700 = data('node_modules/@fontsource/montserrat/files/montserrat-latin-700-normal.woff2', 'font/woff2');
const font500 = data('node_modules/@fontsource/montserrat/files/montserrat-latin-500-normal.woff2', 'font/woff2');
const logo = data('public/brand/logo-white.png', 'image/png');
const mark = data('public/brand/mark-white.png', 'image/png');
const page = (body) => `<!doctype html><html><head><style>
@font-face { font-family: M; font-weight: 700; src: url(${font700}); }
@font-face { font-family: M; font-weight: 500; src: url(${font500}); }
* { box-sizing: border-box; margin: 0; }
body { width: 1080px; height: 1920px; background: #12264a; color: #fff; font-family: M, sans-serif; overflow: hidden; position: relative; }
.wm { position: absolute; right: -8%; bottom: -6%; width: 62%; opacity: .08; }
.s { position: absolute; inset: 0; padding: 200px 90px 260px; display: flex; flex-direction: column; gap: 48px; }
.top { display: flex; justify-content: space-between; align-items: center; }
.top img { width: 170px; }
.n { font-size: 30px; opacity: .55; font-weight: 500; }
.badge { align-self: flex-start; background: #fff; color: #12264a; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; border-radius: 12px; font-size: 30px; padding: 12px 22px; }
h1 { font-weight: 700; line-height: 1.04; letter-spacing: -.015em; }
.lead { font-size: 50px; line-height: 1.45; opacity: .92; font-weight: 500; }
.list { font-size: 48px; line-height: 1.35; display: flex; flex-direction: column; gap: 30px; font-weight: 500; }
.list div { display: flex; gap: 22px; }
.list span:first-child { flex: none; width: 64px; }
.list b { font-weight: 700; }
.box { background: rgba(255,255,255,.09); border: 2px solid rgba(255,255,255,.22); border-radius: 28px; padding: 34px 38px; }
.tiers { display: flex; flex-direction: column; gap: 22px; }
.tier { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; }
.tier strong { font-size: 54px; }
.tier span { font-size: 34px; opacity: .8; text-align: right; font-weight: 500; }
.sticker { margin-top: auto; border: 4px dashed rgba(255,255,255,.45); border-radius: 28px; height: 220px; display: grid; place-items: center; font-size: 36px; opacity: .7; }
</style></head><body><img class="wm" src="${mark}">${body}</body></html>`;
const top = (n) => `<div class="top"><img src="${logo}"><span class="n">${n}/7</span></div>`;
const li = (icon, html) => `<div><span>${icon}</span><span>${html}</span></div>`;
const stories = [
  ['story-en-1-hook.png', `<div class="s">${top(1)}<h1 style="font-size:150px;margin-top:auto">Motivation fades.</h1><h1 style="font-size:150px;opacity:.55">Systems stay.</h1><div class="lead" style="margin-bottom:auto">This is how we work in Team Simiglai. 👇</div></div>`],
  ['story-en-2-what.png', `<div class="s">${top(2)}<span class="badge" style="margin-top:80px">The program</span><h1 style="font-size:120px">Coaching that shows up every day.</h1><div class="lead">A daily system in an app, and me as your personal advisor. I see your check-ins, I follow up, and I keep you accountable.</div></div>`],
  ['story-en-3-day.png', `<div class="s">${top(3)}<span class="badge" style="margin-top:40px">Your day</span><h1 style="font-size:104px">5 minutes in the morning. The rest is action.</h1><div class="list">${li('🌅', '<b>Morning:</b> purpose, top 3 and one discipline challenge')}${li('❓', '<b>2 questions</b> that keep you honest')}${li('🏋️', '<b>Training</b> with me on video or your own program')}${li('🌙', '<b>Evening:</b> wins, lessons and a score for the day')}${li('📅', '<b>Sunday:</b> your weekly review')}</div></div>`],
  ['story-en-4-health.png', `<div class="s">${top(4)}<span class="badge" style="margin-top:40px">Health</span><h1 style="font-size:110px">What you measure, you can improve.</h1><div class="list">${li('📸', 'Snap your meal, <b>AI estimates the macros</b>')}${li('⚖️', 'Weight, sleep and recovery over time')}${li('🚴', '<b>Strava</b> and macro targets that follow your training')}${li('🧪', 'Lab results and a supplement plan')}${li('🔒', 'Your health data stays private')}</div></div>`],
  ['story-en-5-coach.png', `<div class="s">${top(5)}<span class="badge" style="margin-top:40px">You’re not alone</span><h1 style="font-size:110px">I’m with you. Every day.</h1><div class="list">${li('👀', 'I see your check-ins')}${li('📲', 'I follow up when you slip')}${li('🔥', 'I ask the hard questions')}${li('🏆', 'I celebrate your wins')}${li('👏', 'And the team cheers you on in the Team feed')}</div></div>`],
  ['story-en-6-levels.png', `<div class="s">${top(6)}<span class="badge" style="margin-top:40px">Choose your level</span><h1 style="font-size:104px">4 ways to join</h1><div class="box tiers">${[
    ['Accountable', 'Daily accountability'], ['Perform', 'Your training program'], ['Elite', 'Body, mind and community'], ['Private', '12 months one-to-one'],
  ].map(([n, d], i) => `<div class="tier" style="${i ? 'border-top:1px solid rgba(255,255,255,.2);padding-top:22px' : ''}"><strong>${n}</strong><span>${d}</span></div>`).join('')}</div><div class="lead" style="font-size:42px">From $50 a month. Perform, Elite and Private start with a free call with me.</div></div>`],
  ['story-en-7-join.png', `<div class="s">${top(7)}<h1 style="font-size:132px;margin-top:80px">Ready to show up?</h1><div class="lead">Join Team Simiglai and start today.</div><div class="lead" style="font-size:42px;opacity:.8">app.patricksimiglai.com</div><div class="sticker">⬇ Put the link sticker here</div></div>`],
];
(async () => {
  const out = process.argv[2];
  if (!out) throw new Error('usage: node marketing/render-stories-en.cjs <outdir>');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const [name, body] of stories) {
    await p.setContent(page(body), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(out, name) });
    console.log('rendered', name);
  }
  await b.close();
})();
