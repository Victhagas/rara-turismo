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
  uniform float u_time;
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
      float wave = sin(p.y * 0.090 + p.x * 0.012 - u_time * 1.8);
      float crossing = sin(p.x * 0.032 - p.y * 0.106 + u_time * 1.4 + 0.5 * wave);
      vec2 displacement = vec2(
        (wave + 0.48 * crossing) * mix(0.38, 3.5, depth),
        (0.48 * wave + crossing) * mix(0.16, 1.9, depth)
      );
      vec2 samplePoint = uv + displacement * mask.r / size;
      color = texture2D(u_photo, samplePoint).rgb;
      alpha = min(mask.r, texture2D(u_mask, samplePoint).r);
      float highlight = smoothstep(0.60, 0.94, dot(color, vec3(0.24, 0.60, 0.16)));
      color += 0.052 * highlight * sin(p.x * 0.072 + p.y * 0.044 - u_time * 2.3 + crossing);
    } else if (p.x >= 1642.0 && p.x <= 1732.0 && p.y >= 214.0 && p.y <= 279.0) {
      float looseEdge = smoothstep(1643.0, 1724.0, p.x);
      float fold = (p.x - 1643.0) * 0.091 + (p.y - 220.0) * 0.018 - u_time * 3.2;
      float gust = 0.65 + 0.35 * sin(u_time * 0.89 + 1.0);
      vec2 displacement = vec2(1.65 * sin(fold + 0.85), 4.05 * sin(fold)) * looseEdge * gust;
      vec2 samplePoint = uv + displacement / size;
      float movingCloth = texture2D(u_mask, samplePoint).g;
      // Include the cloth's new outline and the narrow strip of hillside it uncovers.
      alpha = max(mask.g, movingCloth);
      color = texture2D(u_photo, samplePoint).rgb;
      color *= 1.0 + 0.085 * sin(fold - 0.45) * looseEdge * gust * movingCloth;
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
    const time = gl.getUniformLocation(program, "u_time");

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
        gl.uniform1f(time, seconds % (200 * Math.PI));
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
