function smoothstep(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function initOpening(opening: HTMLElement, photo: HTMLElement) {
  const cover = opening.querySelector<HTMLElement>(".hero");
  const cue = opening.querySelector<HTMLAnchorElement>(".opening-next");
  if (!cover || !cue) return;

  const root = document.documentElement;
  const masthead = document.querySelector<HTMLElement>(".topbar");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let queued = false;
  let previous = -1;

  const update = () => {
    queued = false;
    const height = cover.offsetHeight;
    const progress = Math.max(0, Math.min(1, -opening.getBoundingClientRect().top / Math.max(1, height)));
    const flowing = !reduce.matches && !root.hasAttribute("data-motion-paused");
    opening.classList.toggle("is-flowing", flowing);
    root.toggleAttribute("data-on-cover", progress < 0.52);
    photo.toggleAttribute("data-scene-hidden", flowing && progress >= 0.96);
    // Once the cue fades, its keyboard stop also gives way to the invitation.
    cue.inert = flowing && progress > 0.55;

    if (previous === progress) return;
    previous = progress;
    const dissolve = smoothstep(0.08, 0.96, progress);
    const signature = smoothstep(0.02, 0.54, progress);
    masthead?.style.setProperty("--nav-opacity", String(smoothstep(0.22, 0.9, progress)));
    opening.style.setProperty("--sky-solid", `${100 - dissolve * 146}%`);
    opening.style.setProperty("--sky-clear", `${146 - dissolve * 146}%`);
    opening.style.setProperty("--photo-opacity", String(1 - dissolve * 0.55));
    opening.style.setProperty("--brand-opacity", String(1 - signature));
    opening.style.setProperty("--brand-size", String(1 - signature * 0.12));
    opening.style.setProperty("--brand-rise", `${signature * 38}px`);
  };
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }
  window.addEventListener("scroll", schedule, { passive: true });
  const resize = new ResizeObserver(schedule);
  resize.observe(cover);
  reduce.addEventListener("change", update);
  new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ["data-motion-paused"] });
  window.addEventListener("pageshow", update);
  update();
}
