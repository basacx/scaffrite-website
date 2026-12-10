/* Regenerates the social-share image and app icons in assets/img/.
   Run from the repo root: node scripts/make-images.js
   Needs Playwright (npm i -D playwright && npx playwright install chromium). */
const { chromium } = require('playwright');
const path = require('path');

const FONTS = '<link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=Inter:wght@500;600&display=swap" rel="stylesheet">';
const out = (f) => path.join(__dirname, '..', 'assets', 'img', f);

const ogHtml = `<!doctype html><html><head>${FONTS}<style>
  *{margin:0;box-sizing:border-box}
  body{width:1200px;height:630px;background:#0A0A0A;color:#fff;font-family:Inter,sans-serif;position:relative;overflow:hidden;
    background-image:linear-gradient(rgba(255,107,0,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(255,107,0,.12) 1px,transparent 1px);background-size:50px 50px}
  .glow{position:absolute;inset:0;background:radial-gradient(circle at 85% 80%,rgba(255,107,0,.35),transparent 55%)}
  .stripe{position:absolute;left:0;right:0;height:18px;background:repeating-linear-gradient(45deg,#FF6B00 0 14px,#0A0A0A 14px 28px)}
  .top{top:0}.bottom{bottom:0}
  .wrap{position:relative;padding:86px 80px}
  .logo{display:flex;align-items:center;gap:20px;margin-bottom:46px}
  .mark{width:76px;height:76px;background:#FF6B00;border-radius:8px;transform:rotate(3deg);display:flex;align-items:center;justify-content:center;font:700 46px 'Chakra Petch';color:#0A0A0A}
  .name{font:700 40px/1 'Chakra Petch';letter-spacing:-1px}.sub{font:600 16px Inter;color:#FF6B00;letter-spacing:5px;margin-top:6px}
  h1{font:700 92px/0.95 'Chakra Petch';letter-spacing:-3px}
  h1 span{color:#FF6B00}
  p{margin-top:34px;font:500 28px Inter;color:#bbb}
</style></head><body><div class="glow"></div><div class="stripe top"></div><div class="stripe bottom"></div>
<div class="wrap"><div class="logo"><div class="mark">S</div><div><div class="name">SCAFFRITE</div><div class="sub">LABOUR HIRE</div></div></div>
<h1>ELITE <span>SCAFFOLDING</span><br>LABOUR</h1><p>Certified crews · Gold Coast &amp; SE Queensland</p></div></body></html>`;

const iconHtml = (size) => `<!doctype html><html><head>${FONTS}<style>
  *{margin:0}body{width:${size}px;height:${size}px;background:#0A0A0A;display:flex;align-items:center;justify-content:center}
  .mark{width:${size * 0.72}px;height:${size * 0.72}px;background:#FF6B00;border-radius:${size * 0.08}px;transform:rotate(3deg);display:flex;align-items:center;justify-content:center;font:700 ${size * 0.5}px 'Chakra Petch';color:#0A0A0A}
</style></head><body><div class="mark">S</div></body></html>`;

(async () => {
    const browser = await chromium.launch();
    const shot = async (html, w, h, file) => {
        const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        await page.setContent(html, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot(file.endsWith('.jpg') ? { path: out(file), type: 'jpeg', quality: 88 } : { path: out(file) });
        await page.close();
    };
    await shot(ogHtml, 1200, 630, 'og-image.jpg');
    await shot(iconHtml(180), 180, 180, 'apple-touch-icon.png');
    await shot(iconHtml(512), 512, 512, 'icon-512.png');
    await browser.close();
    console.log('Images written to assets/img/');
})();
