(function () {
    'use strict';

    // Mobile menu
    var toggle = document.querySelector('.js-nav-toggle');
    var bar = document.querySelector('.js-topbar');
    if (toggle && bar) {
        toggle.addEventListener('click', function () {
            var open = bar.classList.toggle('is-open');
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        bar.querySelectorAll('.topbar__nav a').forEach(function (a) {
            a.addEventListener('click', function () {
                bar.classList.remove('is-open');
                toggle.setAttribute('aria-expanded', 'false');
            });
        });
    }

    // Cursor: show the circle when a link or button is clicked, and hold it
    // for a moment so it is visible even on a quick click.
    var root = document.documentElement;
    var clickTimer;
    document.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        if (!e.target.closest || !e.target.closest('a, button, label, summary')) return;
        clearTimeout(clickTimer);
        root.classList.add('is-clicking');
    });
    document.addEventListener('mouseup', function () {
        clearTimeout(clickTimer);
        clickTimer = setTimeout(function () { root.classList.remove('is-clicking'); }, 350);
    });
    window.addEventListener('pageshow', function () { root.classList.remove('is-clicking'); });
})();
