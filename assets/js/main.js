/* Shared behaviour for every page. */
(function () {
    'use strict';

    /* ---------- Mobile menu ---------- */

    function initMenu() {
        var toggle = document.querySelector('[data-menu-toggle]');
        var menu = document.getElementById('mobile-menu');
        if (!toggle || !menu) return;

        var label = toggle.querySelector('[data-menu-label]');
        var iconOpen = toggle.querySelector('[data-menu-icon="open"]');
        var iconClose = toggle.querySelector('[data-menu-icon="close"]');

        function isOpen() {
            return toggle.getAttribute('aria-expanded') === 'true';
        }

        function setOpen(open) {
            menu.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
            if (label) label.textContent = open ? 'Close main menu' : 'Open main menu';
            if (iconOpen) iconOpen.hidden = open;
            if (iconClose) iconClose.hidden = !open;
        }

        toggle.addEventListener('click', function () {
            setOpen(!isOpen());
        });

        // Close with Escape and return focus to the button
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && isOpen()) {
                setOpen(false);
                toggle.focus();
            }
        });

        // Close when tapping outside the header
        document.addEventListener('click', function (e) {
            if (isOpen() && !e.target.closest('.site-header')) setOpen(false);
        });

        // Close if the screen grows past the mobile breakpoint
        var wide = window.matchMedia('(min-width: 768px)');
        var onChange = function (e) { if (e.matches) setOpen(false); };
        if (wide.addEventListener) wide.addEventListener('change', onChange);
        else if (wide.addListener) wide.addListener(onChange); // Safari < 14
    }

    /* ---------- Image fallback ---------- */

    // If a project photo can't load, show the branded placeholder instead of
    // a broken image icon.
    function initImageFallback() {
        function fail(img) {
            var card = img.closest('.project-card');
            if (card) card.classList.add('img-failed');
        }
        document.querySelectorAll('.project-card img').forEach(function (img) {
            if (img.complete && img.naturalWidth === 0) fail(img);
            img.addEventListener('error', function () { fail(img); }, { once: true });
        });
    }

    /* ---------- Project filter ---------- */

    function initProjectFilter() {
        var bar = document.querySelector('[data-project-filter]');
        var grid = document.querySelector('[data-project-grid]');
        if (!bar || !grid) return;

        var buttons = bar.querySelectorAll('[data-filter]');
        var cards = grid.querySelectorAll('[data-category]');
        var status = document.querySelector('[data-filter-status]');

        function apply(filter) {
            var shown = 0;
            cards.forEach(function (card) {
                var match = filter === 'all' || card.dataset.category === filter;
                card.hidden = !match;
                if (match) shown++;
            });
            buttons.forEach(function (btn) {
                btn.setAttribute('aria-pressed', String(btn.dataset.filter === filter));
            });
            grid.classList.toggle('is-filtered', filter !== 'all');
            if (status) status.textContent = 'Showing ' + shown + (shown === 1 ? ' project' : ' projects');
        }

        bar.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-filter]');
            if (btn) apply(btn.dataset.filter);
        });

        // Only show the filter when there's more than one category to pick.
        if (buttons.length > 2) bar.hidden = false;
    }

    initMenu();
    initImageFallback();
    initProjectFilter();
})();
