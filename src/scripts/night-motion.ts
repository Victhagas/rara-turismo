const vertexSource = `
  attribute vec2 a_position;
  varying vec2 v_uv;

  void main() {
    v_uv = vec2(a_position.x * 0.5 + 0.5, 0.5 - a_position.y * 0.5);
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const fragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  varying vec2 v_uv;
  uniform sampler2D u_photo;
  uniform vec2 u_origin;
  uniform vec2 u_extent;
  uniform vec2 u_texel;
  uniform float u_time;
  uniform vec3 u_pointer;
  uniform vec2 u_trail;
  uniform float u_brushRadius;

  float signedGreen(vec3 color) {
    return color.g - dot(color.rb, vec2(0.5));
  }

  // Isolate point highlights in both image axes. A long, thin curtain remains bright
  // along one axis, while an individual star has darker sky around it in both.
  vec3 starLight(vec2 at, vec3 color, out vec3 localDetail) {
    localDetail = vec3(0.0);
    if (max(color.g, min(color.r, color.b)) < 0.025) return vec3(0.0);
    vec2 d = u_texel * 1.7;
    vec3 across = 0.5 * (texture2D(u_photo, at + vec2(d.x, 0.0)).rgb
      + texture2D(u_photo, at - vec2(d.x, 0.0)).rgb);
    vec3 along = 0.5 * (texture2D(u_photo, at + vec2(0.0, d.y)).rgb
      + texture2D(u_photo, at - vec2(0.0, d.y)).rgb);
    localDetail = color - 0.5 * (across + along);
    vec3 peak = max(color - max(across, along), 0.0);
    float neutral = min(min(peak.r, peak.g), peak.b);
    return peak * smoothstep(0.025, 0.12, neutral);
  }

  float emissionAt(vec2 at) {
    vec3 colour = texture2D(u_photo, at).rgb;
    float violet = min(colour.r, colour.b) - colour.g;
    return smoothstep(0.012, 0.095, max(signedGreen(colour), violet));
  }

  float curtainRegion(vec2 uv) {
    const vec2 spacing = vec2(1.0 / 26.0, 1.0 / 12.0);
    vec2 cell = uv / spacing;
    vec2 origin = floor(cell) * spacing;
    vec2 t = smoothstep(vec2(0.0), vec2(1.0), fract(cell));
    return mix(
      mix(emissionAt(origin), emissionAt(origin + vec2(spacing.x, 0.0)), t.x),
      mix(emissionAt(origin + vec2(0.0, spacing.y)), emissionAt(origin + spacing), t.x),
      t.y
    );
  }

  float openSky(vec2 uv) {
    // Fade the motion out above the snowy ridgeline, including the low saddle at center.
    float limit = 0.632 - 0.022 * smoothstep(0.46, 0.65, uv.x)
      - 0.104 * smoothstep(0.76, 0.96, uv.x);
    return 1.0 - smoothstep(limit - 0.085, limit, uv.y);
  }

  vec2 brushOffset() {
    if (u_pointer.z < 0.001) return vec2(0.0);
    // Work in brush radii on the display so portrait and landscape get the same bend.
    vec2 aspect = vec2(u_extent.x * u_texel.y / (u_extent.y * u_texel.x), 1.0);
    vec2 p = (v_uv - u_pointer.xy) * aspect / u_brushRadius;
    float reach = 1.0 - smoothstep(0.0, 2.0, length(p));
    if (reach <= 0.0) return vec2(0.0);
    vec2 stroke = (u_pointer.xy - u_trail) * aspect / u_brushRadius;
    stroke /= sqrt(1.0 + dot(stroke, stroke));
    float contact = reach * u_pointer.z;
    // A local twist rolls neighbouring strands together. Dragging carries the
    // folds in the direction of travel; a resting pointer leaves a gentle bow.
    float angle = contact * (0.68 + 0.38 * stroke.x - 0.18 * stroke.y);
    float s = sin(angle), c = cos(angle);
    vec2 bent = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    bent -= contact * reach * (vec2(0.23, -0.09) + 0.65 * stroke);
    return (bent - p) * u_brushRadius * u_extent / aspect;
  }

  void main() {
    vec2 uv = u_origin + v_uv * u_extent;
    float sky = openSky(uv);
    if (sky < 0.001) {
      // The original photograph supplies the city, fjord and mountain ridge.
      gl_FragColor = vec4(0.0);
      return;
    }
    vec3 original = texture2D(u_photo, uv).rgb;

    // Broad folds alter the sampling coordinates of the photographed curtains.
    float fold = sin(u_time * 0.33 + uv.x * 8.0 - uv.y * 4.0);
    float ripple = sin(u_time * 0.57 - uv.x * 16.0 + uv.y * 5.0);
    vec2 displacement = vec2(0.0075 * fold + 0.0020 * ripple,
      0.006 * sin(u_time * 0.37 + uv.x * 10.5 + uv.y * 2.5));

    // Use one continuous mapping across the entire sky. A per-pixel colour key
    // can cut little holes where a green filament turns white or purple.
    float region = curtainRegion(uv);
    vec2 edge = smoothstep(vec2(0.0), vec2(0.025), min(uv, 1.0 - uv));
    vec2 brush = brushOffset();
    vec2 offset = (displacement * region + brush) * sky * edge;
    vec2 sampleUV = uv + offset * openSky(uv + offset);
    vec3 offsetColor = texture2D(u_photo, sampleUV).rgb;
    vec3 detail, unused;
    vec3 transported = offsetColor - starLight(sampleUV, offsetColor, detail);
    vec3 fixedStars = starLight(uv, original, unused);
    // Restore fine contrast in the green rays after bilinear resampling. Limit
    // the correction in highlights, dark sky and along the horizon.
    float curtain = sky * smoothstep(0.035, 0.22, signedGreen(transported));
    transported += curtain * 0.32 * clamp(detail, -0.04, 0.04);
    float glimmer = 0.038 * sin(u_time * 0.58 - uv.x * 7.0 + uv.y * 3.0);
    vec3 result = transported + fixedStars
      + max(signedGreen(transported), 0.0) * glimmer * sky * region * vec3(0.34, 1.0, 0.52);
    // Composite the moving curtain over the photo. An empty texture emits
    // no light, so a failed upload cannot black out the underlying sky.
    float coverage = sky * max(region, smoothstep(0.012, 0.095,
      max(signedGreen(original), signedGreen(offsetColor))));
    gl_FragColor = vec4(result, coverage);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function positionFraction(value: string | undefined) {
  if (value?.endsWith("%")) return Number.parseFloat(value) / 100;
  if (value === "left" || value === "top") return 0;
  if (value === "right" || value === "bottom") return 1;
  return 0.5;
}

function createRenderer(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
    powerPreference: "low-power",
  });
  if (!gl) return;

  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  const quad = gl.createBuffer();
  const photo = gl.createTexture();
  const dispose = () => {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.deleteProgram(program);
    gl.deleteBuffer(quad);
    gl.deleteTexture(photo);
  };
  if (!vertex || !fragment || !program || !quad || !photo) {
    dispose();
    return;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return;
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, photo);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (gl.getError() !== gl.NO_ERROR) {
      dispose();
      return;
    }
  } catch {
    dispose();
    return;
  }
  const origin = gl.getUniformLocation(program, "u_origin");
  const extent = gl.getUniformLocation(program, "u_extent");
  const time = gl.getUniformLocation(program, "u_time");
  const cursor = gl.getUniformLocation(program, "u_pointer");
  const trail = gl.getUniformLocation(program, "u_trail");
  const brushRadius = gl.getUniformLocation(program, "u_brushRadius");
  gl.uniform2f(gl.getUniformLocation(program, "u_texel"), 1 / image.naturalWidth, 1 / image.naturalHeight);
  const clear = () => gl.clear(gl.COLOR_BUFFER_BIT);

  return {
    resize() {
      const { width, height } = image.getBoundingClientRect();
      if (!width || !height) return false;
      // Native source detail and display density determine the render size independently
      // of the CSS crop. Wide desktop layouts should never stretch a low-resolution preview.
      const density = Math.min(devicePixelRatio || 1, 3, Math.sqrt(8_300_000 / (width * height)));
      const w = Math.max(1, Math.round(width * density));
      const h = Math.max(1, Math.round(height * density));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      const radiusInPixels = Math.min(42, Math.max(21, Math.min(width, height) * 0.055));
      gl.uniform1f(brushRadius, radiusInPixels / height);

      const coverScale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const extentX = width / (image.naturalWidth * coverScale);
      const extentY = height / (image.naturalHeight * coverScale);
      const [x, y] = getComputedStyle(image).objectPosition.split(/\s+/);
      gl.uniform2f(origin, (1 - extentX) * positionFraction(x), (1 - extentY) * positionFraction(y));
      gl.uniform2f(extent, extentX, extentY);
      return true;
    },
    draw(seconds: number, pointer: { x: number; y: number; strength: number; trailX: number; trailY: number }) {
      gl.uniform1f(time, seconds);
      gl.uniform3f(cursor, pointer.x, pointer.y, pointer.strength);
      gl.uniform2f(trail, pointer.trailX, pointer.trailY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    clear,
    isHealthy: () => !gl.isContextLost() && gl.getError() === gl.NO_ERROR,
    dispose,
  };
}

export function initNightMotion(figure: HTMLElement): () => void {
  const image = figure.querySelector("img");
  const canvas = figure.querySelector("canvas");
  if (!image || !canvas) return () => {};

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let renderer: ReturnType<typeof createRenderer>;
  let tried = false;
  let source = "";
  let decodedSource = "";
  let disposed = false;
  let visible = false;
  let frame = 0;
  let lastDraw = 0;
  let interactiveUntil = 0;
  let seconds = 0;
  const pointer = { x: 0.5, y: 0.3, strength: 0, trailX: 0.5, trailY: 0.3 };
  const targetPointer = { x: 0.5, y: 0.3, strength: 0 };

  const render = (now: number) => {
    const interactive = now < interactiveUntil;
    if (now - lastDraw >= 1000 / (interactive ? 60 : 30) - 1) {
      const delta = Math.min((now - lastDraw) / 1000, 0.08);
      seconds += delta;
      const follow = 1 - Math.exp(-delta * 18);
      const settle = 1 - Math.exp(-delta * 5);
      pointer.x += (targetPointer.x - pointer.x) * follow;
      pointer.y += (targetPointer.y - pointer.y) * follow;
      pointer.trailX += (pointer.x - pointer.trailX) * settle;
      pointer.trailY += (pointer.y - pointer.trailY) * settle;
      pointer.strength += (targetPointer.strength - pointer.strength) * (targetPointer.strength ? follow : settle);
      renderer?.draw(seconds, pointer);
      lastDraw = now;
    }
    frame = requestAnimationFrame(render);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    const staticImage = motion.matches || figure.hasAttribute("data-motion-paused");
    const loadedSource = image.currentSrc || image.src;
    if (loadedSource !== source) {
      renderer?.dispose();
      renderer = undefined;
      tried = false;
      source = loadedSource;
      figure.removeAttribute("data-motion-ready");
      canvas.style.visibility = "hidden";
    }
    const sceneHidden = figure.hasAttribute("data-scene-hidden");
    if (disposed || staticImage || sceneHidden || !visible || document.hidden ||
        !image.complete || !image.naturalWidth || decodedSource !== loadedSource) {
      canvas.style.visibility = "hidden";
      return;
    }

    if (!tried) {
      tried = true;
      renderer = createRenderer(canvas, image);
    }
    if (!renderer?.resize()) return;
    renderer.draw(seconds, pointer);
    if (!renderer.isHealthy()) {
      canvas.style.visibility = "hidden";
      figure.removeAttribute("data-motion-ready");
      renderer.dispose();
      renderer = undefined;
      return;
    }
    canvas.style.visibility = "visible";
    figure.setAttribute("data-motion-ready", "");
    lastDraw = performance.now();
    frame = requestAnimationFrame(render);
  };
  const onImageLoad = () => {
    const loadedSource = image.currentSrc || image.src;
    // WebP exposes its dimensions with the first bytes of the response.
    // Upload only once the complete photograph has been decoded.
    image.decode().then(() => {
      if (disposed || (image.currentSrc || image.src) !== loadedSource) return;
      decodedSource = loadedSource;
      sync();
    }, () => {
      if (disposed || (image.currentSrc || image.src) !== loadedSource) return;
      decodedSource = "";
      sync();
    });
  };
  const onContextLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    renderer = undefined;
    canvas.style.visibility = "hidden";
    figure.removeAttribute("data-motion-ready");
  };
  const onContextRestored = () => {
    tried = false;
    sync();
  };
  const resetPointer = () => {
    if (targetPointer.strength) interactiveUntil = performance.now() + 750;
    targetPointer.strength = 0;
  };
  const onPointer = (event: PointerEvent) => {
    if (!visible || motion.matches || figure.hasAttribute("data-motion-paused") || figure.hasAttribute("data-scene-hidden")) return;
    const bounds = image.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) {
      resetPointer();
      return;
    }
    if (targetPointer.strength === 0 && pointer.strength < 0.01) {
      pointer.x = pointer.trailX = x;
      pointer.y = pointer.trailY = y;
    }
    targetPointer.x = x;
    targetPointer.y = y;
    targetPointer.strength = 1;
    interactiveUntil = performance.now() + 750;
  };
  const endTouch = (event: PointerEvent) => {
    if (event.pointerType === "touch") resetPointer();
  };

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(sync);
  const pause = new MutationObserver(sync);
  intersection.observe(figure);
  resize.observe(figure);
  pause.observe(figure, { attributes: true, attributeFilter: ["data-motion-paused", "data-scene-hidden"] });
  image.addEventListener("load", onImageLoad);
  if (image.complete && image.naturalWidth) onImageLoad();
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerdown", onPointer, { passive: true });
  window.addEventListener("pointerup", endTouch, { passive: true });
  window.addEventListener("pointercancel", resetPointer);
  document.documentElement.addEventListener("pointerleave", resetPointer);

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    intersection.disconnect();
    resize.disconnect();
    pause.disconnect();
    image.removeEventListener("load", onImageLoad);
    document.removeEventListener("visibilitychange", sync);
    motion.removeEventListener("change", sync);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("pointerdown", onPointer);
    window.removeEventListener("pointerup", endTouch);
    window.removeEventListener("pointercancel", resetPointer);
    document.documentElement.removeEventListener("pointerleave", resetPointer);
    renderer?.clear();
    renderer?.dispose();
    canvas.style.visibility = "hidden";
    figure.removeAttribute("data-motion-ready");
  };
}
