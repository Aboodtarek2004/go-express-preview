'use strict';
(() => {
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const root = document.documentElement;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const motionButton = $('.motion');
  let reduced = media.matches;
  let manualMotionChoice = false;
  const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));

  // Navigation
  const head = $('.head');
  const menu = $('#menu');
  const links = all('#nav a');
  const sections = links.map(a => $(a.hash));
  const contact = $('#contact');
  const hero = $('#home');
  const landscape = $('.landscape');
  const aboutText = $('.manifesto');
  const sunset = $('.contact img');
  const dialog = $('#order');
  let activeLink = -1;
  function showMenu(open) {
    head.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-label', open ? 'أغلق القائمة' : 'افتح القائمة');
    menu.innerHTML = icon(open ? 'close' : 'menu');
  }
  menu.addEventListener('click', () => showMenu(!head.classList.contains('open')));
  document.addEventListener('click', e => {
    if (head.classList.contains('open') && (!e.target.closest('.head') || e.target.closest('.head a'))) showMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && head.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });
  head.addEventListener('focusout', e => {
    if (head.classList.contains('open') && e.relatedTarget && !head.contains(e.relatedTarget)) showMenu(false);
  });
  matchMedia('(min-width:1031px)').addEventListener('change', () => showMenu(false));
  $('#year').textContent = new Date().getFullYear();

  // Keep Arabic words intact while revealing the company description.
  const originalWords = [...aboutText.childNodes];
  for (const item of originalWords) {
    if (item.nodeType !== Node.TEXT_NODE) continue;
    const fragment = document.createDocumentFragment();
    for (const word of item.textContent.split(/(\s+)/)) {
      if (!word.trim()) fragment.append(word);
      else {
        const span = document.createElement('span');
        span.textContent = word;
        fragment.append(span);
      }
    }
    item.replaceWith(fragment);
  }
  const words = [...aboutText.children];
  let pending = false;
  function renderScroll() {
    pending = false;
    const h = innerHeight;
    head.classList.toggle('stuck', scrollY > 35);
    let current = 0;
    sections.forEach((section, n) => { if (section.getBoundingClientRect().top < h * .35) current = n; });
    const endRect = contact.getBoundingClientRect();
    if (endRect.top < h * .35) current = -1;
    if (activeLink !== current) {
      activeLink = current;
      links.forEach((el, n) => n === current ? el.setAttribute('aria-current', 'location') : el.removeAttribute('aria-current'));
    }
    if (reduced) return;
    const rect = aboutText.getBoundingClientRect();
    if (rect.top < h + 60 && rect.bottom > 0) {
      const progress = clamp((h * .99 - rect.top) / (h * .34 + rect.height * .5));
      words.forEach((el, n) => { el.style.opacity = .24 + .76 * clamp(progress * (words.length + 2) - n, 0, 2) / 2; });
    }
    if (scrollY < hero.offsetHeight + 60) {
      const f = clamp(scrollY / hero.offsetHeight);
      landscape.style.transform = 'translateY(' + f * 8 + '%) scale(' + (1 + f * .045) + ')';
    }
    if (endRect.top < h && endRect.bottom > 0) {
      const f = clamp((h - endRect.top) / (h + endRect.height));
      sunset.style.transform = 'translateY(' + (f - .5) * 7 + '%)';
    }
  }
  function scheduleScroll() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(renderScroll);
  }
  addEventListener('scroll', scheduleScroll, { passive: true });
  addEventListener('resize', scheduleScroll);
  addEventListener('load', scheduleScroll);
  document.fonts?.ready.then(scheduleScroll);

  function countHours() {
    if (reduced) return;
    const started = performance.now();
    const label = $('#count');
    const frame = now => {
      const t = reduced ? 1 : clamp((now - started) / 1150);
      label.textContent = Math.round(24 * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window) {
    const entrance = new IntersectionObserver(entries => {
      entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting) return;
        target.classList.add('visible');
        if (target.contains($('#count'))) countHours();
        entrance.unobserve(target);
      });
    }, { rootMargin: '0px 0px -4% 0px' });
    all('[data-in]').forEach(el => entrance.observe(el));
    root.classList.add('inview');
  }

  // Service accordion, photo selectors and touch gestures
  const serviceItems = all('.service');
  const photos = all('.photo');
  const photoButtons = all('[data-photo]');
  let selectedService = 0;
  function showService(index, toggle = false) {
    const close = toggle && serviceItems[index].classList.contains('active');
    selectedService = index;
    serviceItems.forEach((el, n) => {
      const active = n === index;
      el.classList.toggle('active', active && !close);
      $('button', el).setAttribute('aria-expanded', active && !close);
      $('.service-detail', el).setAttribute('aria-hidden', !active || close);
      photos[n].classList.toggle('active', active);
      photos[n].setAttribute('aria-hidden', !active);
      photoButtons[n].setAttribute('aria-pressed', active);
    });
  }
  serviceItems.forEach((el, index) => {
    $('button', el).addEventListener('click', () => showService(index, true));
    photoButtons[index].addEventListener('click', () => showService(index));
  });
  showService(0);
  const servicePhoto = $('.service-photo');
  let swipe;
  servicePhoto.addEventListener('touchstart', e => { swipe = e.touches[0]; }, {passive:true});
  servicePhoto.addEventListener('touchend', e => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.clientX;
    const dy = e.changedTouches[0].clientY - swipe.clientY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.4)) {
      showService((selectedService + (dx > 0 ? 1 : -1) + photos.length) % photos.length);
    }
    swipe = null;
  }, {passive:true});

  // The four sides of a physical CSS parcel each tell a different part of the delivery.
  const stages = all('.stage');
  const descriptions = all('.descriptions p');
  const depot = $('.depot');
  const parcel = $('.parcel');
  const play = $('#play-btn');
  const indicator = $('.track span');
  const duration = 5000;
  let step = 0, elapsed = 0, lastTime = 0, running = false, completed = false;
  let inJourney = !('IntersectionObserver' in window);
  let seen = false, frameId = 0;
  const drawTrack = () => {
    indicator.style.transform = 'scaleX(' + clamp((step + elapsed / duration) / stages.length) + ')';
  };
  function setStage(next) {
    step = next;
    elapsed = 0;
    completed = false;
    stages.forEach((el, i) => {
      const on = i === step;
      el.classList.toggle('chosen', on);
      el.setAttribute('aria-pressed', on);
      descriptions[i].hidden = !on;
    });
    depot.dataset.stage = step;
    parcel.style.setProperty('--turn', (-32 - step * 90) + 'deg');
    $('.parcel-icon').innerHTML = icon(stages[step].dataset.icon);
    $('.stage-count b').textContent = String(step + 1).padStart(2, '0');
    drawTrack();
  }
  function tick(now) {
    if (!running || !inJourney || document.hidden || dialog.open) return;
    elapsed += clamp(now - lastTime, 0, 200);
    lastTime = now;
    if (elapsed >= duration) {
      if (step < stages.length - 1) setStage(step + 1);
      else {
        completed = true;
        elapsed = duration;
        setPlaying(false);
      }
    }
    drawTrack();
    if (running) frameId = requestAnimationFrame(tick);
  }
  function setPlaying(value) {
    running = value;
    cancelAnimationFrame(frameId);
    play.innerHTML = icon(running ? 'pause' : completed ? 'repeat' : 'play');
    play.setAttribute('aria-label', running ? 'إيقاف الرحلة مؤقتاً' : completed ? 'إعادة الرحلة' : 'تشغيل الرحلة');
    if (running && inJourney && !document.hidden && !dialog.open) {
      lastTime = performance.now();
      frameId = requestAnimationFrame(tick);
    }
  }
  stages.forEach((button, n) => button.addEventListener('click', () => {
    seen = true;
    setStage(n);
    setPlaying(false);
  }));
  play.addEventListener('click', () => {
    if (completed) setStage(0);
    seen = true;
    setPlaying(!running);
  });
  $('[data-play]').addEventListener('click', () => {
    seen = true;
    setStage(0);
    setPlaying(true);
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inJourney = entry.isIntersecting;
      if (!seen && inJourney) {
        seen = true;
        setPlaying(!reduced);
      } else setPlaying(running);
    }, {rootMargin:'-13% 0px -17% 0px'}).observe($('.journey-controls'));
  }
  document.addEventListener('visibilitychange', () => setPlaying(running));

  // Selecting a governorate prepares a question, never an estimated price or a live route.
  const cities = all('[data-city]');
  const dots = all('.map g[fill] circle');
  const travel = $('.travel-line');
  const pin = $('#destination');
  const cityLink = $('#city-link');
  const chosenCity = $('#to');
  function chooseCity(index) {
    const name = cities[index].textContent;
    const x = +dots[index].getAttribute('cx');
    const y = +dots[index].getAttribute('cy');
    const nearby = y < 295;
    cities.forEach((el, n) => el.setAttribute('aria-pressed', index === n));
    travel.setAttribute('d', nearby
      ? 'M176 213 Q' + (x - 50) + ' ' + (y + 60) + ' ' + x + ' ' + y
      : 'M176 213 Q' + (x + 205) + ' ' + (y - 27) + ' ' + x + ' ' + y);
    pin.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    $('#destination-label').setAttribute('transform', nearby ? 'translate(-83 40)' : 'translate(0 0)');
    $('#city-name').textContent = name;
    $('#map-title').textContent = 'مسار توضيحي من الرصيفة إلى ' + name;
    if (!reduced && travel.animate) {
      travel.animate([{strokeDashoffset:'1'}, {strokeDashoffset:'0'}], {duration:830, easing:'ease-out'});
    }
    $('span', cityLink).textContent = 'اسأل عن التوصيل إلى ' + name;
    cityLink.href = 'https://wa.me/962796888541?text=' + encodeURIComponent('مرحبا GO Express، بدي أستفسر عن تكلفة وموعد التوصيل لمحافظة ' + name + '.');
    chosenCity.value = name;
  }
  cities.forEach((button, n) => button.addEventListener('click', () => chooseCity(n)));

  // Enquiry stays on the device until the visitor opens WhatsApp.
  const form = $('#order-form');
  const pickup = $('#from');
  const goods = $('#what');
  all('[data-order]').forEach(button => button.addEventListener('click', () => {
    if (typeof dialog.showModal !== 'function') {
      location.href = 'https://wa.me/message/P3WCB3CZHPX6L1';
      return;
    }
    dialog.showModal();
    setPlaying(running);
  }));
  $('.close',dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => setPlaying(running));
  pickup.addEventListener('input', () => pickup.setCustomValidity(''));
  form.addEventListener('submit', e => {
    const from = pickup.value.trim();
    if (!from) {
      e.preventDefault();
      pickup.setCustomValidity('اكتب منطقة الاستلام');
      pickup.reportValidity();
      return;
    }
    const products = goods.value.trim();
    const lines = [
      'مرحبا GO Express، بدي أستفسر عن توصيل طلبات متجري.',
      'الاستلام من ' + from,
      'التوصيل إلى ' + chosenCity.value
    ];
    if (products) lines.push('المنتجات هي ' + products);
    lines.push('ممكن أعرف التكلفة وموعد التوصيل؟');
    $('#message').value = lines.join('\n');
  });

  function applyMotion() {
    root.classList.toggle('reduced', reduced);
    root.classList.toggle('full-motion', !reduced && manualMotionChoice);
    motionButton.innerHTML = icon(reduced ? 'play' : 'pause') + (reduced ? 'تشغيل الحركة' : 'إيقاف الحركة');
    if (reduced) {
      landscape.style.removeProperty('transform');
      sunset.style.removeProperty('transform');
      words.forEach(el => el.style.removeProperty('opacity'));
      setPlaying(false);
    }
    scheduleScroll();
  }
  motionButton.addEventListener('click', () => {
    manualMotionChoice = true;
    reduced = !reduced;
    applyMotion();
  });
  media.addEventListener('change', e => {
    if (!manualMotionChoice) { reduced = e.matches; applyMotion(); }
  });
  applyMotion();
  renderScroll();
})();

