const { test, expect } = require('@playwright/test');
const { blockExternal } = require('./helpers');

test.beforeEach(async ({ page }) => {
    await blockExternal(page);
});

// Point every form at a different endpoint for this test ('' = email fallback).
async function setEndpoint(page, endpoint) {
    await page.addInitScript((value) => {
        document.addEventListener('readystatechange', () => {
            document.querySelectorAll('form[data-endpoint]').forEach((f) => { f.dataset.endpoint = value; });
        });
    }, endpoint);
}

async function fillContact(page) {
    await page.selectOption('#projectType', 'residential');
    await page.fill('#company', 'Test Co');
    await page.fill('#contact', 'Sam');
    await page.fill('#phone', '0412 345 678');
    await page.fill('#email', 'sam@test.com');
}

test('mobile menu opens and closes', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone only');
    await page.goto('');
    const toggle = page.locator('[data-menu-toggle]');
    await expect(page.locator('#mobile-menu')).toBeHidden();
    await toggle.click();
    await expect(page.locator('#mobile-menu')).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('#mobile-menu')).toBeHidden();
    await expect(toggle).toBeFocused();
});

test('phone action bar shows except on the booking page', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone only');
    await page.goto('');
    await expect(page.locator('[data-action-bar]')).toBeVisible();
    await page.goto('booking/');
    await expect(page.locator('[data-action-bar]')).toHaveCount(0);
});

test('booking validation lists what is missing', async ({ page }) => {
    await page.goto('booking/');
    await page.click('button[type=submit]');
    const errors = page.locator('#formErrors');
    await expect(errors).toBeFocused();
    await expect(errors).toContainText('start date');
    await expect(errors).toContainText('project type');
    await expect(errors).toContainText('company name');
});

test('calendar: range by keyboard, month limits, clear', async ({ page }) => {
    await page.goto('booking/');
    await expect(page.locator('#prevMonth')).toBeDisabled();
    await page.locator('.calendar-day:not([disabled])').first().click();
    await expect(page.locator('#durationDisplay')).toHaveText('1 Day');
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.locator('#durationDisplay')).toHaveText('4 Days');
    await expect(page.locator('.calendar-day[tabindex="0"]')).toHaveCount(1);
    await page.click('#clearDates');
    await expect(page.locator('#durationDisplay')).toHaveText('--');
});

test('demo build: booking shows the demo notice and what would be sent', async ({ page }) => {
    await page.goto('booking/');
    await expect(page.getByText('This is a test build')).toBeVisible();
    await page.locator('.calendar-day:not([disabled])').first().click();
    await fillContact(page);
    await page.click('button[type=submit]');
    await expect(page.locator('#formStatus')).toContainText('has been sent');
    const receipt = page.locator('#formStatus details');
    await expect(receipt).toContainText('nothing was sent');
    await receipt.locator('summary').click();
    await expect(receipt).toContainText('Company: Test Co');
});

test('phone number is tappable', async ({ page }) => {
    await page.goto('');
    await expect(page.locator('footer a[href="tel:+1234567899"]')).toHaveText(/\(\+12\)34567899/);
});

test('booking without an endpoint falls back to email', async ({ page }) => {
    await setEndpoint(page, '');
    await page.goto('booking/');
    await page.locator('.calendar-day:not([disabled])').first().click();
    await fillContact(page);
    await page.click('button[type=submit]');
    await expect(page.locator('#formStatus')).toContainText('email app');
    const href = await page.locator('#formStatus a').getAttribute('href');
    expect(href.startsWith('mailto:')).toBe(true);
    expect(decodeURIComponent(href)).toContain('Company: Test Co');
});

test('booking posts to the endpoint when one is set, and handles failure', async ({ page }) => {
    let status = 200;
    await page.route('https://forms.example.test/f', (route) => route.fulfill({ status, contentType: 'application/json', body: '{}' }));
    await setEndpoint(page, 'https://forms.example.test/f');
    await page.goto('booking/');
    await page.locator('.calendar-day:not([disabled])').first().click();
    await fillContact(page);
    const [request] = await Promise.all([
        page.waitForRequest('https://forms.example.test/f'),
        page.click('button[type=submit]')
    ]);
    expect(request.method()).toBe('POST');
    expect(request.postData()).toContain('residential');
    expect(request.postData()).not.toContain('name="website"');
    await expect(page.locator('#formStatus')).toContainText('has been sent');

    status = 500;
    await page.goto('booking/');
    await page.locator('.calendar-day:not([disabled])').first().click();
    await fillContact(page);
    await page.click('button[type=submit]');
    await expect(page.locator('#formStatus')).toContainText('couldn’t be sent');
    await expect(page.locator('button[type=submit]')).toBeEnabled();
});

test('remember my details fills the form next visit, and forgets when unticked', async ({ page }) => {
    await page.goto('booking/');
    await page.locator('.calendar-day:not([disabled])').first().click();
    await fillContact(page);
    await page.check('#rememberDetails');
    await page.click('button[type=submit]');
    await page.goto('booking/');
    await expect(page.locator('#company')).toHaveValue('Test Co');
    await expect(page.locator('#rememberDetails')).toBeChecked();
    await page.uncheck('#rememberDetails');
    await page.goto('booking/');
    await expect(page.locator('#company')).toHaveValue('');
});

test('careers form validates and falls back to email', async ({ page }) => {
    await setEndpoint(page, '');
    await page.goto('careers/');
    await page.click('button[type=submit]');
    await expect(page.locator('[data-form-errors]')).toContainText('full name');
    await page.fill('#applyName', 'Alex Doe');
    await page.fill('#applySuburb', 'Southport');
    await page.fill('#applyPhone', '0400 000 000');
    await page.fill('#applyEmail', 'alex@example.com');
    await page.selectOption('#applyRole', { index: 1 });
    await page.selectOption('#applyExperience', { index: 2 });
    await page.check('#ticket1');
    await page.click('button[type=submit]');
    await expect(page.locator('[data-form-status]')).toContainText('email app');
    const href = decodeURIComponent(await page.locator('[data-form-status] a').getAttribute('href'));
    expect(href).toContain('Job application: Alex Doe');
    expect(href).toContain('White card: Yes');
});

test('projects filter and image fallback', async ({ page }) => {
    await page.goto('projects/');
    await page.click('[data-filter="industrial"]');
    await expect(page.locator('[data-category]:visible')).toHaveCount(1);
    await page.click('[data-filter="all"]');
    await expect(page.locator('[data-category]:visible')).toHaveCount(4);
    await page.mouse.wheel(0, 3000);
    await expect(page.locator('.project-card.img-failed').first()).toBeVisible();
});

test('FAQ opens', async ({ page }) => {
    await page.goto('services/');
    const item = page.locator('.faq-item').first();
    await item.locator('summary').click();
    await expect(item).toHaveJSProperty('open', true);
});
