/* INNOVA site interactions. No framework, analytics, or external dependencies. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = reduceMotion ? 'auto' : 'smooth';

  // Mobile navigation (a normal, visible navigation is the no-script fallback).
  const toggle = $('.menu-toggle');
  const nav = $('#main-nav');
  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('open', open);
  }
  if (toggle && nav) {
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    $$('.nav a').forEach(link => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('click', event => {
      if (nav.classList.contains('open') && !nav.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        setMenu(false);
        toggle.focus();
      }
    });
    const wider = window.matchMedia('(min-width: 1001px)');
    wider.addEventListener?.('change', event => { if (event.matches) setMenu(false); });
  }
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Lightweight scroll reveals. Content remains available with JS disabled.
  if ('IntersectionObserver' in window && !reduceMotion) {
    const watcher = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('pending');
          entry.target.classList.add('visible');
          watcher.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px 45px 0px' });
    $$('.reveal').forEach(node => {
      if (node.getBoundingClientRect().top >= window.innerHeight + 50) {
        node.classList.add('pending');
        watcher.observe(node);
      } else {
        node.classList.add('visible');
      }
    });
  }

  // Search + category filters work together and update the result count.
  const search = $('#service-search');
  const serviceGrid = $('#service-grid');
  if (search && serviceGrid) {
    const cards = $$('.service-card', serviceGrid);
    const filters = $$('[data-filter]');
    const count = $('#service-count');
    const empty = $('#service-empty');
    const reset = $('#service-reset');
    let category = 'all';
    function selectCategory(next) {
      category = next;
      filters.forEach(btn => {
        const selected = btn.dataset.filter === next;
        btn.classList.toggle('active', selected);
        btn.setAttribute('aria-pressed', String(selected));
      });
    }
    function filterServices() {
      const words = search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
      let total = 0;
      cards.forEach(card => {
        const haystack = (card.textContent + ' ' + (card.dataset.search || '')).toLocaleLowerCase();
        const visible = (category === 'all' || card.dataset.category === category) && words.every(word => haystack.includes(word));
        card.hidden = !visible;
        if (visible) total++;
      });
      count.textContent = total === 1 ? '1 service' : total + ' services';
      empty.hidden = total > 0;
      reset.hidden = category === 'all' && !search.value.trim();
    }
    function resetServices() {
      search.value = '';
      selectCategory('all');
      filterServices();
      search.focus();
    }
    filters.forEach(btn => btn.addEventListener('click', () => { selectCategory(btn.dataset.filter); filterServices(); }));
    search.addEventListener('input', filterServices);
    reset.addEventListener('click', resetServices);
    $('[data-reset="service"]').addEventListener('click', resetServices);
    filterServices();
    // Direct links to a service expand its scope and remain visible.
    function showLinkedService() {
      const id = window.location.hash.slice(1);
      const linked = cards.find(card => card.id === id);
      if (linked) {
        search.value = '';
        selectCategory('all');
        filterServices();
        const detail = $('details', linked);
        if (detail) detail.open = true;
      }
    }
    showLinkedService();
    window.addEventListener('hashchange', showLinkedService);
  }

  // Photography filters, with a full-image viewer (no distortion/cropping in viewer).
  const projectGrid = $('#project-grid');
  if (projectGrid) {
    const filters = $$('[data-project-filter]');
    const cards = $$('.project-card', projectGrid);
    const count = $('#project-count');
    filters.forEach(btn => btn.addEventListener('click', () => {
      const category = btn.dataset.projectFilter;
      filters.forEach(button => {
        const selected = button === btn;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      let total = 0;
      cards.forEach(card => {
        card.hidden = category !== 'all' && card.dataset.category !== category;
        if (!card.hidden) total++;
      });
      count.textContent = total === 1 ? '1 photograph' : total + ' photographs';
    }));
  }

  const dialog = $('#gallery-dialog');
  const projectButtons = $$('.project-open');
  if (dialog && typeof dialog.showModal === 'function' && projectButtons.length) {
    const image = $('#gallery-image');
    const title = $('#gallery-title');
    const description = $('#gallery-description');
    const counter = $('#gallery-counter');
    const close = $('#gallery-close');
    const previous = $('#gallery-prev');
    const next = $('#gallery-next');
    let items = [];
    let index = 0;
    let opener = null;
    let oldBodyOverflow = '';
    function renderPhoto() {
      const current = items[index];
      if (!current) return;
      image.src = current.dataset.image;
      image.alt = current.dataset.alt;
      title.textContent = current.dataset.title;
      description.textContent = current.dataset.description;
      counter.textContent = (index + 1) + ' / ' + items.length + ' photographs';
      previous.disabled = next.disabled = items.length <= 1;
    }
    function move(direction) {
      if (items.length > 1) {
        index = (index + direction + items.length) % items.length;
        renderPhoto();
      }
    }
    projectButtons.forEach(btn => btn.addEventListener('click', event => {
      event.preventDefault();
      items = projectButtons.filter(item => !item.closest('[hidden]'));
      index = items.indexOf(btn);
      opener = btn;
      renderPhoto();
      dialog.showModal();
      oldBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      close.focus();
    }));
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
    });
    dialog.addEventListener('close', () => {
      document.body.style.overflow = oldBodyOverflow;
      if (opener) opener.focus({ preventScroll: true });
    });
  } else if (projectButtons.length) {
    projectButtons.forEach(btn => btn.addEventListener('click', event => {
      if (btn.tagName === 'BUTTON') {
        event.preventDefault();
        window.open(btn.dataset.image, '_blank', 'noopener,noreferrer');
      }
    }));
  }

  // A local-only project readiness checklist.
  const readiness = $('#readiness-list');
  if (readiness) {
    const checks = $$('input[type="checkbox"]', readiness);
    const count = $('#readiness-count');
    const progress = $('#readiness-progress');
    const update = () => {
      const ready = checks.filter(check => check.checked).length;
      count.textContent = ready + ' of ' + checks.length + ' ready';
      progress.value = ready;
      progress.textContent = ready + '/' + checks.length;
    };
    checks.forEach(check => check.addEventListener('change', update));
    $('#readiness-reset').addEventListener('click', () => { checks.forEach(check => {check.checked = false;}); update(); checks[0]?.focus(); });
    update();
  }

  // Enquiry composer: creates a local message, never asserts that a message was sent.
  const form = $('#enquiry-form');
  if (form) {
    const params = new URLSearchParams(window.location.search);
    const service = $('#service-select');
    const sector = $('#sector-select');
    const preview = $('#enquiry-preview');
    const draft = $('#draft');
    const status = $('#form-status');
    const draftStatus = $('#draft-status');
    const whatsapp = $('#send-whatsapp');
    const email = $('#send-email');
    const copy = $('#copy-draft');
    const multi = $('#multi-service');
    const multiChecks = multi ? $$('input[type="checkbox"]', multi) : [];
    for (const [field, key] of [[service, 'service'], [sector, 'sector']]) {
      const value = params.get(key);
      if (Array.from(field.options).some(option => option.value === value)) field.value = value;
    }
    const updateMulti = () => {
      if (multi) {
        multi.hidden = service.value !== 'multiple';
        multiChecks.forEach(box => { box.disabled = multi.hidden; });
      }
    };
    updateMulti();
    form.addEventListener('input', () => {
      updateMulti();
      preview.hidden = true;
      status.textContent = '';
      status.className = 'form-status';
      draftStatus.textContent = '';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const get = key => String(data.get(key) || '').trim();
      if (get('name').length < 2 || !get('location') || get('message').length < 10) {
        status.textContent = 'Please enter your name, project location and at least 10 characters about the work.';
        status.className = 'form-status error';
        return;
      }
      let selectedService = service.selectedOptions[0]?.textContent || 'General enquiry';
      if (service.value === 'multiple') {
        const chosen = multiChecks.filter(box => box.checked).map(box => box.value);
        if (chosen.length < 2) {
          status.textContent = 'Choose at least two services, or select a single service above.';
          status.className = 'form-status error';
          multiChecks[0]?.focus();
          return;
        }
        selectedService = chosen.join(', ');
      }
      const selectedSector = sector.value ? sector.selectedOptions[0]?.textContent : 'Not specified';
      const message = [
        'Hello INNOVA, I would like to enquire about a project.',
        '', 'Name: ' + get('name'),
        'Phone: ' + (get('phone') || 'Not provided'),
        'Email: ' + (get('email') || 'Not provided'),
        'Project location: ' + get('location'),
        'Service: ' + selectedService,
        'Site type: ' + selectedSector,
        'Preferred timing: ' + (get('timing') || 'Not specified'),
        '', 'Project details:', get('message'), '',
        'Please let me know the next steps.'
      ].join('\n');
      draft.value = message;
      whatsapp.href = 'https://wa.me/260966510177?text=' + encodeURIComponent(message);
      email.href = 'mailto:joshuasimumba24@gmail.com?subject=' + encodeURIComponent('INNOVA website enquiry: ' + (service.value === 'multiple' ? 'Multiple services' : selectedService)) + '&body=' + encodeURIComponent(message);
      status.className = 'form-status';
      status.textContent = 'Draft prepared. Please choose WhatsApp or email to send it.';
      draftStatus.textContent = '';
      preview.hidden = false;
      preview.scrollIntoView({ behavior: scrollBehavior, block: 'nearest' });
      draft.focus({ preventScroll: true });
    });
    copy.addEventListener('click', async () => {
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(draft.value);
        draftStatus.textContent = 'Message copied.';
      } catch {
        draft.focus();
        draft.select();
        draftStatus.textContent = 'Message selected. Use your device’s Copy command.';
      }
    });
  }
})();
