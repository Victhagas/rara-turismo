// Outlines are in the pixel coordinates of the published Lake Como panorama.
const photoWidth = 1902;
const photoHeight = 827;

const openWater = [
  [0, 451], [924, 451], [1065, 452], [1280, 453], [1433, 453],
  [1435, 474], [1370, 480], [1354, 493], [1346, 504], [1240, 507],
  [1200, 512], [1189, 502], [1178, 505], [1176, 528], [1160, 544],
  [1160, 562], [1179, 580], [1242, 582], [1385, 576], [1464, 568],
  [1493, 559], [1517, 541], [1527, 534], [1536, 549], [1575, 554],
  [1601, 558], [1591, 573], [1572, 585], [1558, 606], [1542, 631],
  [1533, 648], [1515, 633], [1502, 640], [1494, 613], [1483, 613],
  [1477, 638], [1469, 645], [1462, 628], [1451, 636], [1452, 649],
  [1432, 664], [1426, 622], [1413, 622], [1408, 666], [1398, 671],
  [1384, 675], [1374, 692], [1361, 698], [1338, 705], [1334, 725],
  [1344, 738], [1319, 746], [1311, 765], [1294, 782], [1293, 802],
  [1250, 800], [1246, 793], [1230, 795], [1213, 814], [1200, 827], [0, 827],
];

const flag = [
  [1643, 219], [1650, 222], [1654, 226], [1661, 224], [1668, 224],
  [1677, 226], [1687, 229], [1699, 231], [1711, 235], [1723, 238],
  [1722, 246], [1721, 252], [1724, 258], [1724, 270], [1722, 272],
  [1713, 271], [1700, 269], [1695, 267], [1682, 266], [1673, 266],
  [1660, 268], [1646, 270], [1643, 270],
];

const vertexSource = `
  attribute vec2 a_position;
  varying vec2 v_screen;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    v_screen = a_position * vec2(0.5, -0.5) + 0.5;
  }
`;

const fragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif
  uniform sampler2D u_photo;
  uniform sampler2D u_mask;
  uniform vec2 u_view;
  uniform vec2 u_drawn;
  uniform vec2 u_offset;
  uniform vec3 u_waterPhase;
  uniform vec3 u_clothPhase;
  // Gust strength, travelling wind patch and surface drift cycle.
  uniform vec3 u_wind;
  varying vec2 v_screen;

  void main() {
    vec2 uv = (v_screen * u_view - u_offset) / u_drawn;
    vec2 size = vec2(${photoWidth}.0, ${photoHeight}.0);
    vec2 p = uv * size;
    vec2 mask = texture2D(u_mask, uv).rg;
    vec3 color;
    float alpha;

    if (mask.r > 0.002) {
      float depth = smoothstep(449.0, 827.0, p.y);
      // Project the ripples into the lake plane: close crests are farther apart.
      float lakeY = 65.0 * log(1.0 + max(p.y - 447.0, 0.0) / 80.0);
      float windPatch = sin(p.x * 0.0052 - lakeY * 0.067 + u_wind.y);
      float swell = sin(lakeY * 0.42 + p.x * 0.012 - u_waterPhase.x + 0.64 * windPatch);
      float crossing = sin(lakeY * 0.79 - p.x * 0.021 - u_waterPhase.y + 0.44 * swell);
      float ripple = sin(lakeY * 1.56 + p.x * 0.046 - u_waterPhase.z + crossing);
      float chop = mix(0.48, 1.0, u_wind.x) * (0.85 + 0.15 * windPatch);
      vec2 displacement = vec2(
        0.82 * swell + 0.51 * crossing + 0.18 * ripple,
        0.30 * swell + 0.61 * crossing + 0.32 * ripple
      ) * mix(0.3, 3.1, depth) * chop;
      // Let reflections drift with the surface. The second sample carries them
      // across the first sample's wrap, so the entire lake never rocks back.
      float drift = fract(u_wind.z + p.x * 0.00068 - lakeY * 0.007);
      float weight = smoothstep(0.0, 1.0, 1.0 - abs(2.0 * drift - 1.0));
      vec2 flow = vec2(2.6, -1.7) * mix(0.16, 1.0, depth);
      vec2 center = uv + displacement * mask.r / size;
      vec2 first = center + flow * (drift - 0.5) * mask.r / size;
      vec2 second = center + flow * (fract(drift + 0.5) - 0.5) * mask.r / size;
      color = mix(texture2D(u_photo, second).rgb, texture2D(u_photo, first).rgb, weight);
      alpha = min(mask.r, texture2D(u_mask, center).r);
      float highlight = smoothstep(0.60, 0.94, dot(color, vec3(0.24, 0.60, 0.16)));
      color += highlight * chop * (0.031 * ripple + 0.012 * crossing);
    } else if (p.x >= 1642.0 && p.x <= 1732.0 && p.y >= 212.0 && p.y <= 280.0) {
      float along = clamp((p.x - 1643.0) / 81.0, 0.0, 1.0);
      float hem = clamp((p.y - 222.0 - 14.0 * along) / (48.0 - 12.0 * along), 0.0, 1.0);
      float release = smoothstep(0.035, 1.0, along);
      float lift = sin(3.2 * along - u_clothPhase.z - 0.28 * hem);
      float fold = 7.3 * along + 0.73 * hem - u_clothPhase.x + 0.58 * lift;
      float flutter = 12.6 * along - 0.68 * hem - u_clothPhase.y + 0.58 * sin(fold);
      float breeze = mix(0.44, 1.12, u_wind.x);
      vec2 displacement = release * vec2(
        breeze * (1.5 * cos(fold) + 0.56 * sin(flutter)),
        2.30 * lift + breeze * (3.2 * sin(fold) + (0.45 + 0.52 * hem) * sin(flutter))
      );
      vec2 samplePoint = uv + displacement / size;
      float movingCloth = texture2D(u_mask, samplePoint).g;
      // Include the cloth's new outline and the narrow strip of hillside it uncovers.
      alpha = max(mask.g, movingCloth);
      color = texture2D(u_photo, samplePoint).rgb;
      color *= 1.0 + release * breeze * movingCloth * (0.043 * cos(fold) + 0.018 * cos(flutter));
    } else {
      gl_FragColor = vec4(0.0);
      return;
    }
    gl_FragColor = vec4(clamp(color, 0.0, 1.0) * alpha, alpha);
  }
`;

function makeMask() {
  const canvas = document.createElement("canvas");
  canvas.width = photoWidth;
  canvas.height = photoHeight;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return null;
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const paint = (points: number[][], color: string, blur: string) => {
    context.filter = blur;
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) context.lineTo(x, y);
    context.closePath();
    context.fill();
  };

  paint(openWater, "#f00", "blur(2px)");
  paint(flag, "#0f0", "blur(0.5px)");
  return canvas;
}

function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const result = gl.createShader(type);
  if (!result) throw new Error("Could not allocate a motion shader.");
  gl.shaderSource(result, source);
  gl.compileShader(result);
  if (gl.getShaderParameter(result, gl.COMPILE_STATUS)) return result;
  gl.deleteShader(result);
  throw new Error("Could not compile a motion shader.");
}

function createRenderer(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  const mask = makeMask();
  if (!gl || !mask) return null;

  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  if (!program || !buffer) return null;

  const textures: WebGLTexture[] = [];
  const shaders: WebGLShader[] = [];
  const dispose = () => {
    for (const texture of textures) gl.deleteTexture(texture);
    for (const item of shaders) gl.deleteShader(item);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };

  try {
    shaders.push(shader(gl, gl.VERTEX_SHADER, vertexSource));
    shaders.push(shader(gl, gl.FRAGMENT_SHADER, fragmentSource));
    for (const item of shaders) gl.attachShader(program, item);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error("Could not link the motion shader.");
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    [image, mask].forEach((source, index) => {
      const texture = gl.createTexture();
      if (!texture) throw new Error("Could not allocate a motion texture.");
      textures.push(texture);
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.uniform1i(gl.getUniformLocation(program, index === 0 ? "u_photo" : "u_mask"), index);
    });

    const view = gl.getUniformLocation(program, "u_view");
    const drawn = gl.getUniformLocation(program, "u_drawn");
    const offset = gl.getUniformLocation(program, "u_offset");
    const waterPhase = gl.getUniformLocation(program, "u_waterPhase");
    const clothPhase = gl.getUniformLocation(program, "u_clothPhase");
    const wind = gl.getUniformLocation(program, "u_wind");
    const turn = 2 * Math.PI;

    const resize = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const density = Math.min(devicePixelRatio || 1, 3, Math.sqrt(8_300_000 / (width * height)));
      const w = Math.max(1, Math.round(width * density));
      const h = Math.max(1, Math.round(height * density));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);

      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const drawnWidth = image.naturalWidth * scale;
      const drawnHeight = image.naturalHeight * scale;
      const [x, y] = getComputedStyle(image).objectPosition.split(" ");
      const align = (value: string, fallback: number) => value?.endsWith("%") ? parseFloat(value) / 100 : fallback;
      gl.uniform2f(view, width, height);
      gl.uniform2f(drawn, drawnWidth, drawnHeight);
      gl.uniform2f(offset, (width - drawnWidth) * align(x, 0.5), (height - drawnHeight) * align(y, 0.4));
    };

    resize();
    return {
      resize,
      draw(seconds: number) {
        // Breezes arrive over several time scales. Slowly changing phase speed
        // keeps adjacent folds related without making the whole scene restart.
        const gust = 0.5 + 0.23 * Math.sin(seconds * turn / 18.7) +
          0.18 * Math.sin(seconds * turn / 51.1 + 1.7) + 0.09 * Math.sin(seconds * turn / 78.6 - 0.5);
        const waterTime = seconds + 1.8 * Math.sin(seconds * 0.178 + 0.4) + 2.34 * Math.sin(seconds * 0.069);
        const clothTime = seconds + 1.65 * Math.sin(seconds * 0.252 + 0.1) + 2.25 * Math.sin(seconds * 0.083 - 0.9);
        gl.uniform3f(wind, gust, (seconds * 0.22) % turn, (waterTime / 8.9) % 1);
        gl.uniform3f(waterPhase, (waterTime * 1.12) % turn, (waterTime * 1.64) % turn,
          (waterTime * 2.57 + Math.sin(seconds * 0.27)) % turn);
        gl.uniform3f(clothPhase, (clothTime * 2.62) % turn,
          (clothTime * 3.8 + Math.sin(seconds * 0.69)) % turn, (seconds * 0.73) % turn);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose,
    };
  } catch {
    dispose();
    return null;
  }
}

export function initDayMotion(figure: HTMLElement): () => void {
  const image = figure.querySelector("img");
  const canvas = figure.querySelector("canvas");
  if (!image || !canvas) return () => {};

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let renderer: ReturnType<typeof createRenderer> = null;
  let frame = 0;
  let lastDraw = 0;
  let visible = false;
  let failed = false;
  let contextLost = false;

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    canvas.style.visibility = "hidden";
  };

  const draw = (now: number) => {
    if (now - lastDraw >= 32) {
      renderer?.draw(now / 1000);
      lastDraw = now;
    }
    frame = requestAnimationFrame(draw);
  };

  const sync = () => {
    if (!visible || reducedMotion.matches || document.hidden || failed || contextLost ||
        figure.hasAttribute("data-motion-paused") || figure.hasAttribute("data-scene-hidden") || !image.complete || !image.naturalWidth) {
      if (reducedMotion.matches || failed || contextLost) figure.removeAttribute("data-motion-ready");
      stop();
      return;
    }
    if (frame) return;
    renderer ??= createRenderer(canvas, image);
    if (!renderer) {
      failed = true;
      figure.removeAttribute("data-motion-ready");
      stop();
      return;
    }
    renderer.resize();
    renderer.draw(performance.now() / 1000);
    canvas.style.visibility = "visible";
    figure.setAttribute("data-motion-ready", "");
    frame = requestAnimationFrame(draw);
  };

  const lose = (event: Event) => {
    event.preventDefault();
    contextLost = true;
    renderer = null;
    sync();
  };
  const restore = () => {
    contextLost = false;
    sync();
  };

  canvas.style.visibility = "hidden";
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(() => {
    renderer?.resize();
    if (frame) renderer?.draw(performance.now() / 1000);
  });
  const pause = new MutationObserver(sync);
  intersection.observe(figure);
  resize.observe(figure);
  pause.observe(figure, { attributes: true, attributeFilter: ["data-motion-paused", "data-scene-hidden"] });
  reducedMotion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  image.addEventListener("load", sync);
  canvas.addEventListener("webglcontextlost", lose);
  canvas.addEventListener("webglcontextrestored", restore);

  return () => {
    stop();
    figure.removeAttribute("data-motion-ready");
    intersection.disconnect();
    resize.disconnect();
    pause.disconnect();
    reducedMotion.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
    image.removeEventListener("load", sync);
    canvas.removeEventListener("webglcontextlost", lose);
    canvas.removeEventListener("webglcontextrestored", restore);
    renderer?.dispose();
  };
}
