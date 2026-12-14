(() => {
  'use strict';

  const $ = (s, parent = document) => parent.querySelector(s);
  const all = (s, parent = document) => [...parent.querySelectorAll(s)];
  const clamp = (v, max = 1, min = 0) => Math.max(min, Math.min(max, v));
  const root = document.documentElement;
  const hero = $('.hero');
  const header = $('.mast');
  const burger = $('.burger');
  const nav = all('#menu a');
  const chapters = all('main > section');
  const readLine = $('.read-line');
  const sceneLayer = $('.cinematography');
  const prop = $('.prop-drift');
  const closing = $('.final-still');
  const order = $('#order');
  const film = $('#film');
  const preferStill = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 760px)');
  let reduced = preferStill.matches;
  let manualMotion = false;
  const setIcon = (el, name) => $('use', el).setAttribute('href', '#i-' + name);
  $('#year').textContent = new Date().getFullYear();

  // Navigation and the three selectable opening scenes.
  function menu(open) {
    header.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
    setIcon(burger, open ? 'close' : 'menu');
  }
  burger.addEventListener('click', () => menu(!header.classList.contains('open')));
  document.addEventListener('click', e => {
    if (header.classList.contains('open') && !e.target.closest('.burger')) menu(false);
  });
  document.addEventListener('focusin', e => {
    if (header.classList.contains('open') && !header.contains(e.target)) menu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      menu(false);
      burger.focus();
    }
  });
  matchMedia('(max-width: 1030px)').addEventListener('change', () => menu(false));

  const scenes = all('.scene');
  const previews = all('[data-scene]');
  let sceneNo = 0;
  function chooseScene(index) {
    const i = (index + scenes.length) % scenes.length;
    if (i === sceneNo) return;
    sceneNo = i;
    previews.forEach((btn, n) => {
      btn.setAttribute('aria-pressed', n === i);
      scenes[n].classList.toggle('current', n === i);
      scenes[n].setAttribute('aria-hidden', n !== i);
    });
    $('.hero-lines').replaceChildren($('template', previews[i]).content.cloneNode(true));
    $('.frame-idx strong').textContent = String(i + 1).padStart(2, '0');
    $('.frame-idx span').style.setProperty('--at', i * 100 + '%');
  }
  previews.forEach((btn, i) => {
    btn.addEventListener('click', () => chooseScene(i));
    btn.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      chooseScene(i + (e.key === 'ArrowRight' ? 1 : -1));
      previews[sceneNo].focus({preventScroll: true});
    });
  });
  let startTouch = null;
  hero.addEventListener('touchstart', e => {
    startTouch = e.touches.length === 1 && !e.target.closest('a,button') ? e.touches[0] : null;
  }, {passive: true});
  hero.addEventListener('touchend', e => {
    if (!startTouch) return;
    const end = e.changedTouches[0];
    const dx = end.clientX - startTouch.clientX;
    const dy = end.clientY - startTouch.clientY;
    if (Math.abs(dx) > Math.max(53, 1.7 * Math.abs(dy))) chooseScene(sceneNo + (dx < 0 ? 1 : -1));
    startTouch = null;
  }, {passive: true});

  const panels = all('[data-panel]');
  panels.forEach(btn => btn.addEventListener('click', () => {
    const expanding = btn.getAttribute('aria-expanded') === 'false';
    panels.forEach(panel => {
      const selected = expanding && panel === btn;
      panel.setAttribute('aria-expanded', selected);
      $('.panel-copy', panel).setAttribute('aria-hidden', !selected);
    });
  }));

  // The curve illustrates the selected governorates. No live GPS information.
  const pickup = $('#pickup');
  const dropoff = $('#dropoff');
  const path = $('#curve');
  const light = $('#moving-light');
  let routeLength = 0;
  let routeStart = 0;
  function locationOf(select) {
    const point = select.selectedOptions[0].dataset;
    return { x: Number(point.x), y: Number(point.y), name: select.value };
  }
  function placePin(pin, place, left) {
    pin.setAttribute('transform', 'translate(' + place.x + ' ' + place.y + ')');
    const tag = $('.pin-label', pin);
    $('path', tag).setAttribute('d', left ? 'M-8 0H-35' : 'M8 0H35');
    $('rect', tag).setAttribute('x', left ? -150 : 35);
    $('text', tag).setAttribute('x', left ? -92.5 : 92.5);
    $('text', tag).textContent = place.name;
  }
  function renderLight(now) {
    const point = path.getPointAtLength(routeLength * ((now - routeStart) / 3200 % 1));
    light.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
  }
  function drawRoute() {
    const a = locationOf(pickup);
    const b = locationOf(dropoff);
    const same = a.name === b.name;
    const adjacent = Math.abs(a.y - b.y) < 58;
    const x = Math.max(a.x, b.x) + Math.min(180, Math.max(44, Math.abs(a.y - b.y) * 0.48));
    const y = (a.y + b.y) / 2 - (adjacent ? 98 : 0);
    const segment = same
      ? 'c-58 -92 120 -122 0 0'
      : 'Q' + x + ' ' + y + ' ' + b.x + ' ' + b.y;
    path.setAttribute('d', 'M' + a.x + ' ' + a.y + ' ' + segment);
    routeLength = path.getTotalLength();
    routeStart = performance.now();
    $('#map-description').textContent = 'مسار توضيحي ' + (same ? 'داخل ' + a.name : 'من ' + a.name + ' إلى ' + b.name);
    $('#start-pin').style.display = same ? 'none' : '';
    placePin($('#start-pin'), a, adjacent && a.x <= b.x);
    placePin($('#end-pin'), b, !same && adjacent && b.x < a.x);
    light.style.display = reduced ? 'none' : '';
    renderLight(routeStart);
    if (!reduced && path.animate) {
      path.animate([{strokeDashoffset: 1}, {strokeDashoffset: 0}], {duration: 700, easing: 'ease-out'});
    }
  }
  for (const field of [pickup, dropoff]) field.addEventListener('change', drawRoute);
  $('.swap').addEventListener('click', () => {
    [pickup.value, dropoff.value] = [dropoff.value, pickup.value];
    drawRoute();
  });

  // Prepare a message for review in WhatsApp. Nothing is submitted on open.
  const sender = $('#sender');
  const receiver = $('#receiver');
  all('[data-order]').forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.order === 'route') {
      sender.value = pickup.value;
      receiver.value = dropoff.value;
      sender.setCustomValidity('');
    }
    order.showModal();
  }));
  all('[data-close]').forEach(btn => btn.addEventListener('click', () => btn.closest('dialog').close()));
  order.addEventListener('click', e => {
    if (e.target === order) order.close();
  });
  sender.addEventListener('input', () => sender.setCustomValidity(''));
  $('form', order).addEventListener('submit', e => {
    const from = sender.value.trim();
    const details = $('#goods').value.trim();
    if (!from) {
      e.preventDefault();
      sender.setCustomValidity('اكتب منطقة الاستلام');
      sender.reportValidity();
      return;
    }
    $('#wa-message').value = [
      'مرحبا GO Express، بدي أستفسر عن توصيل طلب.',
      'الاستلام من ' + from,
      'التوصيل إلى ' + receiver.value,
      details && 'تفاصيل الطلب — ' + details,
      'ممكن تأكّدولي التغطية والتكلفة وموعد التوصيل؟'
    ].filter(Boolean).join('\n');
  });

  // Ambient score. All synthesis and playback start with an explicit sound gesture.
  const soundButtons = all('.audio-toggle');
  let audio, master, enabled = false, suspendTimer;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) soundButtons.forEach(b => b.hidden = true);
  function makeScore() {
    audio = new Context();
    master = audio.createGain();
    master.gain.value = 0;
    master.connect(audio.destination);
    const noise = audio.createBuffer(2, audio.sampleRate * 5, audio.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channel = noise.getChannelData(ch);
      for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
    }
    const wind = audio.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    for (const [frequency, volume] of [[3100, .047], [182, .35]]) {
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = frequency;
      const level = audio.createGain();
      level.gain.value = volume;
      wind.connect(filter).connect(level).connect(master);
    }
    wind.start();
    // Soft overlapping fifths, each fading on its own long cycle.
    [[73.416, .072, .067], [110, .058, .042], [146.83, .036, .088], [220, .018, .13],
      [261.626, .015, .047], [329.63, .012, .093], [440, .007, .078]].forEach(([hz, amp, rate]) => {
      const oscillator = audio.createOscillator();
      const tone = audio.createGain();
      const modulation = audio.createOscillator();
      const depth = audio.createGain();
      oscillator.frequency.value = hz;
      tone.gain.value = amp;
      modulation.frequency.value = rate;
      depth.gain.value = .87 * amp;
      modulation.connect(depth).connect(tone.gain);
      oscillator.connect(tone).connect(master);
      modulation.start();
      oscillator.start();
    });
  }
  function mix() {
    if (!audio) return;
    clearTimeout(suspendTimer);
    const audible = enabled && !document.hidden && (!film.open || playing);
    if (audible && audio.state !== 'running') {
      audio.resume().catch(() => { enabled = false; soundState(); });
    }
    const t = audio.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(audible ? (film.open ? .93 : .67) : 0, t, audible ? .49 : .06);
    if (!audible) suspendTimer = setTimeout(() => audio.suspend().catch(() => {}), 420);
  }
  function soundState() {
    soundButtons.forEach(b => {
      b.setAttribute('aria-pressed', enabled);
      b.title = enabled ? 'كتم الصوت' : 'تشغيل الصوت';
      b.setAttribute('aria-label', b.title);
    });
  }
  soundButtons.forEach(b => b.addEventListener('click', () => {
    try {
      if (!audio) makeScore();
      enabled = !enabled;
      soundState();
      mix();
    } catch {
      soundButtons.forEach(button => { button.disabled = true; button.title = 'الصوت غير متاح في هذا المتصفح'; });
    }
  }));

  // A 28-second, seekable montage made from the same locally hosted stills.
  const lines = [
    ['بعد ما يسكّر المحلّ', 'في طلب لسه صاحي.'],
    ['من الرصيفة', 'بنستلم بضاعتك وبنرتّبها.'],
    ['التجهيز', 'كل قطعة إلها مكانها.'],
    ['عالطريق', 'لكل طلب عنوان.'],
    ['قبل ما نوصل', 'بننسّق مع زبونك.'],
    ['عالباب', 'الطلب صار بإيده.'],
    ['بعد التحصيل', 'حقّك برجعلك خلال 24 ساعة.'],
    ['', 'دايماً عالوقت وبس.']
  ];
  const screen = $('.screen', film);
  const shots = all('.shot', film);
  const subtitles = $('.subtitles', film);
  const slider = $('.player input', film);
  const toggle = $('#film-toggle');
  const elapsed = $('.player time');
  const duration = Number(slider.max);
  const shotDuration = duration / shots.length;
  let playing = false, filmTime = 0, filmStart = 0, currentShot = -1, filmFrame = 0;
  let captionAnimation;
  function renderFilm(time) {
    filmTime = clamp(time, duration);
    const shot = Math.min(shots.length - 1, Math.floor(filmTime / shotDuration));
    const offset = (filmTime - shot * shotDuration) / shotDuration;
    if (shot !== currentShot) {
      currentShot = shot;
      shots.forEach((s, i) => s.classList.toggle('on', i === shot));
      screen.classList.toggle('ending', shot === shots.length - 1);
      $('span', subtitles).textContent = lines[shot][0];
      $('strong', subtitles).textContent = lines[shot][1];
      if (captionAnimation) captionAnimation.cancel();
      if (!reduced && subtitles.animate) {
        captionAnimation = subtitles.animate([
          {opacity: 0, translate: '0 12px'}, {opacity: 1, translate: '0 0'}
        ], {duration: 630, easing: 'ease-out'});
      }
    }
    const scale = reduced ? 1 : 1 + .066 * (shot % 2 ? 1 - offset : offset);
    shots[shot].style.setProperty('--dolly', scale);
    subtitles.style.opacity = !playing || reduced || shot === shots.length - 1 ? 1 : clamp((1 - offset) * 8);
    slider.value = filmTime;
    elapsed.textContent = '00:' + String(Math.floor(filmTime)).padStart(2, '0');
    slider.setAttribute('aria-valuetext', Math.floor(filmTime) + ' من 28 ثانية');
  }
  function tickFilm(now) {
    if (!playing) return;
    renderFilm((now - filmStart) / 1000);
    if (filmTime >= duration) playFilm(false);
    else filmFrame = requestAnimationFrame(tickFilm);
  }
  function playFilm(on) {
    cancelAnimationFrame(filmFrame);
    playing = on;
    if (!on) subtitles.style.opacity = 1;
    if (playing) {
      if (filmTime >= duration) renderFilm(0);
      filmStart = performance.now() - 1000 * filmTime;
      filmFrame = requestAnimationFrame(tickFilm);
    }
    setIcon(toggle, on ? 'pause' : filmTime >= duration ? 'repeat' : 'play');
    toggle.setAttribute('aria-label', on ? 'إيقاف العرض مؤقتاً' : filmTime >= duration ? 'شاهد مجدداً' : 'تشغيل العرض');
    mix();
  }
  function seek(to) {
    renderFilm(to);
    playFilm(playing && filmTime < duration);
  }
  all('[data-film]').forEach(button => button.addEventListener('click', () => {
    film.showModal();
    toggle.focus({preventScroll: true});
    renderFilm(0);
    playFilm(true);
  }));
  toggle.addEventListener('click', () => playFilm(!playing));
  $('#restart').addEventListener('click', () => { renderFilm(0); playFilm(true); });
  slider.addEventListener('input', () => seek(Number(slider.value)));
  film.addEventListener('keydown', e => {
    if (e.code === 'Space' && !e.target.matches('button:focus-visible')) {
      e.preventDefault();
      playFilm(!playing);
    } else if (['ArrowRight','ArrowLeft'].includes(e.key)) {
      e.preventDefault();
      seek(filmTime + (e.key === 'ArrowRight' ? 3.5 : -3.5));
    }
  });
  film.addEventListener('close', () => {
    playFilm(false);
    currentShot = -1;
    shots.forEach(s => s.classList.remove('on'));
    scheduleView();
  });

  // A sparse foreground rain layer. Stop drawing when it leaves the viewport.
  const canvas = $('#rain');
  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, drops = [];
  function resizeRain() {
    if (!ctx) return;
    const ratio = Math.min(1.5, devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(ratio * width);
    canvas.height = Math.round(ratio * height);
    ctx.scale(ratio, ratio);
    drops = Array.from({length: clamp(Math.round(width * height / 8250), 195, 42)}, () => {
      const depth = Math.random();
      return {
        x: Math.random() * (width + 80), y: Math.random() * height,
        speed: 420 + depth * 520, length: 7 + depth * 19, depth,
        alpha: .04 + .2 * depth
      };
    });
  }
  function drawRain(dt) {
    ctx.clearRect(0, 0, width, height);
    for (const d of drops) {
      d.y += dt * d.speed;
      d.x -= dt * d.speed * .22;
      if (d.y > height + d.length || d.x < -10) {
        d.y = -Math.random() * 60;
        d.x = Math.random() * (width + height * .23);
      }
      ctx.globalAlpha = d.alpha * (d.x > width * .55 && !mobile.matches ? .35 : 1);
      ctx.strokeStyle = d.x < .36 * width ? '#ffd2a0' : '#b0d8ef';
      ctx.lineWidth = .5 + .5 * d.depth;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + .22 * d.length, d.y - d.length);
      ctx.stroke();
    }
  }

  let viewFrame = 0, animationFrame = 0, lastTime = 0;
  let showRain = false, showLight = false, currentSection;
  const propFrame = $('.prop');
  const outro = $('.outro');
  const atlas = $('.atlas');
  function animate(now) {
    animationFrame = 0;
    if (document.hidden || reduced || film.open || order.open || !(showRain || showLight)) return;
    if (now - lastTime > 1000 / 48) {
      const dt = clamp((now - lastTime) / 1000, .048);
      if (showRain && ctx) drawRain(dt);
      if (showLight) renderLight(now);
      lastTime = now;
    }
    animationFrame = requestAnimationFrame(animate);
  }
  function updateView() {
    viewFrame = 0;
    const vh = innerHeight;
    const y = Math.max(0, scrollY);
    const progress = clamp(y / Math.max(1, root.scrollHeight - vh));
    const mapRect = atlas.getBoundingClientRect();
    const propRect = propFrame.getBoundingClientRect();
    const endRect = outro.getBoundingClientRect();
    const section = chapters.filter(s => s.getBoundingClientRect().top <= vh * .39).pop() || hero;
    showRain = hero.getBoundingClientRect().bottom > 0;
    showLight = mapRect.bottom > 0 && mapRect.top < vh;
    header.classList.toggle('pinned', y > 38);
    readLine.style.transform = 'scaleX(' + progress + ')';
    if (section !== currentSection) {
      currentSection = section;
      for (const link of nav) {
        if (link.hash === '#' + section.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
    if (!reduced) {
      if (showRain) sceneLayer.style.transform = 'translate3d(0,' + (mobile.matches ? .06 : .17) * y + 'px,0)';
      if (propRect.bottom > 0 && propRect.top < vh) {
        const p = (propRect.top + propRect.height / 2) / vh - .5;
        prop.style.transform = 'translateY(' + p * -25 + 'px) rotate(' + p * 10 + 'deg)';
      }
      if (endRect.top < vh) {
        closing.style.transform = 'scale(' + (1 + .1 * clamp(endRect.top / vh)) + ')';
      }
    }
    if (!animationFrame && !reduced && (showRain || showLight)) animationFrame = requestAnimationFrame(animate);
  }
  function scheduleView() {
    if (!viewFrame) viewFrame = requestAnimationFrame(updateView);
  }
  function setMotion() {
    root.classList.toggle('still', reduced);
    root.classList.toggle('allow', !reduced && manualMotion);
    const button = $('#motion');
    setIcon(button, reduced ? 'play' : 'pause');
    button.lastChild.nodeValue = reduced ? 'تشغيل الحركة' : 'إيقاف الحركة';
    canvas.hidden = reduced;
    if (reduced) {
      sceneLayer.style.transform = prop.style.transform = closing.style.transform = '';
      all('.reveal').forEach(el => el.classList.add('seen'));
    } else resizeRain();
    drawRoute();
    scheduleView();
  }
  $('#motion').addEventListener('click', () => {
    manualMotion = true;
    reduced = !reduced;
    setMotion();
  });
  preferStill.addEventListener('change', e => {
    if (!manualMotion) {
      reduced = e.matches;
      setMotion();
    }
  });
  order.addEventListener('close', scheduleView);
  window.addEventListener('scroll', scheduleView, {passive: true});
  window.addEventListener('resize', () => {
    if (!reduced) resizeRain();
    scheduleView();
  });
  window.addEventListener('pageshow', scheduleView);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) playFilm(false);
    mix();
    scheduleView();
  });
  if ('ResizeObserver' in window) {
    const sizeObserver = new ResizeObserver(scheduleView);
    sizeObserver.observe(document.body);
  }
  setMotion();

  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('seen');
        reveal.unobserve(entry.target);
        if (entry.target.id === 'hours' && !reduced) {
          const start = performance.now();
          function count(now) {
            const p = reduced ? 1 : clamp((now - start) / 1050);
            entry.target.textContent = Math.round(24 * (1 - (1 - p) ** 3));
            if (p < 1) requestAnimationFrame(count);
          }
          requestAnimationFrame(count);
        }
      }
    }, {rootMargin: '0px 0px -4% 0px', threshold: .05});
    all('.reveal,#hours').forEach(el => reveal.observe(el));
    root.classList.add('js');
  }
})();

