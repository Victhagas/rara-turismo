const TAU = Math.PI * 2;

function smoothstep(from: number, to: number, value: number) {
  const progress = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return progress * progress * (3 - 2 * progress);
}

function seed(index: number) {
  const value = Math.sin(index * 127.1 + 13.7) * 43758.5453;
  return value - Math.floor(value);
}

// The sparse background and the denser, irregular band use one stable catalogue.
// Resizing or pausing the scene must never reroll its stars.
function createStars(width: number, height: number) {
  const count = Math.max(220, Math.min(1200, Math.round(width * height / 1200)));
  const colours = ["#d8e2ef", "#dfecff", "#bacdea", "#f0e4c9", "#faf7ed"];
  const stars = Array.from({ length: count }, (_, index) => {
    const cluster = seed(index + 421) < 0.45;
    const x = seed(index + 17);
    const offset = (seed(index + 31) + seed(index + 189) + seed(index + 713) - 1.5);
    const lane = 0.82 - 0.56 * x + 0.10 * Math.sin(x * 5.3 + 0.8);
    const y = cluster ? (lane + offset * 0.18 + 1) % 1 : seed(index + 47);
    const depth = seed(index + 479);
    const brightness = Math.pow(seed(index + 85), 4);
    return {
      x, y, depth,
      radius: 0.31 + depth * 0.24 + brightness * 0.79,
      alpha: (cluster ? 0.26 : 0.32) + 0.57 * brightness,
      colour: colours[Math.floor(seed(index + 273) * colours.length)],
      glint: brightness > 0.987 && depth > 0.35,
      phase: seed(index + 129) * TAU,
      speed: 0.3 + seed(index + 109) * 0.65,
      dx: 0, dy: 0,
    };
  });
  // Five brighter guide stars sketch the W of Cassiopeia in the northern sky.
  const cassiopeia = [[0.65, 0.258], [0.70, 0.331], [0.754, 0.257], [0.807, 0.297], [0.847, 0.214]];
  for (const [index, [x, y]] of cassiopeia.entries()) {
    stars.push({
      ...stars[index], x, y, depth: 0.75, radius: 1.18 + 0.50 * seed(index + 6),
      alpha: 0.98, glint: index === 1 || index === 3 || index === 4,
    });
  }
  // Loose knots of distant stars in this patch of the sky retain dark space around
  // them. Slight depth differences open the cluster up as the visitor scrolls.
  const knots = [[0.758, 0.279], [0.813, 0.298], [0.837, 0.254], [0.79, 0.235]];
  const spectrum = ["#cfddfb", "#9ebce8", "#ebddc6", "#c9dafe", "#f5b67e", "#f1f3fc"];
  const countInPatch = Math.round(Math.max(96, Math.min(340, width * 0.22)));
  for (let index = 0; index < countInPatch; index++) {
    const base = 2000 + index * 13;
    const [cx, cy] = knots[Math.floor(seed(base) * knots.length)];
    const dx = seed(base + 1) + seed(base + 2) + seed(base + 3) - 1.5;
    const dy = seed(base + 4) + seed(base + 5) + seed(base + 6) - 1.5;
    const magnitude = seed(base + 7) ** 3;
    stars.push({
      x: cx + dx * 0.051, y: cy + dy * 0.041 - dx * 0.011,
      depth: 0.65 + seed(base + 8) * 0.18,
      radius: 0.34 + 0.79 * magnitude, alpha: 0.43 + magnitude * 0.53,
      colour: spectrum[Math.floor(seed(base + 9) * spectrum.length)],
      glint: magnitude > 0.98,
      phase: seed(base + 10) * TAU, speed: 0.30 + seed(base + 11) * 0.60,
      dx: 0, dy: 0,
    });
  }
  return stars;
}

function makeGlint() {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 80;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;
  const glow = ctx.createRadialGradient(40, 40, 0, 40, 40, 40);
  glow.addColorStop(0, "rgba(255,249,229,0.95)");
  glow.addColorStop(0.11, "rgba(220,234,255,0.62)");
  glow.addColorStop(0.30, "rgba(180,205,253,0.22)");
  glow.addColorStop(0.61, "rgba(133,167,222,0.058)");
  glow.addColorStop(1, "rgba(110,140,202,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 80, 80);
  const flare = ctx.createLinearGradient(4, 0, 76, 0);
  flare.addColorStop(0, "rgba(226,236,255,0)");
  flare.addColorStop(0.5, "rgba(250,249,240,0.85)");
  flare.addColorStop(1, "rgba(226,236,255,0)");
  ctx.fillStyle = flare;
  ctx.fillRect(4, 38.9, 72, 2.2);
  ctx.translate(40, 40);
  ctx.rotate(Math.PI / 2);
  ctx.translate(-40, -40);
  ctx.fillRect(12, 39.1, 56, 1.8);
  return sprite;
}

export function initEnvironment(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return () => {};

  const root = document.documentElement;
  const opening = document.querySelector<HTMLElement>(".journey-opening");
  const night = root.dataset.theme === "night";
  const glint = night ? makeGlint() : undefined;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5, active: false };
  let stars: ReturnType<typeof createStars> = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastFrame = 0;
  let elapsed = 0;
  let scroll = window.scrollY;
  let scrollTarget = scroll;
  let openingTop = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio || 1, 3, Math.sqrt(8_300_000 / (width * height)));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    if (night) {
      stars = createStars(width, height);
      // Measure the section, not its sticky photograph, so resizing mid-scroll keeps the same sky.
      openingTop = opening ? opening.getBoundingClientRect().top + window.scrollY : 0;
    }
  };

  const drawNight = (time: number, delta: number) => {
    const reach = Math.min(240, Math.max(112, width * 0.17));
    const reachSquared = reach * reach;
    const follow = 1 - Math.exp(-delta * 7);
    const px = pointer.x * width;
    const py = pointer.y * height;
    const pullX = (pointer.targetX - pointer.x) * width;
    const pullY = (pointer.targetY - pointer.y) * height;
    const travel = Math.max(0, scroll - openingTop);
    const pad = 18;

    for (const star of stars) {
      const depth = 0.24 + star.depth * 0.76;
      const x = star.x * width + Math.sin(time * 0.045 + star.phase) * depth * 2;
      const skyHeight = height + pad * 2;
      const shifted = star.y * skyHeight - travel * (0.028 + depth * 0.085);
      const y = ((shifted % skyHeight + skyHeight) % skyHeight) - pad;
      const fromX = x - px;
      const fromY = y - py;
      const distanceSquared = fromX * fromX + fromY * fromY;
      let aimX = 0;
      let aimY = 0;
      if (pointer.active && distanceSquared < reachSquared) {
        const distance = Math.sqrt(distanceSquared);
        const envelope = (1 - distance / reach) ** 2;
        // Part the small stars around the cursor, carry them with a stroke, then let them settle.
        const push = envelope * (8 + 37 * depth) / Math.max(7, distance);
        aimX = fromX * push + Math.max(-50, Math.min(50, pullX)) * envelope * depth * 0.8;
        aimY = fromY * push + Math.max(-50, Math.min(50, pullY)) * envelope * depth * 0.8;
      }
      star.dx += (aimX - star.dx) * follow;
      star.dy += (aimY - star.dy) * follow;

      const sx = x + star.dx;
      const sy = y + star.dy;
      context.fillStyle = star.colour;
      context.globalAlpha = star.alpha * (0.91 + 0.09 * Math.sin(time * star.speed + star.phase));
      if (star.glint && glint) {
        const halo = star.radius * 7.5;
        context.drawImage(glint, sx - halo, sy - halo, halo * 2, halo * 2);
      }
      context.beginPath();
      context.arc(sx, sy, star.radius, 0, TAU);
      context.fill();
    }
    context.globalAlpha = 1;
  };

  const drawLeaf = (x: number, y: number, size: number, rotation: number, alpha: number, index: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.scale(1, 0.4 + Math.abs(Math.cos(rotation * 0.7)) * 0.6);
    context.fillStyle = index % 3 === 0 ? `rgba(61,142,57,${alpha})` : `rgba(35,125,76,${alpha})`;
    context.beginPath();
    context.moveTo(-size, 0);
    context.bezierCurveTo(-size * 0.1, -size * 0.65, size * 0.7, -size * 0.52, size, 0);
    context.bezierCurveTo(size * 0.18, size * 0.45, -size * 0.65, size * 0.6, -size, 0);
    context.fill();
    context.strokeStyle = `rgba(27,84,53,${alpha * 0.75})`;
    context.lineWidth = 0.55;
    context.beginPath();
    context.moveTo(-size * 0.75, 0);
    context.quadraticCurveTo(0, size * 0.14, size * 0.9, 0);
    context.stroke();
    context.restore();
  };

  const drawDay = (time: number) => {
    const cycle = time % 23;
    const gust = smoothstep(0.4, 2.8, cycle) * (1 - smoothstep(8.8, 12.8, cycle));
    if (gust < 0.002) return;
    const travel = Math.min(1, cycle / 13);
    const breeze = (pointer.x - 0.5) * 50;
    const lift = (pointer.y - 0.5) * 35;

    for (let index = 0; index < 3; index++) {
      const x = width * (-0.37 + travel * 1.35) + index * width * 0.22 + breeze;
      const y = height * (0.32 + index * 0.24) + Math.sin(time * 0.48 + index) * 22 + lift;
      const length = Math.min(470, width * 0.47);
      const gradient = context.createLinearGradient(x, y, x + length, y);
      gradient.addColorStop(0, "rgba(53,121,178,0)");
      gradient.addColorStop(0.45, `rgba(53,121,178,${gust * 0.16})`);
      gradient.addColorStop(1, "rgba(53,121,178,0)");
      context.strokeStyle = gradient;
      context.lineWidth = 0.8;
      context.beginPath();
      context.moveTo(x, y);
      context.bezierCurveTo(x + length * 0.36, y - 38, x + length * 0.63, y + 25, x + length, y - 10);
      context.stroke();
    }

    for (let index = 0; index < 5; index++) {
      const local = (travel - index * 0.047) * 1.22;
      const opacity = gust * smoothstep(0, 0.13, local) * (1 - smoothstep(0.86, 1.07, local));
      if (opacity < 0.005) continue;
      const x = width * (-0.12 + local * 1.28) + breeze * (0.5 + seed(index) * 0.5);
      const y = height * (0.16 + seed(index + 31) * 0.7) + Math.sin(time * 0.75 + index * 2) * 25 + lift - local * height * 0.12;
      drawLeaf(x, y, 8 + seed(index + 8) * 7, time * 0.48 + index * 1.4, opacity * 0.65, index);
    }
  };

  const paint = (delta: number) => {
    context.clearRect(0, 0, width, height);
    if (night) drawNight(elapsed, delta);
    else drawDay(elapsed);
    if (!canvas.hasAttribute("data-environment-ready")) canvas.setAttribute("data-environment-ready", "");
  };

  const visible = () => !document.hidden && width > 0 && height > 0 && (!night || scrollTarget > openingTop);
  const canMove = () => visible() && !reducedMotion.matches && !root.hasAttribute("data-motion-paused");
  const render = (now: number) => {
    const interval = night && pointer.active ? 1000 / 60 : 1000 / 30;
    const since = now - lastFrame;
    if (since >= interval - 1) {
      const delta = Math.min(0.08, since / 1000);
      elapsed += delta;
      const smoothing = 1 - Math.exp(-delta * 8);
      pointer.x += (pointer.targetX - pointer.x) * smoothing;
      pointer.y += (pointer.targetY - pointer.y) * smoothing;
      scroll += (scrollTarget - scroll) * smoothing;
      paint(delta);
      lastFrame = now;
    }
    frame = requestAnimationFrame(render);
  };
  const sync = () => {
    if (canMove()) {
      if (!frame) {
        lastFrame = performance.now();
        frame = requestAnimationFrame(render);
      }
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!night && reducedMotion.matches) context.clearRect(0, 0, width, height);
    }
  };
  const onPointer = (event: PointerEvent) => {
    pointer.targetX = event.clientX / Math.max(1, width);
    pointer.targetY = event.clientY / Math.max(1, height);
    if (night && !pointer.active) {
      pointer.x = pointer.targetX;
      pointer.y = pointer.targetY;
    }
    pointer.active = true;
  };
  const onLeave = () => {
    pointer.active = false;
    pointer.targetX = 0.5;
    pointer.targetY = 0.5;
  };
  const onScroll = () => {
    scrollTarget = window.scrollY;
    sync();
  };
  const onResize = () => {
    resize();
    if (night && width && height) paint(0);
    sync();
  };
  const observer = new MutationObserver(sync);
  const resizeObserver = new ResizeObserver(onResize);
  observer.observe(root, { attributes: true, attributeFilter: ["data-motion-paused"] });
  resizeObserver.observe(canvas);
  if (night && opening) resizeObserver.observe(opening);
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerup", endTouch, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", sync);
  reducedMotion.addEventListener("change", sync);
  onResize();

  function endTouch(event: PointerEvent) {
    if (event.pointerType === "touch") onLeave();
  }

  return () => {
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    observer.disconnect();
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("pointerup", endTouch);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", sync);
    reducedMotion.removeEventListener("change", sync);
    canvas.removeAttribute("data-environment-ready");
    context.clearRect(0, 0, width, height);
  };
}
