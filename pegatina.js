// De cada foto nueva saca dos cosas: la foto cuadrada con su fondo y una miniatura en forma de pegatina.
let sesion;
const lienzo = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });
const cargarScript = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });

async function red() {
  return sesion ||= (async () => {
    if (!self.ort) await cargarScript("vendor/ort.wasm.min.js");
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = new URL("vendor/", location.href).href;
    return ort.InferenceSession.create("vendor/u2netp.onnx", { executionProviders: ["wasm"] });
  })().catch(e => { sesion = null; throw e; });
}
async function mascara(src) {
  const s = await red(), N = 320, c = lienzo(N, N), g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(src, 0, 0, N, N);
  const p = g.getImageData(0, 0, N, N).data, x = new Float32Array(3 * N * N), me = [.485, .456, .406], de = [.229, .224, .225];
  let mx = 1; for (let i = 0; i < p.length; i++) if (i % 4 < 3 && p[i] > mx) mx = p[i];
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) x[k * N * N + i] = (p[i * 4 + k] / mx - me[k]) / de[k];
  const o = Object.values(await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, N, N]) }))[0].data;
  let a = 1e9, b = -1e9; for (let i = 0; i < N * N; i++) { a = Math.min(a, o[i]); b = Math.max(b, o[i]); }
  const m = new Float32Array(N * N); for (let i = 0; i < N * N; i++) m[i] = (o[i] - a) / (b - a || 1);
  return m;
}
function caja(m, N = 320) {
  // el trozo conectado más grande
  const v = new Int32Array(N * N); let best = null, id = 0;
  for (let i = 0; i < N * N; i++) if (m[i] > .5 && !v[i]) {
    id++; const st = [i]; v[i] = id; let n = 0, x0 = N, y0 = N, x1 = 0, y1 = 0;
    while (st.length) { const q = st.pop(), x = q % N, y = q / N | 0; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const [r, ok] of [[q - 1, x > 0], [q + 1, x < N - 1], [q - N, y > 0], [q + N, y < N - 1]]) if (ok && m[r] > .5 && !v[r]) { v[r] = id; st.push(r); } }
    if (!best || n > best.n) best = { n, x0: x0 / N, y0: y0 / N, x1: (x1 + 1) / N, y1: (y1 + 1) / N };
  }
  return best && best.n > 150 ? best : null;
}
function recorta(src, b, f) {
  const W = src.width, H = src.height, cx = (b.x0 + b.x1) / 2 * W, cy = (b.y0 + b.y1) / 2 * H, r = Math.max((b.x1 - b.x0) * W, (b.y1 - b.y0) * H) * f / 2;
  const x = Math.max(0, cx - r), y = Math.max(0, cy - r), w = Math.min(W, cx + r) - x, h = Math.min(H, cy + r) - y, k = Math.min(1, 900 / Math.max(w, h)), c = lienzo(w * k, h * k);
  c.getContext("2d").drawImage(src, x, y, w, h, 0, 0, c.width, c.height); return c;
}
function reduce(c, max) { const k = Math.min(1, max / Math.max(c.width, c.height)), o = lienzo(c.width * k, c.height * k), g = o.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, o.width, o.height); return o; }
function url(c, alfa, max) {
  // Safari no sabe guardar WebP: entonces PNG con transparencia o JPEG sin ella
  let o = reduce(c, max), u = o.toDataURL("image/webp", .82);
  if (!u.startsWith("data:image/webp")) u = alfa ? o.toDataURL("image/png") : o.toDataURL("image/jpeg", .82);
  return u.length > 7e5 && max > 200 ? url(c, alfa, max * .8 | 0) : u;
}
async function leer(file) {
  const u = URL.createObjectURL(file);
  try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 2000 / Math.max(i.naturalWidth, i.naturalHeight)), c = lienzo(i.naturalWidth * k, i.naturalHeight * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return c; }
  finally { URL.revokeObjectURL(u); }
}
export async function procesar(file, hacerPegatina) {
  const im = await leer(file); let b = null, peg = null;
  try {
    b = caja(await mascara(im));
    if (b && hacerPegatina) { const z = recorta(im, b, 1.5), m = await mascara(z); if (caja(m)) peg = pegatina(z, m); }
  } catch (e) { console.warn("No se pudo quitar el fondo", e); }
  const c = cuadrada(im, b);
  return { grande: url(c, false, 900), mini: peg ? url(peg, true, 300) : url(c, false, 300), pegatina: !!peg };
}
// Cuadrado centrado en el coche (o en la foto, si no se ha encontrado)
function cuadrada(im, b) {
  const W = im.width, H = im.height, l = Math.min(W, H, b ? Math.max((b.x1 - b.x0) * W, (b.y1 - b.y0) * H) * 1.36 : 1e9);
  const cx = b ? (b.x0 + b.x1) / 2 * W : W / 2, cy = b ? (b.y0 + b.y1) / 2 * H : H / 2;
  const x = Math.min(Math.max(cx - l / 2, 0), W - l), y = Math.min(Math.max(cy - l / 2, 0), H - l), c = lienzo(l, l);
  c.getContext("2d").drawImage(im, x, y, l, l, 0, 0, l, l); return c;
}
function pegatina(src, m) {
  const N = 320, mc = lienzo(N, N), g = mc.getContext("2d"), d = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = Math.max(0, Math.min(1, (m[i] - .25) / .5)) * 255; }
  g.putImageData(d, 0, 0);
  const P = 30, W = src.width, H = src.height, coche = lienzo(W + 2 * P, H + 2 * P), q = coche.getContext("2d");
  q.drawImage(src, P, P); q.globalCompositeOperation = "destination-in"; q.imageSmoothingQuality = "high"; q.drawImage(mc, P, P, W, H);
  const o = lienzo(coche.width, coche.height), z = o.getContext("2d"), r = Math.max(7, Math.max(W, H) * .016);
  for (let a = 0; a < 28; a++) z.drawImage(mc, P + Math.cos(a / 14 * Math.PI) * r, P + Math.sin(a / 14 * Math.PI) * r, W, H);
  z.drawImage(coche, 0, 0);
  const px = z.getImageData(0, 0, o.width, o.height).data; let x0 = o.width, y0 = o.height, x1 = 0, y1 = 0;
  for (let y = 0; y < o.height; y += 2) for (let x = 0; x < o.width; x += 2) if (px[(y * o.width + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const f = lienzo(x1 - x0 + 2, y1 - y0 + 2); f.getContext("2d").drawImage(o, -x0, -y0); return f;
}
