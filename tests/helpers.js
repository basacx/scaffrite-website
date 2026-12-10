const PAGES = ['', 'services/', 'projects/', 'booking/', 'careers/', 'privacy/', '404.html'];

// Block third-party requests (hot-linked photos) so tests are fast and stable.
async function blockExternal(page) {
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
}

module.exports = { PAGES, blockExternal };
