/* Infinite grid + intro (moved out of v05/index.html unchanged). */
gsap.registerPlugin(Observer);

/* =========================================================
   Infinite grid
   ========================================================= */
function initInfiniteCardsGrid() {
  const wrapper = document.querySelector('[data-infinite-grid-init]');
  if (!wrapper) return null;

  const wheelSpeed = 0.6;     // wheel/trackpad speed
  const dragSpeed = 1.2;      // drag speed
  const gridOverscan = 1;     // extra rows/columns outside the viewport
  const positionLerp = 0.05;  // movement smoothing (mouse, wheel, trackpad)
  // touch: the grid follows the finger closely, then glides on with the swipe's momentum
  const touchSpeed = 1;       // 1 = the grid moves exactly as far as the finger
  const touchLerp = 0.35;     // follow while the finger is down
  const touchGlideLerp = 0.07;// ease-out after letting go
  const touchThrow = 0.1;     // momentum: seconds of release speed added on release (gentle)
  const touchThrowMax = 250;  // cap on the momentum, in px
  const xToYInfluence = 0.2;  // horizontal movement also nudges the grid vertically
  // Image parallax: each image is zoomed slightly and shifted inside its frame by where
  // its card sits on screen, so images drift against the canvas while dragging.
  const parallaxZoom = 0.13;  // extra image scale that gives the image room to move (13%)
  const parallaxShift = 6;    // max shift in % of the frame; keep below parallaxZoom * 50
  const parallaxEase = 0.04;  // how gently the effect fades in after the intro
  // Centre focus (switch "Focus", <html data-grid-focus="on|off">): a soft magnifying lens on
  // the middle of the screen. Cards grow with a bell-shaped falloff around the centre, and the
  // cards around it move outwards along the same curve, so the gaps grow with the cards and
  // the spacing stays even (the lens is the derivative of the push).
  const focusGrow = 0.12;     // the centre card grows to 112%
  const focusRadius = 0.9;    // width of the falloff, in cells (neighbours ~+4%, diagonals ~+1%)
  // error function (Abramowitz–Stegun 7.1.26), for the lens push
  const erf = (v) => {
    const t = 1 / (1 + 0.3275911 * Math.abs(v));
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-v * v);
    return v < 0 ? -y : y;
  };
  const focusEase = 0.08;     // how quickly the effect fades in/out when switched
  // the tiles form a block that repeats endlessly; its shape comes from the page
  // (src/lib/grid-block.ts: 9 tiles → 3×3, 12 → 4×3 …), 3×3 if it is missing
  const blockCols = Math.max(1, +wrapper.dataset.gridCols || 3);
  const blockRows = Math.max(1, +wrapper.dataset.gridRows || 3);
  const blockMidCol = Math.floor(blockCols / 2);
  const blockMidRow = Math.floor(blockRows / 2);

  const collection = wrapper.querySelector('[data-infinite-grid-collection]');
  const sourceList = wrapper.querySelector('[data-infinite-grid-list]');
  const originalItems = Array.from(sourceList.querySelectorAll('[data-infinite-grid-item]')).map((item) => item.cloneNode(true));
  if (!collection || !originalItems.length) return null;

  let observer;
  let cards = [];
  let cardElements = [];
  let locked = true;          // released when the intro finishes
  const focus = {current: 0};
  const focusOn = () => document.documentElement.getAttribute('data-grid-focus') !== 'off';
  let touchMode = null;       // null (mouse/wheel) | 'drag' (finger down) | 'glide' (after a swipe)
  const isTouch = (e) => !!e && (e.pointerType === 'touch' || (e.type || '').startsWith('touch'));
  const timers = {};
  const size = {};
  const pos = {};
  const parallax = {current: 0, target: 0};   // 0 = off (intro), 1 = full
  const api ={centerCard: null, cardElements: () => cardElements, items: () => Array.from(sourceList.children)};

  const setStatus = (status) => wrapper.setAttribute('data-infinite-grid-status', status);
  const wrapValue = (value, s) => ((value % s) + s) % s;
  const mod = (n, m) => ((n % m) + m) % m;
  const roundUpTo = (n, step) => Math.ceil(n / step) * step;

  function buildGrid() {
    if (observer) observer.kill();
    clearTimeout(timers.scroll);
    gsap.ticker.remove(updateGrid);

    sourceList.innerHTML = '';

    const measure = originalItems[0].cloneNode(true);
    measure.style.visibility = 'hidden';
    wrapper.appendChild(measure);
    const rect = measure.getBoundingClientRect();
    measure.remove();
    size.itemW = rect.width;
    size.itemH = rect.height;
    if (!size.itemW || !size.itemH) return;

    // Column/row counts are multiples of the block's size so the block wraps seamlessly.
    const columns = roundUpTo(Math.ceil(wrapper.clientWidth / size.itemW) + gridOverscan * 2, blockCols);
    const rows = roundUpTo(Math.ceil(wrapper.clientHeight / size.itemH) + gridOverscan * 2, blockRows);
    const centerColumn = Math.floor(columns / 2);
    const centerRow = Math.floor(rows / 2);
    const fragment = document.createDocumentFragment();

    size.totalW = columns * size.itemW;
    size.totalH = rows * size.itemH;
    cards = [];
    cardElements = [];
    api.centerCard = null;

    gsap.set(collection, {x: 0, y: 0, force3D: true});
    collection.style.width = `${size.totalW}px`;
    collection.style.height = `${size.totalH}px`;

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        // the screen's centre card shows the block's middle tile (the one the intro lands on)
        const blockRow = mod(row - centerRow + blockMidRow, blockRows);
        const blockCol = mod(column - centerColumn + blockMidCol, blockCols);
        const item = originalItems[(blockRow * blockCols + blockCol) % originalItems.length].cloneNode(true);
        const card = item.querySelector('[data-infinite-grid-card]');
        const isCenter = row === centerRow && column === centerColumn;

        item._dist = Math.hypot(row - centerRow, column - centerColumn);
        if (!isCenter) item.setAttribute('aria-hidden', 'true');
        if (isCenter) api.centerCard = card;

        cards.push({
          baseX: column * size.itemW,
          baseY: row * size.itemH,
          img: item.querySelector('.infinite-grid__card-img'),
          el: card,
          last: '',
          lastScale: '',
          xSetter: gsap.quickSetter(item, 'x', 'px'),
          ySetter: gsap.quickSetter(item, 'y', 'px')
        });
        if (card) cardElements.push(card);
        fragment.appendChild(item);
      }
    }

    sourceList.appendChild(fragment);
    gsap.set(cardElements, {force3D: true});

    pos.x = pos.targetX = wrapper.clientWidth * 0.5 - centerColumn * size.itemW - size.itemW * 0.5;
    pos.y = pos.targetY = wrapper.clientHeight * 0.5 - centerRow * size.itemH - size.itemH * 0.5;

    updateGrid();
    gsap.ticker.add(updateGrid);
    if (!locked) setStatus('idle');

    observer = Observer.create({
      target: wrapper,
      type: 'wheel,touch,pointer',
      preventDefault: true,
      dragMinimum: 3,
      onPress(self) {
        touchMode = isTouch(self.event) ? 'drag' : null;
        if (!locked) setStatus('dragging');
      },
      onRelease(self) {
        if (touchMode === 'drag' && !locked) {
          // swipe momentum: keep going in the swipe's direction, easing out
          const fling = (v) => gsap.utils.clamp(-touchThrowMax, touchThrowMax, (Number.isFinite(v) ? v : 0) * touchSpeed * touchThrow);
          const throwX = fling(self.velocityX);
          const throwY = fling(self.velocityY);
          pos.targetX += throwX;
          pos.targetY += throwY + throwX * xToYInfluence;
          touchMode = 'glide';
        }
        if (!locked) setStatus('idle');
      },
      onStop() { if (!locked) setStatus('idle'); },
      onChange: handleMovement
    });
  }

  function updateGrid() {
    // same feel at 60 and 120 Hz: the smoothing is scaled by the frame's length
    const base = touchMode === 'drag' ? touchLerp : touchMode === 'glide' ? touchGlideLerp : positionLerp;
    // (the ratio is not a usable number before the ticker's first frame: fall back to one frame)
    const ratio = gsap.ticker.deltaRatio(60);
    const k = 1 - Math.pow(1 - base, Number.isFinite(ratio) && ratio > 0 ? Math.min(ratio, 4) : 1);
    pos.x += (pos.targetX - pos.x) * k;
    pos.y += (pos.targetY - pos.y) * k;

    const offsetX = size.itemW * gridOverscan;
    const offsetY = size.itemH * gridOverscan;

    parallax.current += (parallax.target - parallax.current) * parallaxEase;
    if (Math.abs(parallax.target - parallax.current) < 0.001) parallax.current = parallax.target;
    const p = parallax.current;
    const halfW = wrapper.clientWidth * 0.5;
    const halfH = wrapper.clientHeight * 0.5;
    const zoom = (1 + parallaxZoom * p).toFixed(4);

    // focus fades in after the intro (the intro lands on the full-size centre card)
    const focusTarget = !locked && focusOn() ? 1 : 0;
    focus.current += (focusTarget - focus.current) * (1 - Math.pow(1 - focusEase, Number.isFinite(ratio) && ratio > 0 ? Math.min(ratio, 4) : 1));
    if (Math.abs(focusTarget - focus.current) < 0.001) focus.current = focusTarget;
    const fz = focus.current;

    cards.forEach((card) => {
      let x = wrapValue(card.baseX + pos.x + offsetX, size.totalW) - offsetX;
      let y = wrapValue(card.baseY + pos.y + offsetY, size.totalH) - offsetY;

      if (card.el) {
        let sc = '';
        if (fz) {
          // distance of the card's centre from the screen centre, in cells
          const dx = (x + size.itemW * 0.5 - halfW) / size.itemW;
          const dy = (y + size.itemH * 0.5 - halfH) / size.itemH;
          const d = Math.hypot(dx, dy);
          const u = d / focusRadius;
          sc = (1 + focusGrow * fz * Math.exp(-u * u)).toFixed(4);
          // push outwards: ∫ growth = grow · radius · √π/2 · erf(d / radius)
          if (d > 0.0001) {
            const push = focusGrow * fz * focusRadius * 0.8862 * erf(u) / d;
            x += dx * push * size.itemW;
            y += dy * push * size.itemH;
          }
        }
        if (sc !== card.lastScale) { card.lastScale = sc; card.el.style.scale = sc; }
      }
      card.xSetter(x);
      card.ySetter(y);

      if (!card.img) return;
      // -1…1 from the screen centre; the image shifts the opposite way, so it lags the card
      const nx = gsap.utils.clamp(-1, 1, (x + size.itemW * 0.5 - halfW) / halfW);
      const ny = gsap.utils.clamp(-1, 1, (y + size.itemH * 0.5 - halfH) / halfH);
      const translate = `${(-nx * parallaxShift * p).toFixed(2)}% ${(-ny * parallaxShift * p).toFixed(2)}%`;
      const key = translate + zoom;
      if (key === card.last) return;   // nothing changed: skip the style write
      card.last = key;
      card.img.style.translate = translate;
      card.img.style.scale = zoom;
    });
  }

  function handleMovement(self) {
    if (locked) return;
    const isWheel = self.event.type === 'wheel';
    const touch = !isWheel && isTouch(self.event);
    if (isWheel) touchMode = null;
    const speed = isWheel ? wheelSpeed : touch ? touchSpeed : dragSpeed;
    const limit = touch ? 400 : 80;   // a finger can move far in one frame; don't cut it short
    const deltaX = gsap.utils.clamp(-limit, limit, self.deltaX * speed);
    const deltaY = gsap.utils.clamp(-limit, limit, self.deltaY * speed);

    if (isWheel) {
      setStatus('scrolling');
      clearTimeout(timers.scroll);
      timers.scroll = setTimeout(() => setStatus('idle'), 200);
    }

    const moveX = isWheel ? -deltaX : deltaX;
    const moveY = isWheel ? -deltaY : deltaY;

    pos.targetX += moveX;
    pos.targetY += moveY + moveX * xToYInfluence;
  }

  window.addEventListener('resize', () => {
    clearTimeout(timers.resize);
    timers.resize = setTimeout(buildGrid, 200);
  });

  document.documentElement.addEventListener('mouseleave', () => {
    if (locked) return;
    setStatus('idle');
    if (observer) { observer.disable(); observer.enable(); }
  });

  buildGrid();

  api.unlock = () => {
    locked = false;
    setStatus('idle');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) parallax.target = 1;
  };
  api.isLocked = () => locked;
  return api;
}

/* =========================================================
   Intro — Willem loading animation (Osmo), adapted:
   "Markus" slides left, "Arnold" slides right, the image box
   grows into the grid's centre card, then the grid builds out.
   ========================================================= */
function initIntro(grid) {
  const loader = document.querySelector('[data-ma-loader]');
  const wrapper = document.querySelector('[data-infinite-grid-init]');
  const letters = loader.querySelectorAll('.ma-loader__letter');
  const heading = loader.querySelector('.ma-loader__h1');
  const box = loader.querySelector('.ma-loader__box');
  const boxInner = loader.querySelector('.ma-loader__box-inner');
  const growingImage = loader.querySelector('.ma-loader__image');
  const start = loader.querySelector('.ma-loader__word.is--start');
  const end = loader.querySelector('.ma-loader__word.is--end');
  const extras = loader.querySelectorAll('.ma-loader__img.is--extra');

  const finish = () => {
    loader.remove();
    gsap.set(wrapper, {'--line-o': 1});
    gsap.set(grid.cardElements(), {clearProps: 'opacity,transform'});
    grid.unlock();
    window.dispatchEvent(new Event('intro:done')); // the menu pill waits for this
  };

  const skip = document.documentElement.classList.contains('no-intro');
  if (skip || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    finish();
    if (skip) {   // a short, quiet fade instead of the full intro
      gsap.from(grid.cardElements(), {opacity: 0, duration: 0.6, ease: 'power2.out', stagger: 0.02, clearProps: 'opacity'});
    }
    return;
  }

  // Everything except the centre card waits for the morph.
  const others = () => grid.cardElements().filter((c) => c !== grid.centerCard);
  gsap.set(others(), {opacity: 0, scale: .85});
  gsap.set(grid.centerCard, {opacity: 0});

  const cardSize = () => grid.centerCard.getBoundingClientRect().width;

  const tl = gsap.timeline({
    defaults: {ease: 'expo.inOut'},
    onStart: () => { loader.style.visibility = 'visible'; },
    onComplete: finish
  });

  // 1 — letters rise in
  tl.from(letters, {yPercent: 100, stagger: 0.025, duration: 1.25});

  // 2 — the box opens between the words
  tl.fromTo(box, {width: '0em'}, {width: '1.1em', duration: 1.25}, '< 1.25')
    .fromTo(growingImage, {width: '0%'}, {width: '100%', duration: 1.25}, '<')
    .fromTo(start, {x: '0em'}, {x: '-0.07em', duration: 1.25}, '<')   /* Figma: 12px gap */
    .fromTo(end, {x: '0em'}, {x: '0.07em', duration: 1.25}, '<');

  // 3 — image flicker
  tl.fromTo(extras, {opacity: 1}, {opacity: 0, duration: 0.05, ease: 'none', stagger: 0.5}, '-=0.05');

  // 4 — box grows into the centre card; Markus is pushed left, Arnold right
  tl.addLabel('morph', '+=0.35')
    .to(box, {width: () => cardSize(), duration: 1.6}, 'morph')
    // drop the optical offset so the image lands exactly on the (geometrically centred) grid card
    .to(boxInner, {top: 0, duration: 1.6}, 'morph')
    // "Markus" is wider than "Arnold": shift the line so the box lands dead centre on the card
    .to(heading, {x: () => (end.offsetWidth - start.offsetWidth) / 2, duration: 1.6}, 'morph')
    .to(growingImage, {width: () => cardSize(), height: () => cardSize(), duration: 1.6}, 'morph')
    .to(start, {x: () => -window.innerWidth * 0.5, duration: 1.6}, 'morph+=0.15')
    .to(end, {x: () => window.innerWidth * 0.5, duration: 1.6}, 'morph+=0.15');

  // 5 — the grid builds out around the card
  tl.addLabel('reveal', 'morph+=1.25')
    .to(loader, {backgroundColor: 'rgba(255,255,255,0)', duration: 0.6, ease: 'power2.out'}, 'reveal')
    .to(wrapper, {'--line-o': 1, duration: 1.2, ease: 'power2.out'}, 'reveal')
    .to(others(), {
      opacity: 1,
      scale: 1,
      duration: 1.2,
      ease: 'expo.out',
      stagger: (i, el) => el.closest('[data-infinite-grid-item]')._dist * 0.08
    }, 'reveal')
    .set(grid.centerCard, {opacity: 1}, 'reveal+=0.4');

  return tl;
}

function boot() {
  const grid = initInfiniteCardsGrid();
  if (!grid) return;

  window.__grid = grid;
  // no intro this time: don't wait for the loader's images
  if (document.documentElement.classList.contains('no-intro')) { initIntro(grid); return; }

  const loaderImgs = Array.from(document.querySelectorAll('.ma-loader__img'));
  const imgReady = loaderImgs.map((img) => img.decode ? img.decode().catch(() => {}) : Promise.resolve());
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  const timeout = new Promise((r) => setTimeout(r, 3000));

  Promise.race([Promise.all([...imgReady, fontsReady]), timeout]).then(() => initIntro(grid));
  window.__grid = grid;
}

document.addEventListener('DOMContentLoaded', boot);
