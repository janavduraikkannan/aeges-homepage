export function coverAmount(p) {
  return Math.min(1, Math.max(0, p <= 0.5 ? 2 * p : 2 * (1 - p)));
}

const KINDS = { halftone: 0, lines: 1, shield: 2 };

const VERTEX = 'attribute vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }';
const FRAGMENT = `
precision mediump float;
uniform vec2 size; uniform float amount; uniform float kind; uniform float scale; uniform vec3 ink;
float soft(float edge, float x) { return 1.0 - smoothstep(edge - 1.0, edge + 1.0, x); }
void main() {
  vec2 px = gl_FragCoord.xy / scale;
  vec2 res = size / scale;
  vec2 uv = px / res;
  float a;
  if (kind < 0.5) {
    // halftone: a screen of dots at 45 degrees that swells from the bottom edge upward
    float cell = 22.0;
    vec2 r = mat2(0.7071, -0.7071, 0.7071, 0.7071) * px;
    float local = clamp(amount * 1.7 - 0.7 * uv.y, 0.0, 1.0);
    float d = length(mod(r, cell) - cell * 0.5);
    a = local <= 0.0 ? 0.0 : soft(local * cell * 0.76, d);
  } else if (kind < 1.5) {
    // lines: engraved, slightly wavering strokes that thicken until they meet
    float period = 13.0;
    float v = px.y + px.x * 0.45 + sin(px.x * 0.018) * 7.0 + sin(px.y * 0.011) * 5.0;
    float local = clamp(amount * 1.7 - 0.7 * uv.x, 0.0, 1.0);
    float d = abs(mod(v, period) - period * 0.5);
    a = local <= 0.0 ? 0.0 : soft(local * (period * 0.5 + 1.5), d);
  } else {
    // shield: concentric bands and spokes closing inward from the rim
    vec2 c = px - res * 0.5;
    float far = length(res * 0.5);
    float d = length(c) / far;
    float local = clamp(amount * 2.0 - (1.0 - d), 0.0, 1.0);
    float band = far / 22.0;
    float ring = abs(mod(length(c) + sin(atan(c.y, c.x) * 36.0) * 3.0, band) - band * 0.5);
    a = local <= 0.0 ? 0.0 : soft(local * (band * 0.5 + 1.5), ring);
  }
  if (amount >= 0.999) a = 1.0;
  gl_FragColor = vec4(ink * a, a);
}`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function setup(canvas) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'at');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const where = Object.fromEntries(['size', 'amount', 'kind', 'scale', 'ink'].map((n) => [n, gl.getUniformLocation(program, n)]));
  return { gl, where };
}

export function createCover(canvas) {
  let ctx = setup(canvas);
  const flat = document.createElement('div'); // plain fade for when WebGL is missing or lost
  flat.className = 'cover-flat';
  flat.setAttribute('aria-hidden', 'true');
  canvas.after(flat);
  const lost = (e) => { e.preventDefault(); ctx = null; canvas.hidden = true; };
  canvas.addEventListener('webglcontextlost', lost);
  if (!ctx) canvas.hidden = true;

  return {
    draw(kind, p, colorHex) {
      const amount = coverAmount(p);
      canvas.dataset.amount = amount.toFixed(3);
      flat.style.opacity = ctx ? 0 : amount;
      flat.style.background = colorHex;
      flat.style.visibility = !ctx && amount > 0 ? 'visible' : 'hidden';
      if (!ctx) return;
      canvas.style.visibility = amount > 0 ? 'visible' : 'hidden';
      if (amount <= 0) return;
      const scale = Math.min(devicePixelRatio || 1, 1.5);
      const w = Math.round(innerWidth * scale), h = Math.round(innerHeight * scale);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const { gl, where } = ctx;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(where.size, w, h);
      gl.uniform1f(where.scale, scale);
      gl.uniform1f(where.amount, amount);
      gl.uniform1f(where.kind, KINDS[kind] ?? 0);
      gl.uniform3fv(where.ink, rgb(colorHex));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() { canvas.removeEventListener('webglcontextlost', lost); flat.remove(); canvas.dataset.amount = '0'; canvas.style.visibility = 'hidden'; }
  };
}
