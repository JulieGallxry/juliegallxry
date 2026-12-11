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
    // Matched to adamho.com (measured in the browser):
    //  - a 10px square, black at 80% opacity, that follows the mouse with a
    //    tiny 0.05s glide;
    //  - every mouse movement drops one square, 3-8px, at 80% opacity, in a
    //    random palette colour. Each square stays put on the page (it scrolls
    //    with the content) and vanishes 1.2s later;
    //  - over links and buttons the normal pointing hand appears as well;
    //  - nothing changes on click.
    // Colours come from this site's palette. Touch screens are untouched.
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
        var LIFE = 1200;       // ms each square stays (same as adamho.com)
        var MAX_DOTS = 150;    // safety cap
        var dots = [];
        var x = -100, y = -100, queued = false;

        function place() {
            queued = false;
            cur.style.translate = x + 'px ' + y + 'px';
        }
        function drop(pageX, pageY) {
            var d = document.createElement('span');
            var size = 3 + Math.random() * 5;                           // 3-8px
            d.className = 'cursor-trail__dot';
            d.style.width = d.style.height = size.toFixed(2) + 'px';
            d.style.background = TRAIL_COLOURS[Math.floor(Math.random() * TRAIL_COLOURS.length)];
            d.style.translate = (pageX - size / 2).toFixed(1) + 'px ' + (pageY - size / 2).toFixed(1) + 'px';
            trailLayer.appendChild(d);
            dots.push(d);
            if (dots.length > MAX_DOTS) dots.shift().remove();
            setTimeout(function () {
                var i = dots.indexOf(d);
                if (i !== -1) dots.splice(i, 1);
                d.remove();
            }, LIFE);
        }
        function update(target) {
            var el = target && target.closest ? target : null;
            cur.classList.toggle('is-inverted', !!(el && el.closest('.footer')));
        }

        // pointer events (not mouse events) so the cursor keeps tracking while a piece is dragged
        document.addEventListener('pointermove', function (e) {
            if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
            x = e.clientX; y = e.clientY;
            cur.classList.add('is-visible');
            update(e.target);
            if (!queued) { queued = true; requestAnimationFrame(place); }
            if (!calm) drop(e.pageX, e.pageY);                          // one square per movement
        });
        function hide() { cur.classList.remove('is-visible'); }
        document.documentElement.addEventListener('mouseleave', hide);
        window.addEventListener('blur', hide);
        window.addEventListener('scroll', function () { update(document.elementFromPoint(x, y)); }, { passive: true });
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
        // JULIE GALLXRY wordmark: letters flash only yellow or black.
        // (In the dark footer black wouldn't show, so the footer wordmark flashes yellow only.)
        var heroPalette = ['var(--yellow)', '#111111'];
        var footerPalette = ['var(--yellow)'];
        // Terminal-style scramble for the JULIE GALLXRY wordmarks: a hovered letter
        // cycles through random characters before landing back on itself.
        var scrambles = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>_?!';
        function scramble(l, duration) {
            if (l._scrambling || !l._orig) {
                if (!l._orig) l._orig = l.textContent;
                if (l._scrambling) return;
            }
            var orig = l._orig;
            if (!orig.trim()) return;
            l._scrambling = true;
            // hold the letter's width so the name doesn't jiggle while characters change
            var w = l.getBoundingClientRect().width;
            l.style.display = 'inline-block';
            l.style.width = w + 'px';
            l.style.textAlign = 'center';
            var start = performance.now(), last = 0;
            (function tick(now) {
                if (now - start >= duration) {
                    l.textContent = orig;
                    l.style.display = l.style.width = l.style.textAlign = '';
                    l._scrambling = false;
                    return;
                }
                if (now - last > 45) {                       // new character about every 45ms
                    l.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
                    last = now;
                }
                requestAnimationFrame(tick);
            })(start);
        }
        Array.prototype.forEach.call(document.querySelectorAll('.js-letters'), function (el) {
            var colours = el.matches('.hero__wordmark') ? heroPalette : el.matches('.footer__wordmark') ? footerPalette : palette;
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
                if (scrambles && el.matches('.hero__wordmark, .footer__wordmark')) {
                    // terminal-style: this letter and its neighbours flicker, then settle
                    var all = el.querySelectorAll('.ltr');
                    var i = Array.prototype.indexOf.call(all, l);
                    [0, -1, 1, -2, 2].forEach(function (off, k) {
                        var n = all[i + off];
                        if (n) scramble(n, 260 + k * 70);
                    });
                }
            });
        });
    }

    // Yellow box slideshow --------------------------------------------------------
    // Cross-fades through the images inside the yellow box. Visitors who prefer
    // reduced motion just see the first image.
    Array.prototype.forEach.call(document.querySelectorAll('[data-slideshow]'), function (box) {
        var slides = box.querySelectorAll('.hero__img');
        if (!slides.length) return;
        var current = 0;
        Array.prototype.forEach.call(slides, function (img, i) { img.classList.toggle('is-active', i === 0); });
        if (slides.length < 2) return;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var seconds = parseFloat(box.getAttribute('data-speed')) || 2.5;
        seconds = Math.min(Math.max(seconds, 0.8), 20);
        setInterval(function () {
            if (document.hidden) return;
            var next = (current + 1) % slides.length;
            var img = slides[next];
            if (img.loading === 'lazy') img.loading = 'eager';      // make sure it has loaded
            slides[current].classList.remove('is-active');
            img.classList.add('is-active');
            current = next;
        }, seconds * 1000);
    });

    // Yellow box video ---------------------------------------------------------
    // Always silent. Visitors who prefer reduced motion see the still frame.
    Array.prototype.forEach.call(document.querySelectorAll('.hero__video'), function (v) {
        v.muted = true; v.defaultMuted = true; v.volume = 0;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            v.removeAttribute('autoplay'); v.pause();
            return;
        }
        var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
        play();
        document.addEventListener('visibilitychange', function () { if (!document.hidden) play(); });
    });
})();
