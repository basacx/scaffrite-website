// Site tests: run with `npm test` (builds the site with Jekyll first).
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
    testDir: './tests',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: 0,
    reporter: process.env.CI ? [['github'], ['list']] : 'list',
    use: {
        baseURL: 'http://127.0.0.1:4173/scaffrite-website/',
        trace: 'off'
    },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
        { name: 'phone', use: { ...devices['Pixel 7'] } }
    ],
    webServer: {
        command: 'python3 -m http.server 4173 --bind 127.0.0.1 --directory _test_site',
        url: 'http://127.0.0.1:4173/scaffrite-website/',
        reuseExistingServer: !process.env.CI,
        stdout: 'ignore',
        stderr: 'ignore'
    }
});
