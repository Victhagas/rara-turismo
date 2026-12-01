const TAU = Math.PI * 2;

function smoothstep(from: number, to: number, value: number) {
  const progress = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return progress * progress * (3 - 2 * progress);
}

function seed(index: number) {
  const value = Math.sin(index * 127.1 + 13.7) * 43758.5453;
  return value - Math.floor(value);
}

export function initEnvironment(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext("2d", { alpha: true });
  const glow = document.createElement("canvas");
  const light = glow.getContext("2d", { alpha: true });
  if (!context || !light) return () => {};

  const root = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5, energy: 0 };
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let glowRatio = 1;
  let frame = 0;
  let lastFrame = 0;
  let elapsed = 0;
  let scroll = window.scrollY;
  let scrollTarget = scroll;
  let intersecting = true;
  let disposed = false;

  const clear = () => {
    context.clearRect(0, 0, width, height);
    light.clearRect(0, 0, width, height);
  };

  const resize = () => {
    const rectangle = canvas.getBoundingClientRect();
    width = rectangle.width;
    height = rectangle.height;
    if (!width || !height) return;
    pixelRatio = Math.min(devicePixelRatio || 1, 1.5, 1600 / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * pixelRatio));
    canvas.height = Math.max(1, Math.round(height * pixelRatio));
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    glowRatio = Math.min(0.6, 680 / width);
    glow.width = Math.max(1, Math.round(width * glowRatio));
    glow.height = Math.max(1, Math.round(height * glowRatio));
    light.setTransform(glowRatio, 0, 0, glowRatio, 0, 0);
  };

  const ribbonY = (x: number, band: number, time: number) => {
    const across = x / width;
    const cursor = across - pointer.x;
    const bend = Math.exp(-cursor * cursor * 15) * (pointer.y - 0.5) * height * 0.18;
    return height * (0.28 + band * 0.21)
      + Math.sin(across * 5.1 + band * 1.4 + time * 0.11) * height * 0.15
      + Math.sin(across * 10.5 - time * 0.17 + band) * height * 0.045
      + bend
      + Math.sin(cursor * 14 - time * 0.8) * pointer.energy * height * 0.018
      - (scroll % (height * 5)) * 0.018;
  };

  const drawNight = (time: number) => {
    context.globalCompositeOperation = "source-over";
    for (let index = 0; index < 36; index++) {
      const drift = (pointer.x - 0.5) * (5 + seed(index + 4) * 10);
      const x = (seed(index + 10) * width + drift + width) % width;
      const y = (seed(index + 55) * height - scroll * 0.023 + height * 20) % height;
      const twinkle = 0.15 + 0.16 * (0.5 + Math.sin(time * 0.3 + index) * 0.5);
      context.fillStyle = `rgba(221,241,236,${twinkle})`;
      context.beginPath();
      context.arc(x, y, index % 9 === 0 ? 1.1 : 0.65, 0, TAU);
      context.fill();
    }

    light.clearRect(0, 0, width, height);
    light.globalCompositeOperation = "lighter";
    const sway = (pointer.x - 0.5) * width * 0.055;

    for (let band = 0; band < 3; band++) {
      const curtain = height * (0.19 + band * 0.018);
      const gradient = light.createLinearGradient(0, height * band * 0.16, 0, height * (0.7 + band * 0.12));
      gradient.addColorStop(0, "rgba(12,112,130,0)");
      gradient.addColorStop(0.3, "rgba(27,147,133,0.018)");
      gradient.addColorStop(0.7, band === 1 ? "rgba(83,192,155,0.105)" : "rgba(72,163,119,0.08)");
      gradient.addColorStop(1, "rgba(24,123,136,0)");
      light.fillStyle = gradient;
      light.filter = "blur(13px)";
      light.beginPath();
      for (let step = 0; step <= 80; step++) {
        const x = -width * 0.1 + width * 1.2 * step / 80;
        const y = ribbonY(x, band, time) + curtain * 0.1;
        if (step === 0) light.moveTo(x + sway, y);
        else light.lineTo(x + sway, y);
      }
      for (let step = 80; step >= 0; step--) {
        const x = -width * 0.1 + width * 1.2 * step / 80;
        light.lineTo(x + sway, ribbonY(x, band, time) - curtain);
      }
      light.closePath();
      light.fill();

      light.filter = "blur(2px)";
      for (let step = 0; step < 78; step++) {
        const x = width * step / 77;
        const y = ribbonY(x, band, time);
        const strength = (0.5 + Math.sin(step * 0.41 + time * 0.2 + band) * 0.5);
        const ray = light.createLinearGradient(0, y - curtain, 0, y + 8);
        ray.addColorStop(0, "rgba(42,140,155,0)");
        ray.addColorStop(0.6, `rgba(65,187,145,${0.035 + strength * 0.025})`);
        ray.addColorStop(0.94, `rgba(141,225,162,${0.08 + strength * 0.055})`);
        ray.addColorStop(1, "rgba(102,208,164,0)");
        light.strokeStyle = ray;
        light.lineWidth = width / 64;
        light.beginPath();
        light.moveTo(x + sway, y + 8);
        light.bezierCurveTo(x + sway - 9, y - curtain * 0.3, x + sway + 12, y - curtain * 0.68, x + sway + 7, y - curtain);
        light.stroke();
      }
    }
    light.filter = "none";
    context.drawImage(glow, 0, 0, width, height);
  };

  const drawLeaf = (x: number, y: number, size: number, rotation: number, alpha: number, index: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.scale(1, 0.4 + Math.abs(Math.cos(rotation * 0.7)) * 0.6);
    context.fillStyle = index % 3 === 0 ? `rgba(167,124,70,${alpha})` : `rgba(104,127,83,${alpha})`;
    context.beginPath();
    context.moveTo(-size, 0);
    context.bezierCurveTo(-size * 0.1, -size * 0.65, size * 0.7, -size * 0.52, size, 0);
    context.bezierCurveTo(size * 0.18, size * 0.45, -size * 0.65, size * 0.6, -size, 0);
    context.fill();
    context.strokeStyle = `rgba(72,94,57,${alpha * 0.7})`;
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
      drawLeaf(x, y, 8 + seed(index + 8) * 7, time * 0.48 + index * 1.4, opacity * 0.4, index);
    }
  };

  const render = (now: number) => {
    if (now - lastFrame >= 1000 / 30) {
      const delta = Math.min(0.08, (now - lastFrame) / 1000);
      elapsed += delta;
      pointer.x += (pointer.targetX - pointer.x) * 0.075;
      pointer.y += (pointer.targetY - pointer.y) * 0.075;
      pointer.energy *= 0.975;
      scroll += (scrollTarget - scroll) * 0.08;
      context.clearRect(0, 0, width, height);
      if (root.dataset.theme === "night") drawNight(elapsed);
      else drawDay(elapsed);
      canvas.setAttribute("data-environment-ready", "");
      lastFrame = now;
    }
    frame = requestAnimationFrame(render);
  };

  const sync = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    clear();
    if (disposed || reducedMotion.matches || root.hasAttribute("data-motion-paused") || document.hidden || !intersecting || !width || !height) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(render);
  };
  const onPointer = (event: PointerEvent) => {
    const x = event.clientX / Math.max(1, width);
    const y = event.clientY / Math.max(1, height);
    pointer.energy = Math.min(1, pointer.energy + Math.abs(x - pointer.targetX) * 4 + Math.abs(y - pointer.targetY) * 2);
    pointer.targetX = x;
    pointer.targetY = y;
  };
  const onLeave = () => {
    pointer.targetX = 0.5;
    pointer.targetY = 0.5;
  };
  const onScroll = () => { scrollTarget = window.scrollY; };
  const onResize = () => { resize(); sync(); };
  const observer = new MutationObserver(sync);
  const intersection = new IntersectionObserver(([entry]) => {
    intersecting = entry.isIntersecting;
    sync();
  });

  resize();
  observer.observe(root, { attributes: true, attributeFilter: ["data-motion-paused", "data-theme"] });
  intersection.observe(canvas);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  document.addEventListener("visibilitychange", sync);
  reducedMotion.addEventListener("change", sync);
  sync();

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    intersection.disconnect();
    window.removeEventListener("pointermove", onPointer);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", sync);
    reducedMotion.removeEventListener("change", sync);
    canvas.removeAttribute("data-environment-ready");
    clear();
  };
}
