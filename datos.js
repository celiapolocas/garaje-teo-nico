// Capa de datos. El catálogo inicial es un JSON fijo; aquí se guardan solo los cambios y los coches nuevos.
import { firebaseConfig, USUARIO } from "./config.js";

export const compartido = !!firebaseConfig.apiKey;
let base = [], cambios = {}, avisar = () => {}, fb, fs, au;
const cacheFotos = new Map();

export function coches() {
  const m = new Map(base.map(c => [c.id, c]));
  for (const [id, x] of Object.entries(cambios)) m.set(id, { ...(m.get(id) || { fotos: [], top: 0 }), ...x, id });
  return [...m.values()].filter(c => !c.borrado && c.nombre);
}
export const siguienteNumero = () => Math.max(0, ...base.map(c => c.n), ...Object.values(cambios).map(c => c.n || 0)) + 1;

/* --- modo solo en este dispositivo --- */
let idb;
const abrir = () => idb ||= new Promise((ok, no) => {
  const r = indexedDB.open("garaje-teo-nico", 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("coches"); r.result.createObjectStore("fotos"); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const op = async (tabla, modo, f) => {
  const d = await abrir();
  return new Promise((ok, no) => { const t = d.transaction(tabla, modo), r = f(t.objectStore(tabla)); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); });
};

export async function iniciar(cb, pedirCodigo) {
  avisar = cb;
  base = await (await fetch("catalogo.json")).json();
  if (!compartido) {
    try {
      const ks = await op("coches", "readonly", s => s.getAllKeys()), vs = await op("coches", "readonly", s => s.getAll());
      ks.forEach((k, i) => cambios[k] = vs[i]);
    } catch (e) { console.warn("Sin almacenamiento local", e); }
    return avisar();
  }
  avisar();
  fb = await import("./vendor/firebase.js");
  const app = fb.initializeApp(firebaseConfig);
  au = fb.getAuth(app);
  fs = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache() });
  let quitar;
  fb.onAuthStateChanged(au, u => {
    quitar?.(); quitar = null;
    if (!u) return pedirCodigo();
    quitar = fb.onSnapshot(fb.collection(fs, "coches"), s => {
      s.docChanges().forEach(c => { if (c.type === "removed") delete cambios[c.doc.id]; else cambios[c.doc.id] = c.doc.data(); });
      avisar();
    }, e => console.error("Firestore", e));
  });
}
export const entrar = codigo => fb.signInWithEmailAndPassword(au, USUARIO, codigo);

export async function guardar(id, x) {
  x = { ...x, tocado: Date.now() };
  cambios[id] = { ...(cambios[id] || {}), ...x };
  avisar();
  // Con Firebase no esperamos a la red: sin conexión se queda en cola y se sube sola después
  if (compartido) { fb.setDoc(fb.doc(fs, "coches", id), x, { merge: true }).catch(fallo); return; }
  await op("coches", "readwrite", s => s.put(cambios[id], id)).catch(e => console.warn(e));
}
let fallo = e => console.error(e);
export const alFallar = f => fallo = f;

const esImagen = d => /^data:image\/(webp|png|jpeg);base64,/.test(d || "");
// Cada foto nueva guarda la imagen cuadrada (d), la miniatura (m) y si la miniatura es pegatina sin fondo (p)
export async function guardarFoto(f) {
  const id = "f-" + crypto.randomUUID(), x = { d: f.grande, m: f.mini, p: !!f.pegatina };
  cacheFotos.set(id, x);
  if (compartido) fb.setDoc(fb.doc(fs, "fotos", id), x).catch(fallo);
  else await op("fotos", "readwrite", s => s.put(x, id)).catch(e => console.warn(e));
  return id;
}
async function leer(id) {
  if (cacheFotos.has(id)) return cacheFotos.get(id);
  let x = compartido ? (await fb.getDoc(fb.doc(fs, "fotos", id))).data() : await op("fotos", "readonly", s => s.get(id));
  if (typeof x === "string") x = { d: x, m: x, p: false };
  // Solo se aceptan imágenes incrustadas
  if (!x || !esImagen(x.d)) return null;
  cacheFotos.set(id, x);
  return x;
}
export async function foto(id) { return id.startsWith("f-") ? (await leer(id))?.d || "" : `img/${id}.webp`; }
export async function miniFoto(id) { const x = await leer(id); return { mini: esImagen(x?.m) ? x.m : "", pegatina: !!x?.p }; }
