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

    // Movable pieces (drag & drop, all over the homepage) --------------------
    // Drag any marked piece. Links and buttons never move. Each piece stays at
    // least 48px inside its own section; the last piece moved comes to the front.
    var pieces = document.querySelectorAll('.js-drag');
    var desktop = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)');
    var isDesktop = !!(desktop && desktop.matches);
    var KEEP = 48;
    function areaOf(el) { return el.closest('section, .footer') || document.body; }
    function getShift(el) {
        var t = (el.style.translate || '0px 0px').split(' ');
        return [parseFloat(t[0]) || 0, parseFloat(t[1]) || 0];
    }
    function clampShift(el, bx, by, dx, dy) {
        var h = areaOf(el).getBoundingClientRect(), r = el.getBoundingClientRect();
        // r already includes the current shift (bx, by)
        dx = Math.max(h.left - r.right + KEEP, Math.min(h.right - r.left - KEEP, dx));
        dy = Math.max(h.top - r.bottom + KEEP, Math.min(h.bottom - r.top - KEEP, dy));
        return [bx + dx, by + dy];
    }

    if (pieces.length && isDesktop) {
        root.classList.add('can-drag');
        var topZ = 10;
        Array.prototype.forEach.call(pieces, function (el) {
            el.addEventListener('pointerdown', function (e) {
                if (e.button !== 0 || !root.classList.contains('can-drag')) return;
                if (e.target.closest(LINKS)) return;        // never hijack a link or button
                e.preventDefault();
                try { el.setPointerCapture(e.pointerId); } catch (err) {}
                var sx = e.clientX, sy = e.clientY, base = getShift(el);
                el.classList.add('is-dragging');
                el.style.zIndex = ++topZ;
                root.classList.add('is-dragging');
                if (typeof cur !== 'undefined') cur.classList.add('is-click');
                // measure once at the start of the drag
                var h = areaOf(el).getBoundingClientRect(), r0 = el.getBoundingClientRect();
                var move = function (ev) {
                    var dx = Math.max(h.left - r0.right + KEEP, Math.min(h.right - r0.left - KEEP, ev.clientX - sx));
                    var dy = Math.max(h.top - r0.bottom + KEEP, Math.min(h.bottom - r0.top - KEEP, ev.clientY - sy));
                    el.style.translate = (base[0] + dx) + 'px ' + (base[1] + dy) + 'px';
                };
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
        var onChange = function () {
            root.classList.toggle('can-drag', desktop.matches);
            if (!desktop.matches) Array.prototype.forEach.call(pieces, function (el) { el.style.translate = ''; });
        };
        if (desktop.addEventListener) desktop.addEventListener('change', onChange);
    }

    // Reshuffle on every visit ------------------------------------------------
    // The decorative shapes land somewhere new (near their Figma spot) each load.
    if (isDesktop && document.body.classList.contains('shuffle-shapes')) {
        var hero0 = document.querySelector('.hero');
        var unit = hero0 ? hero0.offsetHeight / 820 : 1;     // 1 design px on this screen
        var REACH = 90 * unit;
        var shapes = Array.prototype.map.call(document.querySelectorAll('.js-shuffle'), function (el) {
            var dx = (Math.random() * 2 - 1) * REACH, dy = (Math.random() * 2 - 1) * REACH;
            return [el, clampShift(el, 0, 0, dx, dy)];
        });
        // glide in from the Figma position, one after another
        requestAnimationFrame(function () {
            shapes.forEach(function (pair, i) {
                var el = pair[0];
                el.classList.add('is-shuffling');
                el.style.transitionDelay = (0.2 + i * 0.07) + 's';
                el.style.translate = pair[1][0] + 'px ' + pair[1][1] + 'px';
                setTimeout(function () { el.classList.remove('is-shuffling'); el.style.transitionDelay = ''; }, 2200);
            });
        });
    }

    // Letters change colour on hover -------------------------------------------
    if (document.body.classList.contains('letter-colors') && window.matchMedia && window.matchMedia('(hover: hover)').matches) {
        var palette = ['var(--yellow)', 'var(--green)', 'var(--pink)', 'var(--orange)', 'var(--coral)', 'var(--chip)', 'var(--chip-in)', 'var(--blue)'];
        // The JULIE GALLXRY wordmarks only use the colours on the first screen:
        // the yellow box, green square, pink + mint square and orange button.
        var heroPalette = ['var(--yellow)', 'var(--green)', 'var(--chip)', 'var(--chip-in)', 'var(--orange)'];
        Array.prototype.forEach.call(document.querySelectorAll('.js-letters'), function (el) {
            var colours = el.matches('.hero__wordmark, .footer__wordmark') ? heroPalette : palette;
            var text = el.textContent;
            if (!el.getAttribute('aria-hidden')) el.setAttribute('aria-label', text.trim());
            el.textContent = '';
            text.split(/(\s+)/).forEach(function (word) {
                if (!word) return;
                if (/^\s+$/.test(word)) { el.appendChild(document.createTextNode(word)); return; }
                var w = document.createElement('span');
                w.className = 'ltr-word';
                w.setAttribute('aria-hidden', 'true');
                Array.prototype.forEach.call(word, function (ch) {
                    var l = document.createElement('span');
                    l.className = 'ltr';
                    l.textContent = ch;
                    w.appendChild(l);
                });
                el.appendChild(w);
            });
            el.addEventListener('mouseover', function (e) {
                var l = e.target.closest && e.target.closest('.ltr');
                if (!l || root.classList.contains('is-dragging')) return;
                var c = colours[Math.floor(Math.random() * colours.length)];
                if (l.style.color === c) c = colours[(colours.indexOf(c) + 1) % colours.length];
                l.style.color = c;
                clearTimeout(l._t);
                l._t = setTimeout(function () { l.style.color = ''; }, 700);
            });
        });
    }
})();
