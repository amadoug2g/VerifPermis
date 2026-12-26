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
  const car = $('car'), key = $('key'), needles = $$('.needle'), lampsBox = car.querySelector('.lamps');
  const lamps = $$('.lamp'), drums = $$('.drum'), hint = $('hint'), more = $('more');
  let timers = [], on = true, tries = 0;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const setDrums = (digits) => drums.forEach((d, i) => d.style.setProperty('--d', digits[i]));
  const finalDigits = drums.map((d) => +d.dataset.v);

  const sleep = () => {
    timers.forEach(clearTimeout); timers = []; on = false;
    // What was already answered stays: turning the key must not move anything.
    car.classList.add('off'); car.classList.remove('test');
    needles.forEach((n) => n.classList.remove('sweep'));
    setDrums([0, 4, 8, 2, 0, 0]);
  };
  const wake = () => {
    if (on) return;
    timers.forEach(clearTimeout); timers = []; on = true;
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
  }

  lamps.forEach((lamp) => lamp.addEventListener('click', () => {
    if (!on || car.classList.contains('test') || lampsBox.classList.contains('solved')) return;
    const right = lamp.dataset.id === DATA.hero.target;
    if (right) {
      lamp.classList.add('right');
      lampsBox.classList.add('solved');
      hint.className = 'hint js-only good';
      hint.textContent = (tries ? 'C’est lui. Au deuxième essai, pas de point. ' : 'C’est lui, un point. ') + DATA.hero.why;
      more.hidden = false;
    } else {
      tries++;
      lamp.classList.add('wrong');
      hint.className = 'hint js-only bad';
      if (tries === 1) hint.textContent = 'Ça, c’est ' + DATA.names[lamp.dataset.id] + '. Essaie encore.';
      else {
        lamps.find((l) => l.dataset.id === DATA.hero.target).classList.add('right');
        lampsBox.classList.add('solved');
        hint.textContent = 'C’était la burette, elle reste allumée. ' + DATA.hero.why;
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
  // Within a scenario the block only grows: a shorter step does not pull the page up under the finger.
  const show = (...nodes) => {
    steps.style.minHeight = steps.offsetHeight + 'px';
    steps.replaceChildren(el('div', { className: 'step' }, ...nodes));
  };
  addEventListener('resize', () => { steps.style.minHeight = ''; });
  // Lays an unseen copy of a later state under the step: the block is as tall as the taller one.
  const reserve = (...nodes) => {
    const ghost = el('div', { className: 'step ghost-step' }, ...nodes);
    ghost.inert = true;
    ghost.setAttribute('aria-hidden', 'true');
    steps.append(ghost);
  };
  const gestureDone = () => [...heading('Le geste', gesture.ask), el('p', { className: 'why-line' }, gesture.why), button('Question suivante', 'primary', () => askRecall(1))];
  const heading = (kind, ask) => [el('p', { className: 'kind' }, kind), el('h3', { tabIndex: -1 }, ask)];
  const focusHeading = () => steps.querySelector('h3, .score')?.focus({ preventScroll: true });
  const button = (label, cls, fn) => el('button', { type: 'button', className: cls, onclick: fn }, label);
  const follow = (node) => node.focus({ preventScroll: innerWidth > 900 });

  const askGesture = () => {
    at = 0; score = 0; firstTry = true;
    bulbs.forEach((_, i) => lampState(i, i ? '' : 'now'));
    zones.forEach((z) => { z.disabled = false; z.classList.remove('right', 'wrong'); });
    say.textContent = '';
    steps.replaceChildren();
    steps.style.minHeight = '';
    show(...heading('Le geste', gesture.ask), el('p', { className: 'how' }, 'Touche la bonne pièce sur le dessin.'));
    reserve(...gestureDone());
  };
  const touch = (zone) => {
    if (at !== 0 || zone.disabled) return;
    const right = gesture.targets.includes(zone.dataset.id);
    if (!right && firstTry) {
      firstTry = false;
      zone.classList.add('wrong');
      lampState(0, 'miss');
      say.textContent = 'Ça, c’est ' + DATA.names[zone.dataset.id] + '. Essaie encore.';
      return;
    }
    zones.filter((z) => gesture.targets.includes(z.dataset.id)).forEach((z) => z.classList.add('right'));
    zones.forEach((z) => { z.disabled = true; });
    if (right && firstTry) { score++; lampState(0, 'on'); say.textContent = 'Bonne pièce. Un point.'; }
    else { lampState(0, 'miss'); say.textContent = (right ? 'Trouvé, au deuxième essai.' : 'La bonne pièce est en vert.') + ' Pas de point cette fois.'; }
    show(...gestureDone());
    follow(steps.querySelector('button'));
  };
  // Puts one scenario on the table: its drawing, its zones, its three questions.
  const load = (n) => {
    number = n;
    const [g, ...r] = DATA.scenarios[DATA.numbers.indexOf(n)].map((i) => DATA.bank[i]);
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
      el('p', { className: 'how' }, 'Réponds à voix haute, puis regarde ce qu’il fallait dire.'),
      button('Voir les points attendus', 'primary', () => reveal(i)));
    focusHeading();
  };
  const reveal = (i) => {
    const q = recalls[i - 1];
    const boxes = q.points.map(() => el('input', { type: 'checkbox' }));
    const list = el('ul', { className: 'expected' }, ...q.points.map((p, n) => el('li', {}, el('label', {}, boxes[n], el('span', {}, p.text, ...(!p.required && !q.need ? [el('small', {}, ' Pas obligatoire pour le point')] : []))))));
    const ok = button('Valider', 'primary', () => {
      const ticked = boxes.map((b) => b.checked);
      // The app's rule: enough among many, or every required point.
      const win = q.need ? ticked.filter(Boolean).length >= q.need : q.points.every((p, n) => !p.required || ticked[n]);
      boxes.forEach((b) => { b.disabled = true; });
      if (win) score++;
      lampState(i, win ? 'on' : 'miss');
      say.textContent = win ? 'Un point.' : 'Pas de point. Dans l’app, elle reviendrait à la fin, posée autrement.';
      const next = button(i < recalls.length ? 'Question suivante' : 'Voir le résultat', 'primary', () => (i < recalls.length ? askRecall(i + 1) : result()));
      ok.replaceWith(el('p', { className: 'why-line' }, q.why), next);
      follow(next);
    });
    show(...heading(KINDS[i - 1], q.ask), el('p', { className: 'rule' }, q.rule), list, ok);
    say.textContent = 'Coche les points cités.';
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

  /* ---------- the official question turns into the reworded one ---------- */
  const turning = $('turning'), morphbox = $('morphbox');
  let morph = [], overlay = null;
  // Both sentences are drawn a second time, word by word, above the real text, which stays
  // untouched for screen readers. "huile" is the word that travels from one to the other.
  const words = (text) => {
    const p = el('p', { className: 'q' });
    const piece = (textContent, className = 'w') => el('span', { className, textContent });
    text.split(' ').forEach((token, i) => {
      if (i) p.append(' ');
      const [before, after] = token.split('huile');
      p.append(after === undefined ? piece(token) : el('span', { className: 'nw' }, ...(before ? [piece(before)] : []), piece('huile', 'key'), ...(after ? [piece(after)] : [])));
    });
    return p;
  };
  const rest = () => {
    morph.forEach((a) => a.cancel()); morph = [];
    if (overlay) overlay.remove();
    overlay = null;
    turning.classList.remove('turning-on');
  };
  const stageTurn = () => {
    rest();
    const from = words($('qold').textContent), to = words($('qnew').textContent);
    overlay = el('div', { className: 'morph' }, from, to);
    overlay.setAttribute('aria-hidden', 'true');
    morphbox.append(overlay);
    turning.classList.add('turning-on');
    to.style.visibility = 'hidden';
    return { from, to };
  };
  const turn = () => {
    const { from, to } = stageTurn();
    to.style.visibility = '';
    const play = (node, frames, delay, duration) => morph.push(node.animate(frames, { delay, duration, fill: 'both', easing: 'cubic-bezier(.3, .7, .2, 1)' }));
    const out = [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-.6em)' }];
    const into = [{ opacity: 0, transform: 'translateY(.6em)' }, { opacity: 1, transform: 'none' }];
    const a = from.querySelector('.key'), b = to.querySelector('.key');
    const dx = b.offsetLeft - a.offsetLeft, dy = b.offsetTop - a.offsetTop;
    const start = 1300;
    from.querySelectorAll('.w').forEach((w, i) => play(w, out, start + i * 30, 380));
    play(a, [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px)` }], start + 250, 900);
    b.style.opacity = 0;
    play($('qold').parentNode, into, start + 200, 500);
    play(turning.querySelector('.second .who'), into, start + 450, 500);
    to.querySelectorAll('.w').forEach((w, i) => play(w, into, start + 750 + i * 45, 380));
    const after = start + 750 + to.querySelectorAll('.w').length * 45 + 300;
    turning.querySelectorAll('.plates span').forEach((n, i) => play(n, into, after + i * 220, 420));
    play(turning.querySelector('.why'), into, after + 500, 500);
    const end = morph.at(-1);
    end.finished.then(() => { if (morph.includes(end)) rest(); }, () => {});
  };
  if (!still && morphbox.animate && 'IntersectionObserver' in window) {
    stageTurn();
    onceSeen(morphbox, turn, 0.9);
    $('turnagain').addEventListener('click', turn);
    let width = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; if (morph.length) rest(); } });
  } else $('turnagain').hidden = true;

  /* ---------- the app screens, one at a time ---------- */
  const screens = $('screens');
  if (screens) {
    const items = $$(':scope > li', screens), prev = $('sprev'), next = $('snext');
    // where each slide rests; the gap keeps its neighbours out even when widths are fractions
    const at = (i) => items[i].offsetLeft - items[0].offsetLeft;
    const current = () => items.reduce((best, _, i) => (Math.abs(at(i) - screens.scrollLeft) < Math.abs(at(best) - screens.scrollLeft) ? i : best), 0);
    let aim = 0, settle = 0;
    const sync = () => {
      prev.disabled = aim === 0;
      next.disabled = aim === items.length - 1;
      $('scount').textContent = (aim + 1) + ' sur ' + items.length;
    };
    const go = (i, smooth = !still) => {
      aim = Math.max(0, Math.min(items.length - 1, i));
      screens.scrollTo({ left: at(aim), behavior: smooth ? 'smooth' : 'instant' });
      sync();
    };
    // After a swipe, follow what is on screen.
    screens.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { aim = current(); sync(); }, 120); }, { passive: true });
    prev.addEventListener('click', () => go(aim - 1));
    next.addEventListener('click', () => go(aim + 1));
    screens.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (step) { e.preventDefault(); go(aim + step); }
    });
    addEventListener('resize', () => go(aim, false));
    sync();
  }

  /* ---------- the hundred ---------- */
  const field = $$('#field li'), days = $('days');
  let frames = [], playing = 0;
  // Lamps, count and sentence are always written together, from the same frame.
  const paint = (frame) => {
    field.forEach((li, i) => { if (li.className !== 's' + frame[i]) li.className = 's' + frame[i]; });
    const [none, started, sure] = [0, 1, 2].map((v) => frame.filter((x) => x === v).length);
    $('sure').textContent = sure;
    $('surelabel').textContent = (sure > 1 ? 'solides' : 'solide') + ' la veille de l’examen';
    $('detail').textContent = remaining(started, none);
  };
  const remaining = (started, none) => {
    const some = started + (started > 1 ? ' entamés' : ' entamé');
    if (none) return some + ', ' + none + ' pas encore vus.';
    if (started > 1) return 'Les ' + started + ' autres sont entamés.';
    return started ? 'Le dernier est entamé.' : 'Tous les scénarios, sans exception.';
  };
  // Said once, when the lamps have settled.
  const announce = () => { $('summary').textContent = $('sure').textContent + ' ' + $('surelabel').textContent + '. ' + $('detail').textContent; };
  const settle = () => { paint(frames.at(-1)); announce(); };
  const compute = () => {
    const n = +days.value;
    frames = simulate(DATA.scenarios, n, 2);
    $('dayn').textContent = n;
    const date = new Date(); date.setDate(date.getDate() + n);
    $('when').textContent = 'soit le ' + date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const playDays = () => {
    cancelAnimationFrame(playing);
    if (still) return settle();
    const start = performance.now(), span = 2800;
    paint(frames[0].map(() => 0));
    const tick = (now) => {
      const i = Math.max(0, Math.min(frames.length - 1, Math.floor(((now - start) / span) * frames.length)));
      paint(frames[i]);
      if (i < frames.length - 1) playing = requestAnimationFrame(tick); else announce();
    };
    playing = requestAnimationFrame(tick);
  };
  compute();
  days.addEventListener('input', () => { cancelAnimationFrame(playing); compute(); settle(); });
  $('replay').addEventListener('click', playDays);
  paint(frames.at(-1));
  if (!still) onceSeen($('field'), playDays);

  /* ---------- the end ---------- */
  onceSeen($('night'), () => $('night').classList.add('seen'), 0.25);
  // The last button: another scenario, on the table above.
  $('train').addEventListener('click', (e) => {
    e.preventDefault();
    another();
    $('points').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    focusHeading();
  });
  /* ---------- "me prévenir": the address goes to one inbox, by way of /api/tell, and is kept nowhere here ---------- */
  const tell = $('tell'), mail = $('mail'), heard = $('heard');
  let way = 'bottom';
  $$('a[href="#sortie"]').forEach((a) => a.addEventListener('click', () => { way = 'top'; setTimeout(() => mail.focus({ preventScroll: true }), 0); }));
  mail.addEventListener('input', () => { mail.removeAttribute('aria-invalid'); heard.textContent = ''; });
  tell.addEventListener('submit', async (e) => {
    e.preventDefault();
    const send = tell.querySelector('.primary'), form = new FormData(tell), address = mail.value.trim();
    if (send.disabled) return;
    if (!/^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\.]{2,}$/.test(address)) {
      mail.setAttribute('aria-invalid', 'true'); heard.textContent = 'Cette adresse semble incomplète.'; mail.focus(); return;
    }
    const beta = $('beta').checked;
    send.disabled = true; send.textContent = 'Envoi…'; heard.textContent = '';
    let status = 0;
    try {
      status = (await fetch('/api/tell', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout?.(12000),
        body: JSON.stringify({ email: address, phone: form.getAll('phone'), exam: form.get('exam'), beta, site: form.get('site'), from: way }) })).status;
    } catch { /* offline, or too slow */ }
    send.disabled = false; send.textContent = 'Me prévenir';
    if (status !== 200) { heard.textContent = status === 429 ? 'Trop d’essais pour le moment. Réessaie dans une heure.' : 'L’envoi n’a pas fonctionné. Réessaie dans une minute.'; return; }
    tell.hidden = true; $('told').hidden = true; $('fine').hidden = true;
    $('h-sortie').textContent = 'C’est noté';
    heard.textContent = 'Un message partira le jour de la sortie.';
    $('h-sortie').focus({ preventScroll: true });
  });

  $('share').addEventListener('click', async () => {
    const url = location.href.split('#')[0], out = $('shared'), box = $('link');
    const data = { title: DATA.name, text: 'Pour les vérifications du permis :', url };
    if (navigator.share) {
      try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); out.textContent = 'Adresse copiée.'; }
    catch { box.hidden = false; box.value = url; box.focus(); box.select(); out.textContent = 'Copie cette adresse.'; }
  });
})();
