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

    // Animated cursor ------------------------------------------------------
    // Only on devices with a real mouse/trackpad. Everyone else keeps the
    // image cursors set in style.css (or none at all on touch screens).
    var root = document.documentElement;
    var LINKS = 'a, button, label, summary, [role="button"]';
    var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (finePointer) {
        var cur = document.createElement('div');
        cur.className = 'anim-cursor';
        cur.setAttribute('aria-hidden', 'true');
        cur.innerHTML = '<span class="anim-cursor__layer anim-cursor__layer--stripes"></span>' +
                        '<span class="anim-cursor__layer anim-cursor__layer--checker"></span>' +
                        '<span class="anim-cursor__layer anim-cursor__layer--circle"></span>';
        document.body.appendChild(cur);
        root.classList.add('has-anim-cursor');

        var x = -100, y = -100, queued = false, clickTimer;
        function place() {
            queued = false;
            cur.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
        }
        function update(target) {
            var el = target && target.closest ? target : null;
            cur.classList.toggle('is-hover', !!(el && el.closest(LINKS + ', .js-drag')));
            cur.classList.toggle('is-inverted', !!(el && el.closest('.footer')));
        }

        document.addEventListener('mousemove', function (e) {
            x = e.clientX; y = e.clientY;
            cur.classList.add('is-visible');
            update(e.target);
            if (!queued) { queued = true; requestAnimationFrame(place); }
        });
        document.addEventListener('mousedown', function (e) {
            if (e.button !== 0) return;
            if (!e.target.closest || !e.target.closest(LINKS)) return;
            clearTimeout(clickTimer);
            cur.classList.add('is-click');
        });
        document.addEventListener('mouseup', function () {
            clearTimeout(clickTimer);
            // keep the circle up long enough to be seen, then ease back
            clickTimer = setTimeout(function () { cur.classList.remove('is-click'); }, 350);
        });
        document.addEventListener('mouseleave', function () { cur.classList.remove('is-visible'); });
        document.documentElement.addEventListener('mouseleave', function () { cur.classList.remove('is-visible'); });
        window.addEventListener('blur', function () { cur.classList.remove('is-visible'); });
        // after scrolling, the element under the cursor changes without a mousemove
        window.addEventListener('scroll', function () {
            update(document.elementFromPoint(x, y));
        }, { passive: true });
        window.addEventListener('pageshow', function () { cur.classList.remove('is-click'); });
    }

    // Movable hero pieces -------------------------------------------------
    // Drag anything on the first screen except the buttons. Each piece stays
    // at least 48px inside the hero, and the last piece moved comes to the front.
    var pieces = document.querySelectorAll('.js-drag');
    var hero = document.querySelector('.hero');
    var desktop = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)');
    if (pieces.length && hero && desktop && desktop.matches) {
        root.classList.add('can-drag');
        var topZ = 10;
        var KEEP = 48;
        Array.prototype.forEach.call(pieces, function (el) {
            el.addEventListener('pointerdown', function (e) {
                if (e.button !== 0 || !root.classList.contains('can-drag')) return;
                e.preventDefault();
                try { el.setPointerCapture(e.pointerId); } catch (err) {}
                var sx = e.clientX, sy = e.clientY;
                var t = (el.style.translate || '0px 0px').split(' ');
                var bx = parseFloat(t[0]) || 0, by = parseFloat(t[1]) || 0;
                var h = hero.getBoundingClientRect(), r = el.getBoundingClientRect();
                el.classList.add('is-dragging');
                el.style.zIndex = ++topZ;
                root.classList.add('is-dragging');
                if (typeof cur !== 'undefined') cur.classList.add('is-click');
                function move(ev) {
                    var dx = Math.max(h.left - r.right + KEEP, Math.min(h.right - r.left - KEEP, ev.clientX - sx));
                    var dy = Math.max(h.top - r.bottom + KEEP, Math.min(h.bottom - r.top - KEEP, ev.clientY - sy));
                    el.style.translate = (bx + dx) + 'px ' + (by + dy) + 'px';
                }
                function end() {
                    el.removeEventListener('pointermove', move);
                    el.removeEventListener('pointerup', end);
                    el.removeEventListener('pointercancel', end);
                    el.classList.remove('is-dragging');
                    root.classList.remove('is-dragging');
                    if (typeof cur !== 'undefined') setTimeout(function () { cur.classList.remove('is-click'); }, 150);
                }
                el.addEventListener('pointermove', move);
                el.addEventListener('pointerup', end);
                el.addEventListener('pointercancel', end);
            });
        });
        // turn dragging off if the window becomes phone-sized (stacked layout)
        var onChange = function () {
            root.classList.toggle('can-drag', desktop.matches);
            if (!desktop.matches) Array.prototype.forEach.call(pieces, function (el) { el.style.translate = ''; });
        };
        if (desktop.addEventListener) desktop.addEventListener('change', onChange);
    }
})();
