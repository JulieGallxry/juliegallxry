(function () {
    'use strict';

    // Fit the big wordmarks to the width of their container
    function fit() {
        var nodes = document.querySelectorAll('.js-fit');
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            var box = el.parentElement;
            var scale = parseFloat(el.getAttribute('data-fit-scale')) || 1;
            el.style.fontSize = '100px';
            var w = el.getBoundingClientRect().width;
            if (!w) continue;
            var cs = window.getComputedStyle(box);
            var inner = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            var target = inner * scale;
            el.style.fontSize = (100 * target / w) + 'px';
        }
    }
    if (document.fonts) {
        if (document.fonts.load) {
            document.fonts.load('700 100px "Instrument Sans"').then(fit, function () {});
        }
        if (document.fonts.addEventListener) {
            document.fonts.addEventListener('loadingdone', fit);
        }
    }
    window.addEventListener('load', fit);
    window.addEventListener('resize', fit);
    fit();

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
