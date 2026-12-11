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

    // Cursor: black square with a trail of coloured squares -------------------
    // Modelled on adamho.com: the cursor is a small black square, and as it
    // moves it drops little squares of random size and colour that disappear
    // from the oldest end. Colours come from this site's palette.
    // Only on devices with a real mouse/trackpad; touch screens are untouched.
    var root = document.documentElement;
    var LINKS = 'a, button, label, summary, [role="button"]';
    var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (finePointer) {
        var cur = document.createElement('div');
        cur.className = 'anim-cursor';
        cur.setAttribute('aria-hidden', 'true');
        document.body.appendChild(cur);
        var trailLayer = document.createElement('div');
        trailLayer.className = 'cursor-trail';
        trailLayer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(trailLayer);
        root.classList.add('has-anim-cursor');

        var css = getComputedStyle(root);
        var TRAIL_COLOURS = ['--yellow', '--green', '--pink', '--orange', '--coral', '--chip', '--chip-in', '--blue']
            .map(function (v) { return css.getPropertyValue(v).trim(); }).filter(Boolean);
        var SPACING = 18;      // px travelled between dropped squares
        var MAX_DOTS = 18;     // longest the trail gets
        var LIFE = 900;        // ms before a square disappears
        var dots = [];
        var x = -100, y = -100, lastX = null, lastY = null, queued = false;

        function place() {
            queued = false;
            cur.style.translate = x + 'px ' + y + 'px';
        }
        function drop(px, py) {
            var d = document.createElement('span');
            var size = 3 + Math.round(Math.random() * 5);              // 3–8px, like the reference
            var c = TRAIL_COLOURS[Math.floor(Math.random() * TRAIL_COLOURS.length)];
            d.className = 'cursor-trail__dot';
            d.style.width = d.style.height = size + 'px';
            d.style.background = c;
            if (Math.random() < 0.45) d.style.opacity = '0.35';          // some squares pale, some strong
            d.style.transform = 'translate3d(' + Math.round(px - size / 2) + 'px,' + Math.round(py - size / 2) + 'px,0)';
            trailLayer.appendChild(d);
            dots.push(d);
            if (dots.length > MAX_DOTS) dots.shift().remove();
            setTimeout(function () {
                var i = dots.indexOf(d);
                if (i !== -1) { dots.splice(i, 1); d.remove(); }
            }, LIFE);
        }
        function update(target) {
            var el = target && target.closest ? target : null;
            cur.classList.toggle('is-hover', !!(el && el.closest(LINKS + ', .js-drag')));
            cur.classList.toggle('is-inverted', !!(el && el.closest('.footer')));
        }

        // pointer events (not mouse events) so the cursor keeps tracking while a piece is dragged
        document.addEventListener('pointermove', function (e) {
            if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
            x = e.clientX; y = e.clientY;
            cur.classList.add('is-visible');
            update(e.target);
            if (!queued) { queued = true; requestAnimationFrame(place); }
            if (calm) return;
            if (lastX === null) { lastX = x; lastY = y; return; }
            var dx = x - lastX, dy = y - lastY, dist = Math.sqrt(dx * dx + dy * dy);
            // drop squares evenly along the path, behind the cursor
            while (dist >= SPACING) {
                lastX += dx / dist * SPACING; lastY += dy / dist * SPACING;
                drop(lastX, lastY);
                dx = x - lastX; dy = y - lastY; dist = Math.sqrt(dx * dx + dy * dy);
            }
        });
        document.addEventListener('pointerdown', function (e) {
            if (e.button === 0) cur.classList.add('is-click');
        });
        document.addEventListener('pointerup', function () {
            setTimeout(function () { cur.classList.remove('is-click'); }, 120);
        });
        function hide() { cur.classList.remove('is-visible'); lastX = lastY = null; }
        document.documentElement.addEventListener('mouseleave', hide);
        window.addEventListener('blur', hide);
        window.addEventListener('scroll', function () { update(document.elementFromPoint(x, y)); }, { passive: true });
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
