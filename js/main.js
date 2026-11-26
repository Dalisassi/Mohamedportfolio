/* Mohamed Ali Sassi — portfolio interactions & scroll animations */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

  /* ---------- Nav: scrolled state, progress bar, mobile menu ---------- */
  var nav = document.querySelector('.nav');
  var bar = document.querySelector('.progress');
  var toggle = document.querySelector('.nav-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('.menu a').forEach(function (a) {
      a.addEventListener('click', function () { document.body.classList.remove('nav-open'); toggle.setAttribute('aria-expanded', 'false'); });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = [].slice.call(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Count-up numbers ---------- */
  var counters = [].slice.call(document.querySelectorAll('[data-count]'));
  function runCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduce) { el.textContent = target + suffix; return; }
    var t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var p = clamp((t - t0) / 1600, 0, 1);
      el.textContent = Math.round(target * ease(p)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (counters.length && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Scroll-linked effects (one rAF loop) ---------- */
  var stage = document.querySelector('.stage');
  var stageGrid = stage && stage.querySelector('.stage-grid');
  var highlights = [].slice.call(document.querySelectorAll('.highlight')).map(function (h) {
    return { el: h, words: [].slice.call(h.querySelectorAll('.w')) };
  });
  var parallax = [].slice.call(document.querySelectorAll('[data-parallax]'));
  var zooms = [].slice.call(document.querySelectorAll('[data-zoom]'));
  var procs = [].slice.call(document.querySelectorAll('[data-process]')).map(function (el) {
    return { el: el, steps: [].slice.call(el.querySelectorAll('.pstep')) };
  });
  var ticking = false;

  function onScroll() {
    var y = window.scrollY, vh = window.innerHeight;
    if (nav) nav.classList.toggle('is-scrolled', y > 8);
    if (bar) {
      var max = doc.scrollHeight - vh;
      bar.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    }
    if (stageGrid && !reduce) {
      var r = stage.getBoundingClientRect();
      var p = clamp(-r.top / (r.height - vh), 0, 1);
      var e = ease(clamp(p / 0.62, 0, 1));
      stageGrid.style.setProperty('--rx', (48 * (1 - e)).toFixed(2) + 'deg');
      stageGrid.style.setProperty('--rz', (-16 * (1 - e)).toFixed(2) + 'deg');
      stageGrid.style.setProperty('--sc', (0.78 + 0.27 * e).toFixed(3));
      stageGrid.style.setProperty('--ty', (8 * (1 - e)).toFixed(2) + '%');
      var c = clamp((p - 0.6) / 0.25, 0, 1);
      stage.style.setProperty('--cap', c.toFixed(3));
      stage.style.setProperty('--shade', (0.2 + 0.6 * c).toFixed(3));
    }
    highlights.forEach(function (h) {
      var r = h.el.getBoundingClientRect();
      var p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3), 0, 1);
      var n = Math.round(p * h.words.length * 1.08);
      h.words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    });
    zooms.forEach(function (el) {
      if (reduce) return;
      var r = el.getBoundingClientRect();
      var p = ease(clamp((vh - r.top) / (vh * 0.85), 0, 1));
      el.style.setProperty('--z', (0.88 + 0.12 * p).toFixed(4));
      el.style.setProperty('--zr', (8 * (1 - p)).toFixed(2) + 'deg');
    });
    procs.forEach(function (pr) {
      var r = pr.el.getBoundingClientRect();
      var p = reduce ? 1 : clamp((vh * 0.85 - r.top) / (vh * 0.5), 0, 1);
      pr.el.style.setProperty('--pl', p.toFixed(3));
      pr.steps.forEach(function (s, i) { s.classList.toggle('on', p >= i / pr.steps.length + 0.02 || p === 1); });
    });
    if (!reduce) parallax.forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect();
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0.15;
      el.style.transform = 'translate3d(0,' + ((r.top + r.height / 2 - vh / 2) * -speed).toFixed(1) + 'px,0)';
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Spotlight on bento tiles ---------- */
  document.querySelectorAll('.tile').forEach(function (t) {
    t.addEventListener('pointermove', function (ev) {
      var r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
      t.style.setProperty('--my', (ev.clientY - r.top) + 'px');
    });
  });

  /* ---------- Carousel ---------- */
  document.querySelectorAll('[data-carousel]').forEach(function (wrap) {
    var track = wrap.querySelector('.carousel');
    var prev = wrap.querySelector('[data-dir="-1"]');
    var next = wrap.querySelector('[data-dir="1"]');
    function update() {
      if (!prev) return;
      prev.disabled = track.scrollLeft < 8;
      next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8;
    }
    [prev, next].forEach(function (b) {
      if (!b) return;
      b.addEventListener('click', function () {
        var slide = track.querySelector('.slide');
        var step = slide ? slide.getBoundingClientRect().width + 20 : track.clientWidth * 0.8;
        track.scrollBy({ left: step * parseInt(b.getAttribute('data-dir'), 10), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Work page: filters + search ---------- */
  var grid = document.getElementById('work-grid');
  if (grid) {
    var cards = [].slice.call(grid.querySelectorAll('.card'));
    var filters = [].slice.call(document.querySelectorAll('.filter'));
    var search = document.getElementById('work-search');
    var count = document.getElementById('result-count');
    var empty = document.getElementById('work-empty');
    var current = 'all';
    function apply(animate) {
      var q = (search && search.value || '').trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (c) {
        var okCat = current === 'all' || (' ' + c.getAttribute('data-cats') + ' ').indexOf(' ' + current + ' ') > -1;
        var okQ = !q || c.getAttribute('data-search').indexOf(q) > -1;
        var show = okCat && okQ;
        c.hidden = !show;
        c.classList.remove('pop');
        if (show) {
          if (animate && !reduce) { c.style.setProperty('--pd', Math.min(shown, 9) * 45 + 'ms'); void c.offsetWidth; c.classList.add('pop'); }
          shown++;
        }
      });
      if (count) count.textContent = shown + (shown === 1 ? ' project' : ' projects');
      if (empty) empty.style.display = shown ? 'none' : 'block';
    }
    function setFilter(cat, animate) {
      if (!filters.some(function (f) { return f.getAttribute('data-cat') === cat; })) cat = 'all';
      current = cat;
      filters.forEach(function (f) { f.setAttribute('aria-pressed', f.getAttribute('data-cat') === cat ? 'true' : 'false'); });
      apply(animate);
    }
    filters.forEach(function (f) {
      f.addEventListener('click', function () {
        var cat = f.getAttribute('data-cat');
        setFilter(cat, true);
        history.replaceState(null, '', cat === 'all' ? location.pathname : '#' + cat);
      });
    });
    if (search) search.addEventListener('input', function () { apply(false); });
    setFilter((location.hash || '#all').slice(1), false);
    window.addEventListener('hashchange', function () { setFilter((location.hash || '#all').slice(1), true); });
  }

  /* ---------- Lightbox ---------- */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var items = [].slice.call(document.querySelectorAll('.gallery [data-full]'));
    var img = lb.querySelector('img');
    var counter = lb.querySelector('.lb-count');
    var idx = 0, lastFocus = null;
    function show(i) {
      idx = (i + items.length) % items.length;
      var src = items[idx].getAttribute('data-full');
      img.src = src;
      img.alt = items[idx].querySelector('img').alt;
      counter.textContent = (idx + 1) + ' / ' + items.length;
    }
    function open(i) { lastFocus = document.activeElement; show(i); lb.classList.add('is-open'); document.body.style.overflow = 'hidden'; lb.querySelector('.lb-close').focus(); }
    function close() { lb.classList.remove('is-open'); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
    items.forEach(function (b, i) { b.addEventListener('click', function () { open(i); }); });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function () { show(idx - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
  }

  /* ---------- Contact form → sent to my inbox (FormSubmit) ---------- */
  var form = document.getElementById('contact-form');
  if (form) {
    var okMsg = document.getElementById('form-ok');
    var errMsg = document.getElementById('form-err');
    var infoMsg = document.getElementById('form-info');
    var btn = form.querySelector('button[type="submit"]');
    var btnLabel = btn.innerHTML;
    function show(el, text) {
      [okMsg, errMsg, infoMsg].forEach(function (m) { if (m) m.style.display = 'none'; });
      if (!el) return;
      if (text) el.textContent = text;
      el.style.display = 'block';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var honey = form.querySelector('[name="_honey"]');
      if (honey && honey.value) return;
      if (location.protocol === 'file:') {
        show(infoMsg, 'The form sends emails once the website is online. It can’t send from a file opened on your computer.');
        return;
      }
      show(null);
      btn.disabled = true;
      btn.textContent = 'Sending…';
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      data._subject = 'New enquiry — ' + (data['Project type'] || 'Project') + ' — ' + (data.Name || '');
      fetch(form.getAttribute('data-endpoint'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (res && (res.success === true || res.success === 'true')) {
          show(okMsg);
          form.reset();
        } else if (res && /activat/i.test(res.message || '')) {
          show(infoMsg, 'Almost ready: FormSubmit has sent an “Activate Form” email to the site owner. Once it is activated, messages will be delivered.');
        } else {
          throw new Error((res && res.message) || 'Not sent');
        }
      }).catch(function () {
        show(errMsg);
      }).then(function () {
        btn.disabled = false;
        btn.innerHTML = btnLabel;
      });
    });
  }

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
