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
})();
