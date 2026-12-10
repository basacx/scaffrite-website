// Automated accessibility checks (WCAG 2.1 AA) with axe.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { PAGES, blockExternal } = require('./helpers');

for (const path of PAGES) {
    test(`no accessibility violations: /${path}`, async ({ page }) => {
        await blockExternal(page);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(path);
        const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();
        const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
        expect(summary).toEqual([]);
    });
}
