(() => {
  'use strict';
  const DATA = /*__DATA__*/null;
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onceSeen = (el, fn, threshold = 0.35) => {
    if (!('IntersectionObserver' in window)) return fn();
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold });
    io.observe(el);
  };
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  /* ---------- contact ---------- */
  const car = $('car'), key = $('key'), keyLabel = $('keylabel'), needles = $$('.needle'), lampsBox = car.querySelector('.lamps');
  const lamps = $$('.lamp'), drums = $$('.drum'), hint = $('hint'), more = $('more');
  let timers = [], on = true, tries = 0;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const setDrums = (digits) => drums.forEach((d, i) => d.style.setProperty('--d', digits[i]));
  const finalDigits = drums.map((d) => +d.dataset.v);

  const resetQuestion = () => {
    tries = 0;
    lampsBox.classList.remove('solved');
    lamps.forEach((l) => l.classList.remove('right', 'wrong', 'out'));
    hint.className = 'hint js-only';
    hint.textContent = 'Touche le bon voyant, juste au-dessus.';
    more.hidden = true;
  };
  const sleep = () => {
    timers.forEach(clearTimeout); timers = []; on = false;
    resetQuestion();
    car.classList.add('off'); car.classList.remove('test');
    needles.forEach((n) => n.classList.remove('sweep'));
    setDrums([0, 4, 8, 2, 0, 0]);
    keyLabel.textContent = 'Tourner la clé';
  };
  const wake = () => {
    if (on) return;
    timers.forEach(clearTimeout); timers = []; on = true;
    keyLabel.textContent = 'Couper le contact';
    car.classList.remove('off');
    if (still) { setDrums(finalDigits); return; }
    car.classList.add('test');
    needles.forEach((n) => n.classList.add('sweep'));
    // The self test: all lamps together, then out one by one, then lit again to be chosen from.
    later(700, () => lamps.forEach((l, i) => later(i * 110, () => l.classList.add('out'))));
    later(350, () => setDrums(finalDigits));
    car.querySelector('.ask').style.opacity = '0';
    later(2150, () => {
      lamps.forEach((l) => l.classList.remove('out'));
      car.classList.remove('test');
      car.querySelector('.ask').style.opacity = '';
    });
  };
  key.addEventListener('click', () => (on ? sleep() : wake()));
  // The page arrives asleep, and starts by itself if nobody turns the key.
  if (!still) {
    sleep();
    later(2600, wake);
  } else keyLabel.textContent = 'Couper le contact';

  lamps.forEach((lamp) => lamp.addEventListener('click', () => {
    if (!on || car.classList.contains('test') || lampsBox.classList.contains('solved')) return;
    const right = lamp.dataset.id === DATA.hero.target;
    if (right) {
      lamp.classList.add('right');
      lampsBox.classList.add('solved');
      hint.className = 'hint js-only good';
      hint.textContent = (tries ? 'C’est lui. Au second essai, le point ne compte pas. ' : 'C’est lui, un point. ') + DATA.hero.why;
      more.hidden = false;
    } else {
      tries++;
      lamp.classList.add('wrong');
      hint.className = 'hint js-only bad';
      if (tries === 1) hint.textContent = 'Ça, c’est ' + DATA.names[lamp.dataset.id] + '. Essaie encore.';
      else {
        lamps.find((l) => l.dataset.id === DATA.hero.target).classList.add('right');
        lampsBox.classList.add('solved');
        hint.textContent = 'Le voilà, resté allumé : la burette. ' + DATA.hero.why;
        more.hidden = false;
      }
    }
  }));

  /* ---------- the three questions ---------- */
  const stage = $('stage'), steps = $('steps'), bulbs = $$('.bulbs li'), say = $('say');
  let gesture, recalls, zones, number = DATA.first, at = 0, score = 0, firstTry = true;
  const lampState = (i, state) => {
    bulbs[i].className = state;
    bulbs[i].querySelector('em').textContent = { on: 'point gagné', miss: 'point manqué', now: 'en cours', '': 'à jouer' }[state];
  };
  const show = (...nodes) => { steps.replaceChildren(el('div', { className: 'step' }, ...nodes)); };
  const heading = (kind, ask) => [el('p', { className: 'kind' }, kind), el('h3', { tabIndex: -1 }, ask)];
  const focusHeading = () => steps.querySelector('h3, .score')?.focus({ preventScroll: true });
  const button = (label, cls, fn) => el('button', { type: 'button', className: cls, onclick: fn }, label);
  const follow = (node) => node.focus({ preventScroll: innerWidth > 900 });

  const askGesture = () => {
    at = 0; score = 0; firstTry = true;
    bulbs.forEach((_, i) => lampState(i, i ? '' : 'now'));
    zones.forEach((z) => { z.disabled = false; z.classList.remove('right', 'wrong'); });
    say.textContent = '';
    show(...heading('Le geste', gesture.ask), el('p', { className: 'how' }, 'Touche la bonne pièce sur le dessin.'));
  };
  const touch = (zone) => {
    if (at !== 0 || zone.disabled) return;
    const right = gesture.targets.includes(zone.dataset.id);
    if (!right && firstTry) {
      firstTry = false;
      zone.classList.add('wrong');
      lampState(0, 'miss');
      say.textContent = 'Ça, c’est ' + DATA.names[zone.dataset.id] + '. Encore un essai, pour la trouver.';
      return;
    }
    zones.filter((z) => gesture.targets.includes(z.dataset.id)).forEach((z) => z.classList.add('right'));
    zones.forEach((z) => { z.disabled = true; });
    if (right && firstTry) { score++; lampState(0, 'on'); say.textContent = 'Bonne pièce. Un point.'; }
    else { lampState(0, 'miss'); say.textContent = (right ? 'Trouvé, au second essai.' : 'La bonne pièce est entourée en vert.') + ' Pas de point cette fois.'; }
    show(...heading('Le geste', gesture.ask), el('p', { className: 'why-line' }, gesture.why), button('Question suivante', 'primary', () => askRecall(1)));
    follow(steps.querySelector('button'));
  };
  // Puts one scenario on the table: its drawing, its zones, its three questions.
  const load = (n) => {
    number = n;
    const [g, ...r] = DATA.scenarios[DATA.numbers.indexOf(n)].map((id) => DATA.bank[id]);
    gesture = g; recalls = r;
    const scene = DATA.scenes[g.scene], image = stage.querySelector('img');
    if (stage.dataset.scene !== g.scene) {
      image.srcset = `img/${g.scene}-600.webp 600w, img/${g.scene}-1200.webp 1200w`;
      image.src = `img/${g.scene}-600.webp`;
      image.alt = scene.alt;
      stage.dataset.scene = g.scene;
    }
    $$('.zone', stage).forEach((z) => z.remove());
    stage.insertAdjacentHTML('beforeend', scene.zones);
    zones = $$('.zone', stage);
    $('num').textContent = n;
    askGesture();
  };
  stage.addEventListener('click', (e) => { const z = e.target.closest('.zone'); if (z) touch(z); });
  stage.dataset.scene = DATA.bank[DATA.scenarios[DATA.numbers.indexOf(DATA.first)][0]].scene;
  // Every scenario once before any comes back.
  let pile = [];
  const another = () => {
    if (!pile.length) pile = DATA.playable.filter((n) => n !== number).map((n) => [Math.random(), n]).sort().map((x) => x[1]);
    load(pile.pop());
  };

  const KINDS = ['La sécurité routière', 'Les premiers secours'];
  const askRecall = (i) => {
    at = i;
    const q = recalls[i - 1];
    lampState(i, 'now');
    say.textContent = '';
    show(...heading(KINDS[i - 1], q.ask),
      el('p', { className: 'how' }, 'Réponds à voix haute. Ensuite, regarde ce qui était attendu.'),
      button('Voir les points attendus', 'primary', () => reveal(i)));
    focusHeading();
  };
  const reveal = (i) => {
    const q = recalls[i - 1];
    const boxes = q.points.map(() => el('input', { type: 'checkbox' }));
    const list = el('ul', { className: 'expected' }, ...q.points.map((p, n) => el('li', {}, el('label', {}, boxes[n], el('span', {}, p.text, ...(!p.required && !q.need ? [el('small', {}, ' En plus, pas exigé')] : []))))));
    const ok = button('Valider', 'primary', () => {
      const ticked = boxes.map((b) => b.checked);
      // The app's rule: enough among many, or every required point.
      const win = q.need ? ticked.filter(Boolean).length >= q.need : q.points.every((p, n) => !p.required || ticked[n]);
      boxes.forEach((b) => { b.disabled = true; });
      if (win) score++;
      lampState(i, win ? 'on' : 'miss');
      say.textContent = win ? 'Un point.' : 'Pas de point. Dans l’app, cette question revient à la fin de la séance, posée autrement.';
      const next = button(i < recalls.length ? 'Question suivante' : 'Voir le résultat', 'primary', () => (i < recalls.length ? askRecall(i + 1) : result()));
      ok.replaceWith(el('p', { className: 'why-line' }, q.why), next);
      follow(next);
    });
    show(...heading(KINDS[i - 1], q.ask), el('p', { className: 'rule' }, q.rule), list, ok);
    say.textContent = 'Coche ce que tu as dit.';
    boxes[0].focus({ preventScroll: true });
  };
  const result = () => {
    at = 3;
    show(el('p', { className: 'score', tabIndex: -1 }, score + ' sur 3'),
      el('p', { className: 'how' }, score === 3 ? 'Les trois lampes sont allumées.' : 'Dans l’app, les questions ratées reviennent à la fin de la séance.'),
      button('Un autre scénario', 'ghost', () => { another(); focusHeading(); }));
    say.textContent = 'Résultat : ' + score + ' point' + (score > 1 ? 's' : '') + ' sur 3.';
    focusHeading();
  };
  load(DATA.first);

  /* ---------- the two sideways galleries ---------- */
  const scroller = (rail, prev, next, moved = () => {}) => {
    const items = $$(':scope > li', rail);
    const max = () => rail.scrollWidth - rail.clientWidth;
    const left = (i) => Math.min(items[i].offsetLeft - items[0].offsetLeft, max());
    const current = () => (rail.scrollLeft > max() - 8 ? items.length - 1 : items.reduce((best, _, i) => (Math.abs(left(i) - rail.scrollLeft) < Math.abs(left(best) - rail.scrollLeft) ? i : best), 0));
    let aim = 0, settle = 0;
    const sync = () => { prev.disabled = rail.scrollLeft < 8; next.disabled = rail.scrollLeft > max() - 8; moved(aim, items.length); };
    const go = (i) => {
      aim = Math.max(0, Math.min(items.length - 1, i));
      rail.scrollTo({ left: left(aim), behavior: still ? 'auto' : 'smooth' });
    };
    rail.style.position = 'relative';
    rail.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { aim = current(); sync(); }, 120); }, { passive: true });
    prev.addEventListener('click', () => go(aim - 1));
    next.addEventListener('click', () => go(aim + 1));
    rail.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (step && max() > 0) { e.preventDefault(); go(aim + step); }
    });
    sync();
    return sync;
  };
  scroller($('rail'), $('prev'), $('next'));
  const screens = $('screens');
  if (screens) {
    const sync = scroller(screens, $('sprev'), $('snext'), (i, n) => { $('scount').textContent = (i + 1) + ' sur ' + n; });
    // Wide screens show all of them at once: nothing to scroll, so nothing to focus or press.
    const label = screens.getAttribute('aria-label');
    const fit = () => {
      const wide = screens.scrollWidth <= screens.clientWidth + 1;
      $('shotsnav').hidden = wide;
      if (wide) { screens.removeAttribute('tabindex'); screens.setAttribute('aria-label', label.split(',')[0]); }
      else { screens.tabIndex = 0; screens.setAttribute('aria-label', label); }
      sync();
    };
    addEventListener('resize', fit);
    fit();
  }

  /* ---------- the hundred ---------- */
  const field = $$('#field li'), days = $('days');
  let frames = [], playing = 0;
  const paint = (frame) => field.forEach((li, i) => { if (li.className !== 's' + frame[i]) li.className = 's' + frame[i]; });
  const tally = (frame) => {
    const n = [0, 1, 2].map((v) => frame.filter((x) => x === v).length);
    $('sure').textContent = n[2];
    return n;
  };
  const remaining = (started, none) => (none ? started + ' entamés, ' + none + ' pas encore vus.' : started ? 'Les ' + started + ' autres sont entamés.' : 'Tous les scénarios, sans exception.');
  const describe = () => {
    const [none, started] = tally(frames.at(-1));
    $('detail').textContent = remaining(started, none);
  };
  const compute = () => {
    const n = +days.value;
    frames = simulate(DATA.scenarios, n, 2);
    $('dayn').textContent = n;
    const date = new Date(); date.setDate(date.getDate() + n);
    $('when').textContent = 'soit le ' + date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const playDays = () => {
    cancelAnimationFrame(playing);
    if (still) { paint(frames.at(-1)); describe(); return; }
    const start = performance.now(), span = 2800;
    paint(frames[0].map(() => 0));
    const tick = (now) => {
      const i = Math.min(frames.length - 1, Math.floor(((now - start) / span) * frames.length));
      paint(frames[Math.max(0, i)]); tally(frames[Math.max(0, i)]);
      if (i < frames.length - 1) playing = requestAnimationFrame(tick); else describe();
    };
    playing = requestAnimationFrame(tick);
  };
  compute();
  days.addEventListener('input', () => { cancelAnimationFrame(playing); compute(); paint(frames.at(-1)); describe(); });
  $('replay').addEventListener('click', playDays);
  describe();
  if (!still) onceSeen($('field'), playDays);

  /* ---------- the end ---------- */
  onceSeen($('night'), () => $('night').classList.add('seen'), 0.25);
  onceSeen($('sig'), () => $('sig').classList.add('ink'), 0.6);
  $('again').addEventListener('click', () => {
    another();
    $('points').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    focusHeading();
  });
  $('share').addEventListener('click', async () => {
    const url = location.href.split('#')[0], out = $('shared'), box = $('link');
    const data = { title: 'Trois points', text: 'Pour les vérifications du permis :', url };
    if (navigator.share) {
      try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); out.textContent = 'Adresse copiée.'; }
    catch { box.hidden = false; box.value = url; box.focus(); box.select(); out.textContent = 'Copie cette adresse.'; }
  });
})();
