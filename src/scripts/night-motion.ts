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

  float signedGreen(vec3 color) {
    return color.g - dot(color.rb, vec2(0.5));
  }

  // Isolate point highlights in both image axes. A long, thin curtain remains bright
  // along one axis, while an individual star has darker sky around it in both.
  vec3 starLight(vec2 at, vec3 color) {
    if (min(color.r, color.b) < 0.025) return vec3(0.0);
    vec2 d = u_texel * 1.7;
    vec3 across = 0.5 * (texture2D(u_photo, at + vec2(d.x, 0.0)).rgb
      + texture2D(u_photo, at - vec2(d.x, 0.0)).rgb);
    vec3 along = 0.5 * (texture2D(u_photo, at + vec2(0.0, d.y)).rgb
      + texture2D(u_photo, at - vec2(0.0, d.y)).rgb);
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

  void main() {
    vec2 uv = u_origin + v_uv * u_extent;
    // Follow the distant ridge of this panorama. Snow, buildings and water are all held still.
    float ridge = mix(0.65, 0.54, smoothstep(0.80, 0.96, uv.x));
    float sky = 1.0 - smoothstep(ridge - 0.055, ridge, uv.y);
    if (sky < 0.001) {
      gl_FragColor = vec4(0.0);
      return;
    }

    // Broad folds alter the sampling coordinates of the photographed curtains.
    float fold = sin(u_time * 0.33 + uv.x * 8.0 - uv.y * 4.0);
    float ripple = sin(u_time * 0.57 - uv.x * 16.0 + uv.y * 5.0);
    vec2 displacement = vec2(0.0075 * fold + 0.0020 * ripple,
      0.006 * sin(u_time * 0.37 + uv.x * 10.5 + uv.y * 2.5));
    vec2 cursorDistance = (v_uv - u_pointer.xy) * u_extent;
    cursorDistance.x *= 2.35;
    float touch = exp(-dot(cursorDistance, cursorDistance) * 15.0) * u_pointer.z;
    displacement.x += (u_pointer.x - 0.5) * 0.042 * touch;
    displacement.y += (u_pointer.y - 0.42) * 0.030 * touch;

    // Use one continuous mapping across the entire sky. A per-pixel colour key
    // can cut little holes where a green filament turns white or purple.
    float region = curtainRegion(uv);
    if (region < 0.001) {
      gl_FragColor = vec4(0.0);
      return;
    }
    vec2 edge = smoothstep(vec2(0.0), vec2(0.025), min(uv, 1.0 - uv));
    vec2 sampleUV = uv + displacement * sky * region * edge;
    vec3 original = texture2D(u_photo, uv).rgb;
    vec3 offsetColor = texture2D(u_photo, sampleUV).rgb;
    vec3 transported = offsetColor - starLight(sampleUV, offsetColor);
    vec3 fixedStars = starLight(uv, original);
    float glimmer = 0.038 * sin(u_time * 0.58 - uv.x * 7.0 + uv.y * 3.0);
    vec3 result = transported + fixedStars + max(signedGreen(transported), 0.0) * glimmer * vec3(0.34, 1.0, 0.52);
    gl_FragColor = vec4(result, smoothstep(0.0, 0.12, sky));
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
  } catch {
    dispose();
    return;
  }
  const origin = gl.getUniformLocation(program, "u_origin");
  const extent = gl.getUniformLocation(program, "u_extent");
  const time = gl.getUniformLocation(program, "u_time");
  const cursor = gl.getUniformLocation(program, "u_pointer");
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

      const coverScale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const extentX = width / (image.naturalWidth * coverScale);
      const extentY = height / (image.naturalHeight * coverScale);
      const [x, y] = getComputedStyle(image).objectPosition.split(/\s+/);
      gl.uniform2f(origin, (1 - extentX) * positionFraction(x), (1 - extentY) * positionFraction(y));
      gl.uniform2f(extent, extentX, extentY);
      return true;
    },
    draw(seconds: number, pointer: { x: number; y: number; strength: number }) {
      gl.uniform1f(time, seconds);
      gl.uniform3f(cursor, pointer.x, pointer.y, pointer.strength);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    clear,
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
  let disposed = false;
  let visible = false;
  let frame = 0;
  let lastDraw = 0;
  let seconds = 0;
  const pointer = { x: 0.5, y: 0.3, strength: 0 };
  const targetPointer = { x: 0.5, y: 0.3, strength: 0 };

  const render = (now: number) => {
    if (now - lastDraw >= 1000 / 30 - 1) {
      seconds += Math.min((now - lastDraw) / 1000, 0.07);
      pointer.x += (targetPointer.x - pointer.x) * 0.12;
      pointer.y += (targetPointer.y - pointer.y) * 0.12;
      pointer.strength += (targetPointer.strength - pointer.strength) * 0.10;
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
    if (staticImage) canvas.style.visibility = "hidden";
    if (disposed || staticImage || !visible || document.hidden || !image.naturalWidth) return;

    if (!tried) {
      tried = true;
      renderer = createRenderer(canvas, image);
    }
    if (!renderer?.resize()) return;
    renderer.draw(seconds, pointer);
    canvas.style.visibility = "visible";
    figure.setAttribute("data-motion-ready", "");
    lastDraw = performance.now();
    frame = requestAnimationFrame(render);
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
  const resetPointer = () => { targetPointer.strength = 0; };
  const onPointer = (event: PointerEvent) => {
    if (!visible || motion.matches || figure.hasAttribute("data-motion-paused")) return;
    const bounds = image.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) {
      resetPointer();
      return;
    }
    targetPointer.x = x;
    targetPointer.y = y;
    targetPointer.strength = 1;
  };

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(sync);
  const pause = new MutationObserver(sync);
  intersection.observe(figure);
  resize.observe(figure);
  pause.observe(figure, { attributes: true, attributeFilter: ["data-motion-paused"] });
  image.addEventListener("load", sync);
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetPointer);

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    intersection.disconnect();
    resize.disconnect();
    pause.disconnect();
    image.removeEventListener("load", sync);
    document.removeEventListener("visibilitychange", sync);
    motion.removeEventListener("change", sync);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    window.removeEventListener("pointermove", onPointer);
    document.documentElement.removeEventListener("pointerleave", resetPointer);
    renderer?.clear();
    renderer?.dispose();
    figure.removeAttribute("data-motion-ready");
  };
}
