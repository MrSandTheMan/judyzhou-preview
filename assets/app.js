// Judy Zhou static clone: mobile nav + form handling.
//
// TODO: deploy the form backend (Apps Script web app, Execute as Me,
// access Anyone) and paste its /exec URL into FORM_ENDPOINT below.
// Until then FORM_ENDPOINT stays empty and forms show an honest
// "being set up" message with Judy's email. No fake success.
const FORM_ENDPOINT = '';
const FORM_TOKEN = '355e157130ec54d442f39a7efb6910a97e25e768ccda713e';

(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close Menu' : 'Open Menu');
    });
  }

  function collect(form) {
    var fields = {};
    form.querySelectorAll('input, textarea, select').forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') {
        if (!fields[el.name]) fields[el.name] = [];
        if (el.checked) fields[el.name].push(el.value);
      } else if (el.type === 'radio') {
        if (el.checked) fields[el.name] = el.value;
        else if (!(el.name in fields)) fields[el.name] = '';
      } else {
        fields[el.name] = el.value.trim();
      }
    });
    return fields;
  }

  document.querySelectorAll('form.judy-form').forEach(function (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = form.querySelector('.form-msg');
      function show(text) {
        if (msg) { msg.textContent = text; msg.classList.add('show'); }
      }
      // Required checkbox groups (native required does not cover groups)
      var missing = false;
      form.querySelectorAll('fieldset[data-required="true"]').forEach(function (fs) {
        if (!fs.querySelector('input:checked')) missing = true;
      });
      if (missing) { show('Please choose at least one option in each required section.'); return; }

      var type = form.getAttribute('data-form-type') || 'contact';
      var confirmation = form.getAttribute('data-confirmation') || 'Thank you!';
      var redirect = form.getAttribute('data-redirect') || '';
      var fields = collect(form);
      var endpoint = window.JUDY_FORM_ENDPOINT || FORM_ENDPOINT;

      if (!endpoint) {
        var note = 'Online submission is being set up. Please email judy.zhou@elliman.com and Judy will get back to you.';
        if (redirect) {
          show(note + ' Taking you to your free guide download now.');
          setTimeout(function () { window.location.href = redirect; }, 2500);
        } else {
          show(note);
        }
        return;
      }

      var payload = {
        token: FORM_TOKEN,
        type: type,
        formType: type,
        name: ((fields.firstName || '') + ' ' + (fields.lastName || '')).trim(),
        fields: fields,
        page: window.location.pathname,
        sourcePage: window.location.pathname,
        referrer: document.referrer || '',
        utm_source: new URLSearchParams(window.location.search).get('utm_source') || ''
      };
      var btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json(); }).then(function (data) {
        if (data && data.ok) {
          if (redirect) { window.location.href = redirect; return; }
          show(confirmation);
          form.reset();
        } else {
          show('Something went wrong sending your message. Please email judy.zhou@elliman.com.');
        }
      }).catch(function () {
        show('Something went wrong sending your message. Please email judy.zhou@elliman.com.');
      }).finally(function () { if (btn) btn.disabled = false; });
    });
  });
})();

/* Exact-look pass: scroll-back header + carousels (testimonials, blog summary). */
(function () {
  var header = document.querySelector('.site-header');
  var lastY = window.scrollY;
  if (header) {
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (y > 160 && y > lastY + 4) {
        header.classList.add('header-hidden');
        header.style.marginBottom = (-header.offsetHeight) + 'px';
      } else if (y < lastY - 4 || y <= 160) {
        header.classList.remove('header-hidden');
        header.style.marginBottom = '';
      }
      lastY = y;
    }, { passive: true });
  }
  document.querySelectorAll('[data-carousel]').forEach(function (root) {
    var track = root.querySelector('.carousel-track');
    var slides = track ? track.children.length : 0;
    var idx = 0;
    function perView() {
      var w = window.innerWidth;
      return w <= 600 ? 1 : (w <= 900 ? 2 : 3);
    }
    function go(n) {
      var max = Math.max(0, slides - perView());
      idx = n > max ? 0 : (n < 0 ? max : n);
      var slide = track.children[0];
      if (!slide) return;
      var step = slide.getBoundingClientRect().width + 20;
      track.style.transform = 'translateX(' + (-idx * step) + 'px)';
    }
    var prev = root.querySelector('[data-carousel-prev]') || root.parentElement.querySelector('[data-carousel-prev]');
    var next = root.querySelector('[data-carousel-next]') || root.parentElement.querySelector('[data-carousel-next]');
    if (prev) prev.addEventListener('click', function () { go(idx - 1); });
    if (next) next.addEventListener('click', function () { go(idx + 1); });
    window.addEventListener('resize', function () { go(idx); });
  });
})();
