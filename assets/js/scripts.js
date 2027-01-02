(function () {
    'use strict';

    // Play page: every letter of the wordmark becomes its own movable piece
    (function () {
        var wm = document.querySelector('.play .hero__wordmark');
        if (!wm) return;
        var text = wm.textContent;
        wm.classList.remove('js-drag');
        wm.setAttribute('aria-label', text);
        wm.textContent = '';
        Array.prototype.forEach.call(text, function (ch) {
            var sp = document.createElement('span');
            sp.className = 'play-letter' + (ch.trim() ? ' js-drag' : '');
            sp.setAttribute('aria-hidden', 'true');
            sp.textContent = ch;
            wm.appendChild(sp);
        });
    })();

    // Mobile menu
    var toggle = document.querySelector('.js-nav-toggle');
    var bar = document.querySelector('.js-topbar');
    if (toggle && bar) {
        toggle.addEventListener('click', function () {
            var open = bar.classList.toggle('is-open');
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        var close = function () { bar.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); };
        bar.querySelectorAll('.topbar__nav a').forEach(function (a) { a.addEventListener('click', close); });
        document.addEventListener('click', function (e) { if (bar.classList.contains('is-open') && !bar.contains(e.target)) close(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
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

    // The DRAG bubble is a hint: it shows on the first hover over a movable
    // piece only, and never again once they've dragged something
    // (remembered in their browser, so returning visitors aren't nagged).
    var BUBBLE_LIMIT = 1;            // show it on the very first hover only
    var BUBBLE_DELAY = 350;          // ms the cursor must rest on a piece before it shows
    var bubbleTimer = null;
    var bubbleShows = 0;
    var dragLearned = false;
    try { dragLearned = localStorage.getItem('jg-drag-learned') === '1'; } catch (err) {}
    function learnDrag() {
        dragLearned = true;
        try { localStorage.setItem('jg-drag-learned', '1'); } catch (err) {}
    }
    var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (finePointer) {
        var cur = document.createElement('div');
        cur.className = 'anim-cursor';
        cur.setAttribute('aria-hidden', 'true');
        // speech bubble shown next to the cursor over anything that can be dragged
        cur.innerHTML = '<span class="anim-cursor__bubble">Drag</span>';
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
            cur.classList.toggle('is-inverted', !!(el && el.closest('.footer, .wall')));
            var canDrag = root.classList.contains('can-drag') && !!(el && el.closest('.js-drag')) && !(el && el.closest(LINKS));
            var wantBubble = canDrag && !root.classList.contains('is-dragging') && !dragLearned;
            if (!wantBubble) {
                clearTimeout(bubbleTimer); bubbleTimer = null;
                cur.classList.remove('is-over-drag');
            } else if (!cur.classList.contains('is-over-drag') && !bubbleTimer && bubbleShows < BUBBLE_LIMIT) {
                // only count it once the cursor has rested on a piece for a moment,
                // so just passing over the big name on the way down doesn't use it up
                bubbleTimer = setTimeout(function () {
                    bubbleTimer = null;
                    if (dragLearned || root.classList.contains('is-dragging')) return;
                    bubbleShows++;
                    cur.classList.add('is-over-drag');
                }, BUBBLE_DELAY);
            }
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
        var topZ = 3000;   /* above the showreel photos */
        var nudged = false;
        var calmNudge = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var bindDrag = function (el) {
            el.addEventListener('pointerdown', function (e) {
                if (e.button !== 0 || !root.classList.contains('can-drag')) return;
                if (e.target.closest(LINKS)) return;        // never hijack a link or button
                e.preventDefault();
                try { el.setPointerCapture(e.pointerId); } catch (err) {}
                var sx = e.clientX, sy = e.clientY, base = getShift(el);
                el.classList.add('is-dragging');
                el.style.zIndex = ++topZ;
                root.classList.add('is-dragging');
                if (typeof cur !== 'undefined') { cur.classList.add('is-click'); cur.classList.remove('is-over-drag'); }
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
                    if (typeof cur !== 'undefined') {
                        setTimeout(function () { cur.classList.remove('is-click'); }, 150);
                    }
                    // only count it as a real drag if the piece actually moved
                    var now = getShift(el);
                    if (Math.abs(now[0] - base[0]) + Math.abs(now[1] - base[1]) > 12) {
                        if (typeof learnDrag === 'function') learnDrag();
                        // 1. after the first drag, nudge visitors toward the work
                        if (!nudged && el.closest('.hero')) {
                            nudged = true;
                            var btn = document.querySelector('.hero__btn');
                            if (btn && !calmNudge) setTimeout(function () {
                                btn.classList.remove('is-nudge'); void btn.offsetWidth; btn.classList.add('is-nudge');
                                setTimeout(function () { btn.classList.remove('is-nudge'); }, 1400);
                            }, 300);
                        }
                    }
                }
                el.addEventListener('pointermove', move);
                el.addEventListener('pointerup', end);
                el.addEventListener('pointercancel', end);
            });
        };
        Array.prototype.forEach.call(pieces, bindDrag);
        window.jgBindDrag = bindDrag;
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
        Array.prototype.forEach.call(document.querySelectorAll('.js-letters'), function (el) {
            var colours = palette;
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
                l._t = setTimeout(function () { l.style.color = ''; }, 1100);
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

/* ---------- Featured work strips: drag sideways with the mouse ------------
   Trackpads, touch and shift-scroll already move the strips natively; this
   lets a mouse grab a strip and pull it, with a little glide on release. */
(function () {
    var strips = document.querySelectorAll('.feat__strip');
    if (!strips.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    Array.prototype.forEach.call(strips, function (strip) {
        var down = false, moved = false, startX = 0, startLeft = 0, lastX = 0, lastT = 0, vel = 0, raf = 0, id = null;

        strip.addEventListener('pointerdown', function (e) {
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            cancelAnimationFrame(raf);
            down = true; moved = false; id = e.pointerId;
            startX = lastX = e.clientX; startLeft = strip.scrollLeft; lastT = performance.now(); vel = 0;
        });
        strip.addEventListener('pointermove', function (e) {
            if (!down || e.pointerId !== id) return;
            var dx = e.clientX - startX;
            if (!moved && Math.abs(dx) > 5) {
                moved = true; strip.classList.add('is-grabbing');
                try { strip.setPointerCapture(id); } catch (err) {}
            }
            if (!moved) return;
            strip.scrollLeft = startLeft - dx;
            var now = performance.now(), dt = Math.max(1, now - lastT);
            vel = (lastX - e.clientX) / dt; lastX = e.clientX; lastT = now;
            e.preventDefault();
        });
        function end(e) {
            if (!down || (e && e.pointerId !== id)) return;
            down = false;
            if (!moved) return;
            setTimeout(function () { strip.classList.remove('is-grabbing'); }, 0);
            if (reduce) return;
            var v = vel * 16;                     /* px per frame */
            (function glide() {
                if (Math.abs(v) < 0.4) return;
                strip.scrollLeft += v; v *= 0.93;
                raf = requestAnimationFrame(glide);
            })();
        }
        strip.addEventListener('pointerup', end);
        strip.addEventListener('pointercancel', end);
        /* a drag should never count as a click on a link inside the strip */
        strip.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
        strip.addEventListener('dragstart', function (e) { e.preventDefault(); });
    });
})();

/* ---------- About page: scramble headlines, soft reveal, count-up ------- */
(function () {
    var page = document.querySelector('main.ab');
    if (!page) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.add('ab-js');
    var GLYPHS = '=!<>_/{}[]#%*+?;:';

    function scramble(el) {
        if (reduce || el.__busy || el.__played) return;   /* plays once per visit */
        el.__played = true;
        var target = el.getAttribute('data-text') || el.textContent;
        el.setAttribute('data-text', target);
        el.__busy = true;
        var start = performance.now(), dur = Math.min(1400, 300 + target.length * 45);
        (function frame(now) {
            var t = Math.min(1, (now - start) / dur), done = Math.floor(t * target.length), out = '';
            for (var i = 0; i < target.length; i++) {
                var ch = target[i];
                out += (i < done || ch === ' ') ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
            }
            el.textContent = out;
            if (t < 1) requestAnimationFrame(frame); else { el.textContent = target; el.__busy = false; }
        })(start);
    }
    function count(el) {
        if (el.__done) return; el.__done = true;
        var raw = (el.getAttribute('data-to') || '').trim();
        if (!/^\d+$/.test(raw)) return;               /* words, ∞, 99+ … just show as typed */
        var to = +raw, pad = raw.length > 1 && raw[0] === '0' ? raw.length : 0;
        var fmt = function (n) { n = String(n); while (n.length < pad) n = '0' + n; return n; };
        if (reduce) { el.textContent = fmt(to); return; }
        var start = performance.now(), dur = 1100;
        (function frame(now) {
            var t = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - t, 3);
            el.textContent = fmt(Math.round(e * to));
            if (t < 1) requestAnimationFrame(frame);
        })(start);
    }

    var scr = page.querySelectorAll('.js-scramble');
    var rv = page.querySelectorAll('.rv');
    var nums = page.querySelectorAll('.js-count');
    if (!('IntersectionObserver' in window)) {
        Array.prototype.forEach.call(rv, function (el) { el.classList.add('is-in'); });
        return;
    }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            var el = en.target;
            if (el.classList.contains('rv')) el.classList.toggle('is-in', en.isIntersecting);
            if (en.isIntersecting && el.classList.contains('js-scramble')) scramble(el);
            if (en.isIntersecting && el.classList.contains('js-count')) count(el);
        });
    }, { rootMargin: '-12% 0px -12% 0px', threshold: 0.15 });
    [].concat([].slice.call(scr), [].slice.call(rv), [].slice.call(nums)).forEach(function (el) { io.observe(el); });
})();

/* ---------- Floating dock: mark the page you're on, sliding white pill ---- */
(function () {
    var dock = document.querySelector('.ph-dock');
    if (!dock) return;
    var links = dock.querySelectorAll('a'), pill = dock.querySelector('.ph-dock__pill'), current = null;
    var path = location.pathname.replace(/index\.html$/, '').replace(/\/+$/, '/') || '/';
    function moveTo(a) {
        if (!pill) return;
        if (!a) { dock.classList.remove('has-pill'); return; }
        pill.style.left = a.offsetLeft + 'px';
        pill.style.width = a.offsetWidth + 'px';
        dock.classList.add('has-pill');
    }
    function mark() {
        current = null;
        Array.prototype.forEach.call(links, function (a) {
            var u; try { u = new URL(a.href); } catch (e) { return; }
            var samePath = u.pathname.replace(/\/+$/, '/') === path;
            /* on the homepage, Work is "you are here" unless you've jumped to Contact */
            var here = samePath && (u.hash ? (u.hash === location.hash || (u.hash === '#work' && location.hash !== '#contact')) : !location.hash);
            /* project pages count as Work */
            if (!here && document.querySelector('.pj') && u.pathname.replace(/\/+$/, '/') === '/work/') here = true;
            if (here) { a.setAttribute('aria-current', 'page'); current = a; } else a.removeAttribute('aria-current');
        });
        moveTo(current);
    }
    Array.prototype.forEach.call(links, function (a) {
        a.addEventListener('mouseenter', function () { moveTo(a); });
        a.addEventListener('focus', function () { moveTo(a); });
    });
    dock.addEventListener('mouseleave', function () { moveTo(current); });
    mark();
    window.addEventListener('hashchange', mark);
    window.addEventListener('resize', function () { moveTo(current); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveTo(current); });
})();

/* ---------- Header clocks: Julie's time (Pacific) and the visitor's ------- */
(function () {
    var pt = document.querySelector('.js-clock-pt'), you = document.querySelector('.js-clock-you');
    if (!pt && !you) return;
    function fmt(opts) { try { return new Intl.DateTimeFormat('en-GB', Object.assign({ hour: '2-digit', minute: '2-digit' }, opts)).format(new Date()); } catch (e) { return ''; } }
    function tick() {
        if (pt) pt.textContent = fmt({ timeZone: 'America/Los_Angeles' });
        if (you) you.textContent = fmt({});
    }
    tick(); setInterval(tick, 20000);
})();

/* ---------- Motion [On]/[Off]: pauses the showreel, trail and floating bits - */
(function () {
    var btn = document.querySelector('.js-motion');
    if (!btn) return;
    var root = document.documentElement, state = btn.querySelector('.js-motion-state');
    function set(off) {
        root.classList.toggle('motion-off', off);
        window.jgMotionOff = off;
        btn.setAttribute('aria-pressed', off ? 'true' : 'false');
        if (state) state.textContent = off ? '[Off]' : '[On]';
    }
    var saved = null;
    try { saved = localStorage.getItem('jg-motion'); } catch (e) {}
    set(saved === 'off');
    btn.addEventListener('click', function () {
        var off = !root.classList.contains('motion-off');
        set(off);
        try { localStorage.setItem('jg-motion', off ? 'off' : 'on'); } catch (e) {}
    });
})();

/* ---------- Homepage: rows / list view and the Filter button -------------- */
(function () {
    var work = document.querySelector('.wk-grid') || document.querySelector('.work');
    var views = document.querySelectorAll('.js-view');
    Array.prototype.forEach.call(views, function (btn) {
        btn.addEventListener('click', function () {
            var list = btn.getAttribute('data-view') === 'list';
            if (work) work.classList.toggle('is-list', list);
            Array.prototype.forEach.call(views, function (b) { var on = b === btn; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
            if (work) work.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
    var fbtn = document.querySelector('.js-ph-filter'), menu = document.getElementById('ph-filter-menu');
    if (!fbtn || !menu) return;
    fbtn.addEventListener('click', function () {
        var open = menu.hasAttribute('hidden');
        if (open) menu.removeAttribute('hidden'); else menu.setAttribute('hidden', '');
        fbtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    var chips = menu.querySelectorAll('.ph-chip'), feats = document.querySelectorAll('.feat, .wk-card');
    Array.prototype.forEach.call(chips, function (chip) {
        chip.addEventListener('click', function () {
            var cat = chip.getAttribute('data-cat');
            Array.prototype.forEach.call(chips, function (c) { c.classList.toggle('is-on', c === chip); });
            Array.prototype.forEach.call(feats, function (f) {
                if (cat === 'All' || f.getAttribute('data-cat') === cat) f.removeAttribute('hidden'); else f.setAttribute('hidden', '');
            });
            fbtn.textContent = cat === 'All' ? 'Filter' : cat;
            if (work) work.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
})();

/* ---------- Homepage showreel (MUDA-style pile) ---------------------------
   New work drops onto a pile near the centre every second. Older photos sink
   back (shrinking towards the middle) and the whole pile leans towards the
   cursor, the newest layers moving most. Photos someone drags stay put. */
(function () {
    var stage = document.querySelector('.js-reel');
    if (!stage) return;
    var pics = [].slice.call(stage.querySelectorAll('.mh__pic'));
    var nameEl = document.querySelector('.js-reel-name');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* phones get a full-screen flipbook instead of the pile */
    /* phone layout is decided by the screen, not the photo area (which is narrow on laptops too) */
    var PHONE = window.matchMedia ? window.matchMedia('(max-width: 899px)').matches : window.innerWidth < 900;
    var flip = PHONE;
    if (flip) stage.classList.add('is-flip');
    var SPEED = flip ? 1100 : 1000, MAX = flip ? 2 : 8;
    var PAGES = { 'Loom': 'loom', 'Alka Seltzer': 'alka-seltzer', 'Kultura': 'kultura', 'Chronos': 'chronos', 'Drift & Glow': 'drift-glow', 'Paper Club': 'paper-club' };
    var i = 0, z = 1, shown = [], paused = 0;
    var mx = 0, my = 0, ex = 0, ey = 0;
    var AMP = PHONE ? 14 : 46;   /* how far the pile leans/sways */              /* cursor target and eased value, -1…1 */
    function parked(img) { return !!(img.__parked || img.style.translate); }
    /* grabbing a photo parks it: it stops sinking so it stays exactly where it's dropped */
    stage.addEventListener('pointerdown', function (e) {
        paused = Date.now() + 2500;
        var img = e.target.closest && e.target.closest('.mh__pic');
        if (img) img.__parked = true;
    });
    /* flipbook: tapping the photo opens that project */
    stage.addEventListener('click', function () {
        if (!flip || !shown.length) return;
        var slug = PAGES[shown[shown.length - 1].getAttribute('data-name')];
        window.location.href = '/' + (slug || 'work') + '/';
    });
    /* a click without a drag lets the photo carry on sinking */
    stage.addEventListener('pointerup', function (e) {
        var img = e.target.closest && e.target.closest('.mh__pic');
        if (img && !img.style.translate) img.__parked = false;
    });
    function place(img) {
        if (flip) {
            img.style.left = img.style.top = '0px';
            img.style.width = img.style.height = '100%';
            img.style.transform = '';
            img.style.zIndex = ++z;
            img.__born = performance.now();
            img.__parked = false;
            return;
        }
        var W = stage.clientWidth, H = stage.clientHeight;
        var k = parseFloat(img.getAttribute('data-scale')) || 1;   /* some photos are set to show smaller */
        var phone = PHONE;
        var h = H * (phone ? 0.24 + Math.random() * 0.12 : 0.5 + Math.random() * 0.38) * k;
        var ratio = (img.naturalWidth && img.naturalHeight) ? img.naturalWidth / img.naturalHeight : 1.4;
        var w = Math.min(h * ratio, W * (phone ? 0.74 : 0.62) * k); h = w / ratio;
        /* land near the middle, like a pile */
        var left = (W - w) / 2 + (Math.random() - 0.5) * W * (phone ? 0.2 : 0.42);
        var top = (H - h) / 2 + (Math.random() - 0.5) * H * (phone ? 0.22 : 0.36);
        if (phone) {   /* on a phone, keep every photo fully on screen */
            left = Math.max(0, Math.min(W - w, left));
            top = Math.max(0, Math.min(H - h, top));
        } else {
            left = Math.max(-w * 0.08, Math.min(W - w * 0.92, left));
            top = Math.max(-h * 0.06, Math.min(H - h * 0.94, top));
        }
        img.style.width = w + 'px';
        img.style.left = left + 'px';
        img.style.top = top + 'px';
        /* shrink towards the centre of the band */
        img.style.transformOrigin = (W / 2 - left) + 'px ' + (H / 2 - top) + 'px';
        img.style.transform = '';
        img.style.zIndex = ++z;
        img.__born = performance.now();
        img.__parked = false;
    }
    function show(force) {
        if (!force && (Date.now() < paused || window.jgMotionOff)) return;
        var img = null;
        for (var t = 0; t < pics.length && !img; t++) {
            var cand = pics[i % pics.length]; i++;
            if (!(parked(cand) && cand.classList.contains('is-on'))) img = cand;   /* skip photos someone parked */
        }
        if (!img) return;
        img.style.translate = '';
        if (img.loading === 'lazy') img.loading = 'eager';
        var go = function () {
            place(img); img.classList.add('is-on');
            if (nameEl) nameEl.textContent = img.getAttribute('data-name');
            shown = shown.filter(function (s) { return s !== img; });
            shown.push(img);
            while (shown.length > MAX) {
                var old = shown.shift();
                if (parked(old)) continue;           /* moved photos stay */
                old.classList.remove('is-on');
                old.style.transform = '';
            }
        };
        if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
    }
    /* with motion off or reduced, lay out a still pile instead of an empty band */
    for (var k = 0; k < 4; k++) show(true);
    if (reduce) {
        /* Reduce Motion is on (common on iPhones): new work still lands on the pile, but nothing sways or sinks */
        var calm = setInterval(show, SPEED * 1.8);
        document.addEventListener('visibilitychange', function () {
            clearInterval(calm);
            if (!document.hidden) calm = setInterval(show, SPEED * 1.8);
        });
        return;
    }

    var band = stage.closest('.mh') || stage;
    if (flip) {
        var ft = setInterval(show, SPEED);
        document.addEventListener('visibilitychange', function () {
            clearInterval(ft);
            if (!document.hidden) ft = setInterval(show, SPEED);
        });
        return;
    }
    var hovering = false;    /* a real cursor is over the band */
    band.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        hovering = true;
        var r = band.getBoundingClientRect();
        mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    band.addEventListener('pointerleave', function () { hovering = false; });

    function frame(now) {
        if (!window.jgMotionOff) {
            /* no cursor (phones, or the mouse is elsewhere): the pile sways gently on its own */
            if (!hovering) {
                var t = now / 1000;
                mx = Math.sin(t * 0.55) * 0.75 + Math.sin(t * 0.21) * 0.25;
                my = Math.sin(t * 0.37 + 1.3) * 0.6;
            }
            ex += (mx - ex) * 0.08; ey += (my - ey) * 0.08;
            var n = shown.length;
            for (var j = 0; j < n; j++) {
                var img = shown[j];
                if (parked(img) || !img.classList.contains('is-on')) continue;
                var depth = n - 1 - j;                         /* 0 = newest, on top */
                var age = (now - (img.__born || now)) / 1000;
                var sc = Math.min(1, Math.max(0.7, 1 - age * 0.04));        /* sinks back slowly */
                var f = 1 / (1 + depth * 0.45);                /* top layers lean the most */
                img.style.transform = 'translate3d(' + (ex * AMP * f).toFixed(1) + 'px,' + (ey * AMP * 0.65 * f).toFixed(1) + 'px,0) scale(' + sc.toFixed(4) + ')';
            }
        }
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    var timer = setInterval(show, SPEED);
    document.addEventListener('visibilitychange', function () {
        clearInterval(timer);
        if (!document.hidden) timer = setInterval(show, SPEED);
    });
})();

/* ---------- Index filter ------------------------------------------------- */
(function () {
    var btn = document.querySelector('.js-filter-toggle');
    var box = document.getElementById('ix-chips');
    if (!btn || !box) return;
    btn.addEventListener('click', function () {
        var open = box.hasAttribute('hidden');
        if (open) box.removeAttribute('hidden'); else box.setAttribute('hidden', '');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    var chips = box.querySelectorAll('.ix-chip'), cards = document.querySelectorAll('.ix-card');
    Array.prototype.forEach.call(chips, function (chip) {
        chip.addEventListener('click', function () {
            var cat = chip.getAttribute('data-cat');
            Array.prototype.forEach.call(chips, function (c) { c.classList.toggle('is-on', c === chip); });
            Array.prototype.forEach.call(cards, function (card) {
                if (cat === 'All' || card.getAttribute('data-cat') === cat) card.removeAttribute('hidden'); else card.setAttribute('hidden', '');
            });
        });
    });
})();

/* ---------- Play page controls ------------------------------------------- */
(function () {
    var hero = document.querySelector('.play .hero');
    if (!hero) return;
    var COLORS = ['var(--yellow)', 'var(--pink)', 'var(--green)', 'var(--orange)', 'var(--blue)', 'var(--coral)'];
    function pieces() { return hero.querySelectorAll('.js-drag'); }
    function clampInto(el, dx, dy) {
        var h = hero.getBoundingClientRect(), r = el.getBoundingClientRect(), K = 48;
        var t = (el.style.translate || '0px 0px').split(' '), bx = parseFloat(t[0]) || 0, by = parseFloat(t[1]) || 0;
        dx = Math.max(h.left - r.right + K, Math.min(h.right - r.left - K, dx));
        dy = Math.max(h.top - r.bottom + K, Math.min(h.bottom - r.top - K, dy));
        return (bx + dx) + 'px ' + (by + dy) + 'px';
    }
    function glide(el) { el.classList.add('is-shuffling'); setTimeout(function () { el.classList.remove('is-shuffling'); }, 1200); }
    var add = hero.querySelector('.js-play-add'), shuf = hero.querySelector('.js-play-shuffle'), reset = hero.querySelector('.js-play-reset');
    if (add) add.addEventListener('click', function () {
        var sq = document.createElement('i');
        sq.className = 'play-sq js-drag';
        sq.setAttribute('aria-hidden', 'true');
        sq.style.setProperty('--c', COLORS[(Math.random() * COLORS.length) | 0]);
        var s = 40 + Math.random() * 110;
        sq.style.width = sq.style.height = s + 'px';
        sq.style.left = (10 + Math.random() * 75) + '%';
        sq.style.top = (10 + Math.random() * 70) + '%';
        hero.appendChild(sq);
        if (window.jgBindDrag) window.jgBindDrag(sq);
    });
    if (shuf) shuf.addEventListener('click', function () {
        var W = hero.clientWidth, H = hero.clientHeight;
        Array.prototype.forEach.call(pieces(), function (el) {
            glide(el);
            el.style.translate = clampInto(el, (Math.random() - 0.5) * W * 0.6, (Math.random() - 0.5) * H * 0.6);
        });
    });
    if (reset) reset.addEventListener('click', function () {
        Array.prototype.forEach.call(hero.querySelectorAll('.play-sq'), function (el) { el.remove(); });
        Array.prototype.forEach.call(pieces(), function (el) { glide(el); el.style.translate = ''; el.style.zIndex = ''; });
    });
})();

/* ---------- Homepage: header + white band + ticker fill the first screen -- */
(function () {
    var band = document.querySelector('.mh'), head = document.querySelector('.ph-head'), tick = document.querySelector('.mh-tick');
    if (!band) return;
    var lastW = 0;
    function fit(force) {
        /* phones fire resize while the address bar slides; only refit when the width changes */
        if (!force && window.innerWidth === lastW) return;
        lastW = window.innerWidth;
        var h = window.innerHeight - (head ? head.offsetHeight : 0) - (tick ? tick.offsetHeight : 0);
        band.style.height = Math.max(window.innerWidth < 900 ? 420 : 380, h) + 'px';
    }
    fit(true);
    window.addEventListener('resize', function () { fit(false); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(true); });
})();

/* Project pages: fit the big title to the width of the page */
(function () {
    var t = document.querySelector('.js-pj-title');
    if (!t) return;
    /* the stylesheet already sizes these; only older browsers and other pages need this */
    if (t.classList.contains('pj-title--fit') && window.CSS && CSS.supports && CSS.supports('width', '1cqw')) return;
    var inner = document.createElement('span');
    inner.className = 'pj-title__in';
    while (t.firstChild) inner.appendChild(t.firstChild);
    t.appendChild(inner);
    var lastW = 0;
    function fit() {
        var w = window.innerWidth;
        if (w === lastW) return;
        lastW = w;
        t.style.fontSize = '';
        var max = parseFloat(getComputedStyle(t).fontSize);
        var avail = t.clientWidth;
        var hero = t.parentElement;
        var oneWord = !inner.querySelector('br') && !/\s/.test((inner.textContent || '').trim());
        var maxH = hero.clientHeight * (oneWord ? 0.42 : 0.74);
        var size = max;
        t.style.fontSize = size + 'px';
        size = Math.max(24, size * Math.min(avail / inner.offsetWidth, maxH / inner.offsetHeight) * (oneWord ? 0.8 : 0.98));
        t.style.fontSize = size + 'px';
        var guard = 40;
        while (guard-- && (inner.offsetWidth > avail + 1 || inner.offsetHeight > maxH) && size > 24) {
            size *= Math.min(0.97, avail / inner.offsetWidth, maxH / inner.offsetHeight);
            t.style.fontSize = size + 'px';
        }
    }
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { lastW = 0; fit(); });
    window.addEventListener('resize', fit);
})();

/* ---------- Homepage: Phantom-style wall of screens, in Julie's blue -------
   An endless grid of project "screens" curving around the viewer. Drag (or
   scroll) to explore; click a screen to open the project. */
(function () {
    var wall = document.querySelector('.js-wall');
    var dataEl = document.getElementById('wall-data');
    if (!wall || !dataEl) return;
    var data = JSON.parse(dataEl.textContent);
    var stage = wall.querySelector('.wall__stage');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W, H, cw, ch, cols, rows, cells = [], phone, persp = 900;
    var ox = 0, oy = 0, vx = 0, vy = 0, drag = null, moved = 0, lastT = 0;

    function mod(a, n) { return ((a % n) + n) % n; }
    function item(gc, gr) {
        /* a skewed layout: going across steps 1 project, going down steps 5, so a
           project only comes round again 3-4 screens across and 1-2 rows down, and
           look-alike projects (2 apart in the list) never touch. Its photo is picked
           so the same picture never shows twice in one view. */
        var n = data.length, line = gc + 5 * gr;
        var k = mod(line, n), lap = Math.floor(line / n);
        var d = data[k], L = d.i.length;
        var v = mod(-4 * gr - 3 * lap - 2 * gc, L);   /* searched for 13 projects: the same photo is always at least 5 screens away */
        return { d: d, v: v, key: k + ':' + v };
    }
    function fill(cell, it) {
        if (cell.key === it.key) return;
        cell.key = it.key;
        var d = it.d, pic = d.i[it.v];
        var a = cell.el;
        a.href = '/' + d.s + '/';
        a.setAttribute('aria-label', d.t + ', ' + d.c);
        a.querySelector('.wall__cat').textContent = d.c;
        a.querySelector('.wall__name').textContent = d.t;
        var img = a.querySelector('img');
        img.src = pic[0];
        /* every photo is cropped to a square, like the original portfolio */
        img.style.objectPosition = pic[2] || '';
        /* hover gradient in this photo's own colours (bottom | top), like Phantom */
        var g = (pic[3] || '').split('|');
        a.style.setProperty('--glow-b', g[0] || 'rgba(255,255,255,0.08)');
        a.style.setProperty('--glow-t', g[1] || g[0] || 'rgba(255,255,255,0.08)');
        a.querySelector('.wall__num').textContent = d.n;
    }
    var head = document.querySelector('.ph-head');
    /* load every wall photo up front so screens never flash empty while dragging (Safari) */
    data.forEach(function (d) { d.i.forEach(function (pic) { var im = new Image(); im.decoding = 'async'; im.src = pic[0]; }); });
    var plane = null;
    function build() {
        var floats = head && getComputedStyle(head).position === 'absolute';   /* Phantom-style header floats over the wall */
        wall.style.height = Math.max(420, window.innerHeight - (head && !floats ? head.offsetHeight : 0)) + 'px';
        W = wall.clientWidth; H = wall.clientHeight;
        phone = W < 900;
        /* whole-pixel screen sizes, so every seam lands on the same sub-pixel and the lines stay straight */
        cw = Math.round(phone ? W / 2.1 : Math.max(200, W / 5.4));   /* zoomed out a little, closer to Phantom */   /* Phantom-like density, still never the same photo twice in view */
        ch = Math.round(cw * (phone ? 1.08 : 0.96));
        cols = Math.ceil(W / cw) + 3; rows = Math.ceil(H / ch) + 3;
        stage.innerHTML = ''; cells = [];
        plane = document.createElement('div');
        plane.className = 'wall__plane';
        stage.appendChild(plane);
        for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
            var a = document.createElement('a');
            a.className = 'wall__cell';
            a.style.width = cw + 'px'; a.style.height = ch + 'px';
            a.innerHTML = '<span class="wall__top"><b class="wall__cat"></b><i class="wall__name"></i></span>' +
                '<span class="wall__img"><img alt="" draggable="false" decoding="async"></span>' +
                '<span class="wall__bot"><span class="wall__num"></span></span>';
            plane.appendChild(a);
            cells.push({ el: a, gc: c - 1 - Math.floor(ox / cw), gr: r - 1 - Math.floor(oy / ch), key: null, px: null, py: null });
        }
        place();
    }
    function place() {
        /* every screen keeps its own spot on the endless grid; only a screen that has
           slid fully off one edge jumps to the other edge and takes new content there,
           so nothing on screen ever swaps (that swapping made Safari blink) */
        var spanX = cols * cw, spanY = rows * ch, x0 = -1.5 * cw, y0 = -1.5 * ch;
        for (var k = 0; k < cells.length; k++) {
            var cell = cells[k];
            var x = cell.gc * cw + ox, y = cell.gr * ch + oy;
            while (x < x0) { cell.gc += cols; x += spanX; }
            while (x >= x0 + spanX) { cell.gc -= cols; x -= spanX; }
            while (y < y0) { cell.gr += rows; y += spanY; }
            while (y >= y0 + spanY) { cell.gr -= rows; y -= spanY; }
            if (cell.px !== cell.gc || cell.py !== cell.gr) {   /* new content only when it wraps, off screen */
                cell.px = cell.gc; cell.py = cell.gr;
                fill(cell, item(cell.gc, cell.gr));
            }
            /* every screen shares the same sub-pixel offset, so the wall moves as one sheet */
            cell.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
        }
    }

    /* Phantom-style motion: the finger, wheel and drift move a target; the wall glides
       after it with time-based easing, and keeps coasting after you let go */
    var tx = 0, ty = 0, samples = [];
    wall.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, id: e.pointerId };
        moved = 0; vx = vy = 0; samples = [[performance.now(), e.clientX, e.clientY]];
        wall.classList.add('is-grabbing');
    });
    window.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        tx = drag.tx + (e.clientX - drag.x); ty = drag.ty + (e.clientY - drag.y);
        var now = performance.now();
        samples.push([now, e.clientX, e.clientY]);
        while (samples.length > 2 && now - samples[0][0] > 100) samples.shift();
        moved = Math.max(moved, Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y));
        if (moved > 6) { try { wall.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    function end() {
        if (!drag) return;
        /* fling speed from the last ~100ms of movement, in px per ms */
        var a = samples[0], b = samples[samples.length - 1], dt = b ? b[0] - a[0] : 0;
        if (dt > 0 && performance.now() - b[0] < 80) { vx = (b[1] - a[1]) / dt; vy = (b[2] - a[2]) / dt; }
        var cap = 4; vx = Math.max(-cap, Math.min(cap, vx)); vy = Math.max(-cap, Math.min(cap, vy));
        drag = null; wall.classList.remove('is-grabbing');
    }
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    /* a drag is not a click */
    wall.addEventListener('click', function (e) {
        if (moved > 6) { e.preventDefault(); e.stopPropagation(); return; }
        /* phones: a tap lights the screen up in its project colours first, then opens it */
        var cell = e.target.closest('.wall__cell');
        if (!cell || !window.matchMedia('(hover: none)').matches || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        cell.classList.add('is-pressed');
        setTimeout(function () { window.location.href = cell.href; }, 420);
    }, true);
    /* coming back with the browser's back button: clear the lit screen */
    window.addEventListener('pageshow', function () { [].forEach.call(document.querySelectorAll('.wall__cell.is-pressed'), function (c) { c.classList.remove('is-pressed'); }); });
    wall.addEventListener('dragstart', function (e) { e.preventDefault(); });
    /* like Phantom, the wall only moves when you drag it: scrolling does nothing */
    wall.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });

    var prevT = 0;
    function tick(t) {
        var dt = prevT ? Math.min(50, t - prevT) : 16.7; prevT = t;
        if (!drag) {
            if (vx || vy) {
                tx += vx * dt; ty += vy * dt;
                var f = Math.exp(-dt / 325);           /* coast, then settle */
                vx *= f; vy *= f;
                if (Math.abs(vx) < 0.002) vx = 0;
                if (Math.abs(vy) < 0.002) vy = 0;
            }
            /* a slow idle drift, unless motion is off */
            if (!reduce && !window.jgMotionOff) { tx -= 0.0072 * dt; ty -= 0.0048 * dt; }
        }
        var e = 1 - Math.exp(-dt / 85);                /* how quickly the wall catches up */
        var dx = tx - ox, dy = ty - oy;
        if (Math.abs(dx) > 0.005 || Math.abs(dy) > 0.005) { ox += dx * e; oy += dy * e; place(); }
        requestAnimationFrame(tick);
    }
    var lastW = 0, lastH = 0;
    function resize() {
        if (Math.abs(window.innerWidth - lastW) < 2 && Math.abs(window.innerHeight - lastH) < 120) return;
        lastW = window.innerWidth; lastH = window.innerHeight;
        build();
    }
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(tick);
})();

/* ---------- Homepage: wall / list switch (bottom left, like Phantom) ------ */
(function () {
    var wall = document.querySelector('.js-wall'), list = document.getElementById('wall-list');
    var dataEl = document.getElementById('wall-data');
    var btns = document.querySelectorAll('.js-wall-view');
    if (!wall || !list || !dataEl || !btns.length) return;
    var data = JSON.parse(dataEl.textContent).slice().sort(function (a, b) { return a.n < b.n ? -1 : 1; });   /* list stays in project order */
    var esc = function (t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
    list.innerHTML = '<ol class="wall-list__rows">' + data.map(function (d) {
        return '<li><a class="wall-list__row" href="/' + d.s + '/" data-img="' + d.i[0][0] + '">' +
            '<span class="wall-list__num">' + d.n + '</span>' +
            '<span class="wall-list__title">' + esc(d.t) + '</span>' +
            '<span class="wall-list__tags">' + d.g.map(function (g) { return '<em>' + esc(g) + '</em>'; }).join('') + '</span>' +
            '<span class="wall-list__go" aria-hidden="true">&rarr;</span></a></li>';
    }).join('') + '</ol><img class="wall-list__peek" alt="" aria-hidden="true">';
    /* hovering a row shows its photo next to the cursor */
    var peek = list.querySelector('.wall-list__peek');
    list.addEventListener('pointermove', function (e) {
        var row = e.target.closest && e.target.closest('.wall-list__row');
        if (!row || e.pointerType === 'touch') { peek.classList.remove('is-on'); return; }
        if (peek.getAttribute('src') !== row.getAttribute('data-img')) peek.src = row.getAttribute('data-img');
        var r = list.getBoundingClientRect();
        peek.style.transform = 'translate(' + (e.clientX - r.left + 28) + 'px,' + (e.clientY - r.top + list.scrollTop - 110) + 'px)';
        peek.classList.add('is-on');
    });
    list.addEventListener('pointerleave', function () { peek.classList.remove('is-on'); });

    function set(view, save) {
        var isList = view === 'list';
        wall.classList.toggle('is-list', isList);
        if (isList) list.removeAttribute('hidden'); else list.setAttribute('hidden', '');
        Array.prototype.forEach.call(btns, function (b) {
            var on = b.getAttribute('data-view') === view;
            b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (save) { try { localStorage.setItem('jg-wall-view', view); } catch (e) {} }
    }
    Array.prototype.forEach.call(btns, function (b) {
        b.addEventListener('click', function () { set(b.getAttribute('data-view'), true); });
    });
    var saved = null;
    try { saved = localStorage.getItem('jg-wall-view'); } catch (e) {}
    if (saved === 'list') set('list', false);
})();

/* ---------- Homepage intro (Cappen-style) --------------------------------
   1. a small square in the centre flickers through Julie's best work
   2. the last photo grows, the earlier ones squash into a stack underneath
   3. it all shrinks back and lines up into one tall column of squares
   4. the column fades away from the bottom up, then the page appears */
(function () {
    var box = document.getElementById('cx-intro');
    if (!box) return;
    var stage = box.querySelector('.js-cx-stack');
    /* Julie's colour squares instead of photos */
    /* Julie's three nested-square designs (a, b, c) and the homepage squares */
    var SW = ['a', 'var(--yellow)', 'b', 'var(--pink)', 'c', 'two', 'var(--blue)'];   /* ends on her blue */
    var pics = [];
    for (var r = 0; r < 2; r++) SW.forEach(function (c) { pics.push(c); });
    var COL = 7;                                     /* how many squares line up at the end */
    var done = false, timers = [], flick = null, k = 0;
    var W, H, S0;
    function sizes() {
        W = window.innerWidth; H = window.innerHeight;
        S0 = Math.min(Math.max(56, W * 0.062), (H * 0.95) / (COL * 1.08));
    }
    sizes();
    function put(el, x, y, w, h, o) {       /* x, y = centre, relative to the screen centre */
        el.style.width = w + 'px'; el.style.height = h + 'px';
        el.style.transform = 'translate(' + (x - w / 2) + 'px,' + (y - h / 2) + 'px)';
        if (o != null) el.style.opacity = o;
    }
    /* phase 1: one small square, flickering */
    var main = document.createElement('div');
    main.className = 'cx-card is-main';
    stage.appendChild(main);
    put(main, 0, 0, S0, S0, 1);
    function paint(el, c) {
        el.classList.remove('is-two', 'd-a', 'd-b', 'd-c');
        if (c === 'two') { el.classList.add('is-two'); el.style.background = 'var(--chip)'; }
        else if (c.length === 1) { el.classList.add('d-' + c); el.style.background = ''; }
        else el.style.background = c;
    }
    function flickNext() { paint(main, pics[k % pics.length]); k++; }
    flickNext();
    flick = setInterval(function () { if (k < pics.length) flickNext(); }, 120);

    /* the last COL photos become the stack / column */
    var cards = [];
    function phaseStack() {
        clearInterval(flick);
        var last = pics.slice(Math.max(0, k - COL), k);   /* oldest … newest (newest is on show) */
        paint(main, last[last.length - 1]);
        cards = [main];
        for (var i = last.length - 2; i >= 0; i--) {
            var c = document.createElement('div');
            c.className = 'cx-card';
            paint(c, last[i]);
            put(c, 0, 0, S0 * 0.3, S0 * 0.3, 0);
            stage.insertBefore(c, stage.firstChild);
            cards.push(c);                         /* cards[0] = newest … cards[n] = oldest */
        }
        requestAnimationFrame(function () { requestAnimationFrame(function () {
            /* the newest square grows; the earlier ones line up underneath as smaller and smaller squares */
            var S1 = S0 * 2, gap = S0 * 0.08, sz = [], tot = S1;
            for (var i = 1; i < cards.length; i++) { sz[i] = S1 * 0.42 * Math.pow(0.72, i - 1); tot += gap + sz[i]; }
            var top = -tot / 2;
            put(main, 0, top + S1 / 2, S1, S1, 1);
            top += S1;
            for (var i = 1; i < cards.length; i++) {
                top += gap;
                put(cards[i], 0, top + sz[i] / 2, sz[i], sz[i], 1);
                top += sz[i];
            }
        }); });
    }
    function phaseColumn() {
        /* everything shrinks back to the small square and lines up, oldest at the top */
        var n = cards.length, gap = S0 * 0.08, total = n * S0 + (n - 1) * gap;
        for (var i = 0; i < n; i++) {
            var row = n - 1 - i;                    /* newest at the bottom, like Cappen */
            put(cards[i], 0, -total / 2 + S0 / 2 + row * (S0 + gap), S0, S0, 1);
        }
        box.classList.add('is-column');
    }
    function phaseFade() {
        /* fade the column out from the bottom up */
        for (var i = 0; i < cards.length; i++) {
            cards[i].style.transitionDelay = (i * 70) + 'ms';
            cards[i].style.opacity = 0;
        }
        box.classList.add('is-fading');
    }
    function finish() {
        if (done) return;
        done = true;
        clearInterval(flick); timers.forEach(clearTimeout);
        try { localStorage.setItem('jg-cx-at', String(Date.now())); } catch (e) {}
        box.classList.add('is-out');
        document.documentElement.classList.remove('intro-on');
        setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 900);
    }
    timers.push(setTimeout(function () { box.classList.add('is-on'); }, 60));
    timers.push(setTimeout(phaseStack, 1800));
    timers.push(setTimeout(phaseColumn, 2900));
    timers.push(setTimeout(phaseFade, 3900));
    timers.push(setTimeout(finish, 4700));
    box.addEventListener('click', finish);
    window.addEventListener('wheel', finish, { once: true, passive: true });
    window.addEventListener('keydown', finish, { once: true });
    /* on phones only a tap skips it, so touching the screen while it loads doesn't hide it */
})();

/* ---------- Header blurb lines up with the Home / Work / About / Contact bar ---------- */
(function () {
    var dock = document.querySelector('.ph-dock'), blurb = document.querySelector('.ph-blurb');
    if (!dock || !blurb) return;
    /* no widows: the last two words always stay together */
    (function () {
        var t = blurb.innerHTML.replace(/\s+$/, ''), i = t.lastIndexOf(' ');
        if (i > 0) blurb.innerHTML = t.slice(0, i) + '&nbsp;' + t.slice(i + 1);
    })();
    function align() {
        blurb.style.left = ''; blurb.style.width = ''; blurb.style.maxWidth = '';
        if (getComputedStyle(blurb).display === 'none') return;
        var d = dock.getBoundingClientRect(), b = blurb.getBoundingClientRect();
        if (!d.width) return;
        /* same left edge and same width as the bar, so the two read as one column */
        blurb.style.position = 'relative';
        blurb.style.left = (d.left - b.left) + 'px';
        blurb.style.width = d.width + 'px';
        blurb.style.maxWidth = 'none';
        /* keep it to two full lines (no lone "unexpected." on a third line): ease the type down a touch if needed */
        blurb.style.fontSize = '';
        var fs = parseFloat(getComputedStyle(blurb).fontSize), lh = parseFloat(getComputedStyle(blurb).lineHeight) || fs * 1.2;
        var min = fs * 0.85;
        while (blurb.getBoundingClientRect().height > lh * 2.5 && fs > min) {
            fs -= 0.1; blurb.style.fontSize = fs.toFixed(1) + 'px';
            lh = parseFloat(getComputedStyle(blurb).lineHeight) || fs * 1.2;
        }
        if (blurb.getBoundingClientRect().height > lh * 2.5) blurb.style.fontSize = '';   /* too narrow to fit two lines: keep the normal size */
    }
    align();
    window.addEventListener('load', align);
    window.addEventListener('resize', align);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(align);
})();

/* Footer: fit the wordmark edge to edge, live Pacific time, year, back to top */
(function () {
    var wm = document.querySelector('.js-foot-wm');
    if (wm) {
        var inner = wm.firstElementChild;
        var fitWm = function () {
            wm.style.fontSize = '100px';
            var w = wm.clientWidth, iw = inner.getBoundingClientRect().width;
            if (iw) wm.style.fontSize = (100 * w / iw * 0.995) + 'px';
        };
        fitWm();
        window.addEventListener('resize', fitWm);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWm);
    }
    var t = document.querySelector('.js-foot-time');
    if (t) {
        var tick = function () {
            try { t.textContent = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Los_Angeles' }); } catch (e) {}
        };
        tick(); setInterval(tick, 30000);
    }
    var y = document.querySelector('.js-year');
    if (y) y.textContent = new Date().getFullYear();
    var up = document.querySelector('.js-to-top');
    if (up) up.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
})();

/* ---------- Short silent loops (Kultura flavors) ---------------------------
   They play only while on screen, and stop with the Motion button or when the
   visitor prefers reduced motion. Stopped clips rest on the finished icon. */
(function () {
    var clips = document.querySelectorAll('video.js-loop');
    if (!clips.length) return;
    var REST = 0;
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    function still() { return !!window.jgMotionOff || !!(mq && mq.matches); }
    function sync(v) {
        if (still() || !v.__seen || document.hidden) {
            v.pause();
            if (still() && v.readyState > 0) v.currentTime = REST;
            return;
        }
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
    }
    function all() { Array.prototype.forEach.call(clips, sync); }
    Array.prototype.forEach.call(clips, function (v) { v.muted = true; v.defaultMuted = true; v.__seen = !('IntersectionObserver' in window); });
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.__seen = e.isIntersecting; sync(e.target); }); }, { threshold: 0.2 });
        Array.prototype.forEach.call(clips, function (v) { io.observe(v); });
    }
    var btn = document.querySelector('.js-motion');
    if (btn) btn.addEventListener('click', function () { setTimeout(all, 0); });
    document.addEventListener('visibilitychange', all);
    all();
})();

/* Fauve: type your own words (drawn from the letter outlines, no font file) */
(function () {
    'use strict';
    var box = document.querySelector('.js-fauve'), src = document.getElementById('fauve-letters');
    if (!box || !src) return;
    var D = JSON.parse(src.textContent), out = box.querySelector('.fv-out'), input = box.querySelector('.fv-in');
    var START = 'fauve', NS = 'http://www.w3.org/2000/svg';
    var SPACE = 18, LEAD = 74, UP = 47, DOWN = 21, MAXSCALE = 7;

    function clean(s) {
        s = s.toLowerCase();
        if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return s.replace(/[^a-z\s]/g, '').replace(/\s+/g, ' ').trim();
    }
    // L is the plain l. Each l is judged on its own: plain at the end of a word, or where the
    // script l's curl would run into the next letter. A double l always matches.
    function plain(w) { return w.replace(/l+(?=[bhijt]|$)/g, function (m) { return m.replace(/l/g, 'L'); }); }
    function at(c) { return c === 'L' ? 26 : c.charCodeAt(0) - 97; }
    function width(w) {
        var x = 0;
        for (var i = 0; i < w.length; i++) { if (i) x += D.k[w[i - 1]][at(w[i])]; x += D.g[w[i]][0]; }
        return x;
    }
    // space between two words, ignoring tails that hang past the letter's body
    function gap(a, b) { return Math.max(8, SPACE - D.g[a[a.length - 1]][3] - D.g[b[0]][2]); }
    // split the words into n lines or fewer, keeping the widest line as short as possible
    function lines(words, n) {
        var ws = words.map(width), lo = Math.max.apply(null, ws), hi = ws.reduce(function (a, b) { return a + b + SPACE; }, 0), best;
        function fill(max) {
            var L = [], cur = [], x = 0;
            words.forEach(function (w, i) {
                if (cur.length && x + gap(cur[cur.length - 1], w) + ws[i] > max) { L.push({ w: cur, x: x }); cur = []; x = 0; }
                x += (cur.length ? gap(cur[cur.length - 1], w) : 0) + ws[i]; cur.push(w);
            });
            L.push({ w: cur, x: x });
            return L;
        }
        best = fill(hi);
        for (var k = 0; k < 24; k++) { var mid = (lo + hi) / 2, t = fill(mid); if (t.length <= n) { best = t; hi = mid; } else lo = mid; }
        var last = fill(lo); if (last.length <= n) best = last;
        return best;
    }
    function draw() {
        var text = clean(input.value) || START, words = text.split(' ').map(plain);
        var cs = getComputedStyle(out), W = out.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = out.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        var pick = null;
        for (var n = 1; n <= Math.min(5, words.length); n++) {
            var L = lines(words, n), w = Math.max.apply(null, L.map(function (l) { return l.x; })), h = UP + DOWN + (L.length - 1) * LEAD, s = Math.min(W / w, H / h, MAXSCALE);
            if (!pick || s > pick.s * 1.02) pick = { L: L, w: w, h: h, s: s };
        }
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 ' + pick.w.toFixed(2) + ' ' + pick.h);
        svg.setAttribute('width', (pick.w * pick.s).toFixed(1)); svg.setAttribute('height', (pick.h * pick.s).toFixed(1));
        svg.setAttribute('aria-hidden', 'true');
        pick.L.forEach(function (l, r) {
            var x = (pick.w - l.x) / 2, y = UP + r * LEAD;
            l.w.forEach(function (word, j) {
                if (j) x += gap(l.w[j - 1], word);
                for (var i = 0; i < word.length; i++) {
                    if (i) x += D.k[word[i - 1]][at(word[i])];
                    D.g[word[i]][1].forEach(function (d) {
                        var p = document.createElementNS(NS, 'path');
                        p.setAttribute('d', d); p.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y + ')');
                        svg.appendChild(p);
                    });
                    x += D.g[word[i]][0];
                }
            });
        });
        out.textContent = ''; out.appendChild(svg);
        // centre on what is actually drawn
        var b = svg.getBBox();
        svg.setAttribute('viewBox', '0 ' + b.y.toFixed(2) + ' ' + pick.w.toFixed(2) + ' ' + b.height.toFixed(2)); svg.setAttribute('height', (b.height * pick.s).toFixed(1));
        out.setAttribute('aria-label', text);
    }
    input.addEventListener('input', draw);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') input.blur(); });
    out.addEventListener('click', function () { input.focus(); });
    var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 80); });
    draw();
})();
/* /Fauve type box */
