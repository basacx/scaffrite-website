// Every page, at every common screen width: no sideways scrolling, no
// text spilling out of its box, no script errors.
const { test, expect } = require('@playwright/test');
const { PAGES, blockExternal } = require('./helpers');

const WIDTHS = [320, 375, 414, 768, 1024, 1440, 1920];

test.describe.configure({ mode: 'parallel' });

for (const path of PAGES) {
    test(`layout holds at all widths: /${path}`, async ({ page }, info) => {
        test.skip(info.project.name !== 'desktop', 'widths are set explicitly');
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await blockExternal(page);
        for (const width of WIDTHS) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(path);
            await page.evaluate(() => document.fonts.ready);
            const result = await page.evaluate(() => {
                const vw = document.documentElement.clientWidth;
                const spill = [];
                document.querySelectorAll('h1,h2,h3,p,a,button,dd,dt,label,li').forEach((el) => {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.display === 'inline' || el.closest('[aria-hidden="true"]')) return;
                    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1 && cs.overflowX === 'visible') {
                        spill.push(`${el.tagName} "${el.textContent.trim().slice(0, 30)}"`);
                    }
                });
                return { scrollWidth: document.documentElement.scrollWidth, vw, spill };
            });
            expect(result.scrollWidth, `sideways scroll at ${width}px`).toBeLessThanOrEqual(result.vw);
            expect(result.spill, `text overflow at ${width}px`).toEqual([]);
        }
        expect(errors).toEqual([]);
    });
}
