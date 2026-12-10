/* Shared behaviour for every page. */
(function () {
    'use strict';

    // Mobile menu toggle
    var toggle = document.querySelector('[data-menu-toggle]');
    var menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;

    var label = toggle.querySelector('.sr-only');

    function setOpen(open) {
        menu.classList.toggle('hidden', !open);
        toggle.setAttribute('aria-expanded', String(open));
        if (label) label.textContent = open ? 'Close main menu' : 'Open main menu';
    }

    toggle.addEventListener('click', function () {
        setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    // Close with Escape and return focus to the button
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
            setOpen(false);
            toggle.focus();
        }
    });

    // Close if the screen grows past the mobile breakpoint
    window.matchMedia('(min-width: 768px)').addEventListener('change', function (e) {
        if (e.matches) setOpen(false);
    });
})();
