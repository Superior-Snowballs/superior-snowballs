/* Superior Snowballs: small, dependency-free page behaviour. */
(function () {
  'use strict';
  window.__ssReady = true;
  var doc = document.documentElement;
  var reduceMotion = !doc.classList.contains('motion');

  /* Sticky nav: shadow + rainbow progress line once the page scrolls */
  var nav = document.getElementById('siteNav');
  var progress = document.getElementById('navProgress');
  var actionBar = document.getElementById('actionBar');
  var hero = document.getElementById('top');
  var book = document.getElementById('book');
  var ticking = false;

  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('is-scrolled', y > 12);
    if (progress) {
      var max = document.body.scrollHeight - window.innerHeight;
      progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    }
    if (actionBar && hero) {
      var pastHero = hero.getBoundingClientRect().bottom < 80;
      var atBook = book && book.getBoundingClientRect().top < window.innerHeight * 0.6 && book.getBoundingClientRect().bottom > 0;
      actionBar.classList.toggle('is-shown', pastHero && !atBook);
    }
    spy();
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  if (actionBar) document.body.classList.add('has-action-bar');

  /* Scrollspy: highlight the nav link for the section being read */
  var spyLinks = Array.prototype.slice.call(document.querySelectorAll('[data-spy]'));
  var spyTargets = [
    ['packages', 'packages'], ['addons', 'packages'], ['flavors', 'flavors'],
    ['about', 'about'], ['area', 'area'], ['book', null]
  ].map(function (p) { return { el: document.getElementById(p[0]), key: p[1] }; })
   .filter(function (t) { return t.el; });
  function spy() {
    if (!spyLinks.length) return;
    var line = window.innerHeight * 0.35, current = null;
    spyTargets.forEach(function (t) { if (t.el.getBoundingClientRect().top <= line) current = t.key; });
    var active = null;
    spyLinks.forEach(function (a) {
      var on = a.getAttribute('data-spy') === current;
      a.classList.toggle('is-active', on);
      if (on) { a.setAttribute('aria-current', 'location'); active = a; } else a.removeAttribute('aria-current');
    });
    activeLink = active;
    if (!hovering) placePill(activeLink);
  }

  /* Sliding white pill behind the nav links */
  var track = document.querySelector('.nav-links');
  var pill = track && track.querySelector('.nav-pill');
  var activeLink = null, hovering = false;
  function placePill(a) {
    if (!pill) return;
    if (!a || !a.offsetWidth) { pill.style.opacity = '0'; return; }
    var hidden = pill.style.opacity !== '1';
    if (hidden) pill.style.transition = 'none';
    pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    pill.style.opacity = '1';
    if (hidden) { void pill.offsetWidth; pill.style.transition = ''; }
  }
  if (track) {
    track.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('mouseenter', function () { hovering = true; placePill(a); });
      a.addEventListener('focus', function () { hovering = true; placePill(a); });
      a.addEventListener('blur', function () { hovering = false; placePill(activeLink); });
    });
    track.addEventListener('mouseleave', function () { hovering = false; placePill(activeLink); });
    window.addEventListener('resize', function () { placePill(activeLink); });
  }
  onScroll();

  /* Footer year stays current */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Mobile menu */
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('mobileMenu');
  if (toggle && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('is-open') && !e.target.closest('.nav-bar')) setMenu(false);
    });
  }

  /* Reveal sections as they scroll into view */
  var reveals = document.querySelectorAll('[data-reveal]');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Photo carousel (manual: buttons, dots, swipe, arrow keys) */
  var gallery = document.getElementById('gallery');
  if (gallery) {
    var slides = gallery.querySelectorAll('figure');
    var dotsWrap = document.getElementById('galleryDots');
    var status = document.getElementById('galleryStatus');
    var n = slides.length, i = 0, dots = [];
    var load = function (k) {
      var img = slides[(k + n) % n].querySelector('img');
      if (img && img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
    };
    var go = function (k, announce) {
      i = (k + n) % n;
      slides.forEach(function (s, j) {
        var on = j === i;
        s.classList.toggle('is-current', on);
        s.setAttribute('aria-hidden', String(!on));
      });
      dots.forEach(function (d, j) { d.setAttribute('aria-current', String(j === i)); });
      load(i); load(i + 1); load(i - 1);
      if (announce && status) status.textContent = 'Photo ' + (i + 1) + ' of ' + n + ': ' + slides[i].querySelector('img').alt;
    };
    slides.forEach(function (_, j) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show photo ' + (j + 1) + ' of ' + n);
      b.addEventListener('click', function () { go(j, true); });
      dotsWrap.appendChild(b);
      dots.push(b);
    });
    gallery.querySelector('.gallery-btn--prev').addEventListener('click', function () { go(i - 1, true); });
    gallery.querySelector('.gallery-btn--next').addEventListener('click', function () { go(i + 1, true); });
    gallery.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { go(i - 1, true); e.preventDefault(); }
      if (e.key === 'ArrowRight') { go(i + 1, true); e.preventDefault(); }
    });
    var startX = null;
    var stage = document.getElementById('gallerySlides');
    stage.addEventListener('pointerdown', function (e) { startX = e.clientX; });
    stage.addEventListener('pointerup', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX; startX = null;
      if (Math.abs(dx) > 40) go(dx < 0 ? i + 1 : i - 1, true);
    });
    // Start loading the next photos once the carousel is close to view
    if ('IntersectionObserver' in window) {
      var gio = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { load(1); load(n - 1); gio.disconnect(); }
      }, { rootMargin: '400px' });
      gio.observe(gallery);
    }
    go(0, false);
  }

  /* Quote form: Netlify Forms, submitted in place */
  var form = document.getElementById('inquiryForm');
  if (form) {
    var ok = document.getElementById('formSuccess');
    var err = document.getElementById('formError');
    var btn = form.querySelector('button[type="submit"]');
    var label = btn.innerHTML;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null;
      form.querySelectorAll('[required]').forEach(function (f) {
        var valid = f.checkValidity();
        f.setAttribute('aria-invalid', String(!valid));
        if (!valid && !bad) bad = f;
      });
      if (bad) {
        err.textContent = 'Please fill in your name, phone number and a valid email address.';
        err.classList.add('is-shown');
        bad.focus();
        return;
      }
      err.classList.remove('is-shown');
      btn.disabled = true;
      btn.textContent = 'Sending…';
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      }).then(function (res) {
        if (!res.ok) throw new Error(res.status);
        form.hidden = true;
        ok.classList.add('is-shown');
        ok.focus();
      }).catch(function () {
        btn.disabled = false;
        btn.innerHTML = label;
        err.textContent = 'Something went wrong. Please try again, or call us at (832) 366-1402.';
        err.classList.add('is-shown');
      });
    });
    form.querySelectorAll('[required]').forEach(function (f) {
      f.addEventListener('input', function () { if (f.checkValidity()) f.removeAttribute('aria-invalid'); });
    });
  }
})();
