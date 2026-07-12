(function () {
  'use strict';

  window.dataLayer = window.dataLayer || [];

  /* ------------------------------------------------------------------
     Helper: envía un evento al dataLayer (GTM / GA4)
     ------------------------------------------------------------------ */
  function trackEvent(eventName, params) {
    window.dataLayer.push(Object.assign({ event: eventName }, params || {}));
    // console.log('[track]', eventName, params); // descomentar para depurar
  }

  /* ------------------------------------------------------------------
     Menú móvil
     ------------------------------------------------------------------ */
  var navToggle = document.getElementById('navToggle');
  var navLinks = document.querySelector('.nav-links');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var isOpen = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ------------------------------------------------------------------
     Click tracking genérico: cualquier elemento con data-event
     ------------------------------------------------------------------ */
  document.querySelectorAll('[data-event]').forEach(function (el) {
    el.addEventListener('click', function () {
      trackEvent(el.getAttribute('data-event'), {
        element_id: el.id || null,
        collection: el.getAttribute('data-collection') || null
      });
    });
  });

  /* ------------------------------------------------------------------
     Scroll-depth tracking por sección (data-section)
     ------------------------------------------------------------------ */
  var seenSections = {};
  var sections = document.querySelectorAll('[data-section]');

  if ('IntersectionObserver' in window && sections.length) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var name = entry.target.getAttribute('data-section');
        if (entry.isIntersecting && !seenSections[name]) {
          seenSections[name] = true;
          trackEvent('section_view', { section_name: name });
        }
      });
    }, { threshold: 0.35 });

    sections.forEach(function (section) { sectionObserver.observe(section); });
  }

  /* ------------------------------------------------------------------
     Scroll-depth tracking global (25 / 50 / 75 / 100%)
     ------------------------------------------------------------------ */
  var depthMarks = [25, 50, 75, 100];
  var depthSeen = {};

  function checkScrollDepth() {
    var scrollTop = window.scrollY || document.documentElement.scrollTop;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 0) return;
    var pct = Math.round((scrollTop / docHeight) * 100);

    depthMarks.forEach(function (mark) {
      if (pct >= mark && !depthSeen[mark]) {
        depthSeen[mark] = true;
        trackEvent('scroll_depth', { depth_percent: mark });
      }
    });
  }
  window.addEventListener('scroll', throttle(checkScrollDepth, 400), { passive: true });

  function throttle(fn, wait) {
    var last = 0;
    return function () {
      var now = Date.now();
      if (now - last >= wait) {
        last = now;
        fn.apply(this, arguments);
      }
    };
  }

  /* ------------------------------------------------------------------
     Reveal on scroll para tarjetas y bloques visuales
     ------------------------------------------------------------------ */
  var revealTargets = document.querySelectorAll(
    '.service-card, .collection-card, .blob, .contact-form-wrap, .contact-copy, .blog-card, .faq-item'
  );
  revealTargets.forEach(function (el) { el.classList.add('reveal'); });

  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    revealTargets.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ------------------------------------------------------------------
     Ruta punteada: ajustar longitud real del trazo al alto de la página
     ------------------------------------------------------------------ */
  function sizeRouteLine() {
    var routeLine = document.getElementById('routeLine');
    if (!routeLine) return;
    var pageHeight = document.documentElement.scrollHeight;
    routeLine.setAttribute('viewBox', '0 0 100 ' + pageHeight);
    routeLine.style.height = pageHeight + 'px';
  }
  window.addEventListener('load', sizeRouteLine);
  window.addEventListener('resize', throttle(sizeRouteLine, 300));

  /* ------------------------------------------------------------------
     Acordeón de preguntas frecuentes (FAQ)
     ------------------------------------------------------------------ */
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var button = item.querySelector('.faq-question');
    button.addEventListener('click', function () {
      var isOpen = item.classList.contains('open');

      document.querySelectorAll('.faq-item.open').forEach(function (openItem) {
        if (openItem !== item) {
          openItem.classList.remove('open');
          openItem.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        }
      });

      item.classList.toggle('open', !isOpen);
      button.setAttribute('aria-expanded', String(!isOpen));

      if (!isOpen) {
        trackEvent('faq_open', {
          question: button.querySelector('span').textContent
        });
      }
    });
  });

  /* ------------------------------------------------------------------
     Validación del formulario de contacto (vanilla JS)
     ------------------------------------------------------------------ */
  var form = document.getElementById('contactForm');

  function setError(fieldId, errorId, message) {
    var field = document.getElementById(fieldId);
    var error = document.getElementById(errorId);
    var wrap = field.closest('.field');
    if (message) {
      wrap.classList.add('invalid');
      error.textContent = message;
    } else {
      wrap.classList.remove('invalid');
      error.textContent = '';
    }
    return !message;
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name = document.getElementById('fieldName').value.trim();
      var email = document.getElementById('fieldEmail').value.trim();
      var destination = document.getElementById('fieldDestination').value.trim();
      var message = document.getElementById('fieldMessage').value.trim();

      var validName = setError('fieldName', 'errorName',
        name.length < 2 ? 'Cuéntanos cómo te llamas.' : '');

      var validEmail = setError('fieldEmail', 'errorEmail',
        email.length === 0 ? 'Necesitamos tu correo.' :
        !isValidEmail(email) ? 'Ese correo no parece válido.' : '');

      var validDestination = setError('fieldDestination', 'errorDestination',
        destination.length === 0 ? 'Cuéntanos hacia dónde vas.' : '');

      var validMessage = setError('fieldMessage', 'errorMessage',
        message.length < 5 ? 'Escríbenos un mensaje un poco más largo.' : '');

      var successEl = document.getElementById('formSuccess');

      if (validName && validEmail && validDestination && validMessage) {
        trackEvent('newsletter_submit_success', {
          has_destination: destination.length > 0
        });
        successEl.textContent = '¡Listo! Ya estás en la Bitácora. Pronto tendrás noticias nuestras.';
        form.reset();
      } else {
        successEl.textContent = '';
        trackEvent('newsletter_submit_error', {});
      }
    });
  }

})();
