import * as D from "./datos.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const main = $("#main"), capa = $("#capa"), dlg = $("#dlg");
const pref = { get(k) { try { return localStorage.getItem("tn-" + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem("tn-" + k, v); } catch {} } };
const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;

const COLOR = { rojo: ["#e3202e", "#ffd21f", "Rojo"], naranja: ["#ff7a1a", "#62cbff", "Naranja"], amarillo: ["#ffcf1a", "#ff7fa6", "Amarillo"], verde: ["#22a34a", "#ffb52e", "Verde"], turquesa: ["#16b8b0", "#ff9270", "Turquesa"], azul: ["#2357e0", "#ffd21f", "Azul"], morado: ["#7a3fc4", "#b9ee52", "Morado"], rosa: ["#ff5fa2", "#4be0bd", "Rosa"], blanco: ["#ffffff", "#ff8a3d", "Blanco"], gris: ["#9aa3b5", "#ff7fa6", "Gris"], negro: ["#1c1d26", "#62cbff", "Negro"], dorado: ["#d9a520", "#b7a3ff", "Dorado"], marron: ["#b07a50", "#4be0bd", "Marrón"] };
const TIPO = { carreras: ["🏁", "Carreras"], deportivos: ["🏎️", "Deportivos"], clasicos: ["🚗", "Clásicos"], todoterreno: ["⛰️", "Todoterreno"], emergencias: ["🚨", "Emergencias"], camiones: ["🚚", "Camiones"], bichos: ["🦖", "Bichos"], comida: ["🍔", "Comida"], locos: ["🤪", "Locos"] };
const SEC = { hw: "Hot Wheels", extrashw: "Extras Hot Wheels", extras: "Extras" };
const GENTE = ["Teo", "Nico", "Mamá", "Papá", "Abuela", "Abuelo", "Tita"];
const I = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = { lupa: I('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'), x: I('<path d="M5 5l14 14M19 5 5 19"/>'), atras: I('<path d="M15 4 7 12l8 8"/>'), cor: I('<path d="M12 20S3.5 14.5 3.5 8.800C3.5 4 9.5 3 12 7.5 14.5 3 20.5 4 20.5 8.8 20.5 14.5 12 20 12 20z"/>'), lapiz: I('<path d="M4 20l1-5L16 4l4 4L9 19z"/>'), bandera: I('<path d="M5 21V4h14l-3 4.500L19 13H5"/>'), cam: I('<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.7"/>'), gal: I('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m4 17 5-5 4 4 3-3 4 4M15.5 9h.01"/>'), ok: I('<path d="m4 12.5 5.5 5.500L20 7"/>') };

const F = { q: "", sec: "", tipo: "", color: "", fav: "", orden: pref.get("orden") === "az" ? "az" : "nuevo" };
let cs = [], vista = "garaje", abierta = null, form = null;
const uno = id => cs.find(c => c.id === id);
const contraste = c => (COLOR[c.color] || COLOR.azul)[1]; // para las cartas de Parejas, donde el coche va encima del color
const fondo = c => c.color === "blanco" ? "#d3ddea" : (COLOR[c.color] || COLOR.azul)[0]; // el mismo color que el filtro
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u00a0/g, " ");
const srcMini = c => { const f = c.fotos?.[0]; if (!f) return "icons/hueco.svg"; if (!f.startsWith("f-")) return `img/${f}-m.webp`; return /^data:image\/(webp|png|jpeg);base64,/.test(c.mini || "") ? c.mini : "icons/hueco.svg"; };
const cuadrada = c => c.fotos?.[0]?.startsWith("f-") && !c.pegatina;
const limpia = c => c.fotos?.[0] === c.id + "-1" ? `img/${c.id}-d.webp` : srcMini(c); // sin borde blanco, para las tarjetas
const mini = (c, x = "", src = srcMini(c)) => `<img src="${esc(src)}" alt="${esc(c.nombre)}" loading="lazy" decoding="async" class="${cuadrada(c) ? "foto" : c.fotos?.[0]?.startsWith("f-") ? "peg" : ""}" ${x}>`;

/* ---------- vistas ---------- */
const enGaraje = () => cs.filter(c => c.sec !== "deseo");
function filtrados() {
  const q = norm(F.q).split(/\s+/).filter(Boolean);
  const r = enGaraje().filter(c => (!F.sec || c.sec === F.sec) && (!F.tipo || c.tipo === F.tipo) && (!F.color || c.color === F.color)
    && (!F.fav || (F.fav === "misterio" ? !c.conf : c["fav" + F.fav]))
    && q.every(w => norm([c.nombre, c.color, COLOR[c.color]?.[2], TIPO[c.tipo]?.[1], c.serie, c.frase, c.notas].join(" ")).includes(w)));
  return r.sort(F.orden === "az" ? (a, b) => a.nombre.localeCompare(b.nombre, "es", { numeric: true }) : (a, b) => (b.creado || 0) - (a.creado || 0) || a.n - b.n);
}
const cromo = c => `<a class="cromo" href="#${c.id}" style="--f:${fondo(c)}"><span class="cs">${!c.conf && c.sec !== "deseo" ? '<span class="cora mis" title="Modelo por confirmar">?</span>' : ""}</span><span class="fig">${mini(c, "", limpia(c))}<span class="cs">${c.favTeo ? '<span class="cora teo" title="Favorito de Teo">T</span>' : ""}${c.favNico ? '<span class="cora nico" title="Favorito de Nico">N</span>' : ""}</span></span><span class="nom">${esc(c.nombre)}</span></a>`;
const favs = () => bot("fav", "Teo", "<i>❤️</i>Teo") + bot("fav", "Nico", "<i>💙</i>Nico"), tipos = () => Object.entries(TIPO).map(([k, t]) => bot("tipo", k, `<i>${t[0]}</i>${t[1]}`)).join("");
const bolas = () => Object.entries(COLOR).map(([k, t]) => `<button class="bola" style="--c:${t[0]}" data-k="color" data-x="${k}" aria-label="${t[2]}" aria-pressed="${F.color === k}"></button>`).join("");
function pulsa(b) { const k = b.dataset.k; F[k] = F[k] === b.dataset.x ? "" : b.dataset.x; marca(); }
function marca() { $$("[data-k]").forEach(o => o.setAttribute("aria-pressed", F[o.dataset.k] === o.dataset.x)); lista(); }
const cabd = t => `<div class="cabd"><h2>${t}</h2><button type="button" class="ic" id="xD" aria-label="Cerrar">${IC.x}</button></div>`;
// Tocar fuera cierra igual que la X, menos en el código, para no salir sin querer
dlg.addEventListener("click", e => { if (e.target === dlg && !$("#cod")) $("#xD")?.click(); });
function verFiltros() {
  dlg.innerHTML = `${cabd("Filtros")}<h3>Favoritos</h3><div class="filtros">${favs()}</div><h3>Tipo</h3><div class="filtros">${tipos()}</div><h3>Color</h3><div class="filtros">${bolas()}</div><h3>Por descubrir</h3><div class="filtros">${bot("fav", "misterio", "<i>🔎</i>Misteriosos")}</div><button class="btn w" id="vF" style="margin-top:22px"></button><button class="btn fan w" id="nF">Quitar filtros</button>`;
  const cuenta = () => { const n = filtrados().length; $("#vF").textContent = n ? `Ver ${n === 1 ? "1 coche" : n + " coches"}` : "No hay ninguno así"; };
  $$("[data-k]", dlg).forEach(b => b.onclick = () => { pulsa(b); cuenta(); });
  $("#nF").onclick = () => { F.tipo = F.color = F.fav = ""; marca(); cuenta(); };
  $("#vF").onclick = $("#xD").onclick = () => dlg.close(); cuenta(); dlg.showModal(); dlg.scrollTop = 0;
}
const chip = (k, v, t) => `<button class="chip" data-k="${k}" data-x="${v}" aria-pressed="${F[k] === v}">${t}</button>`;
const bot = (k, v, t) => `<button data-k="${k}" data-x="${v}" aria-pressed="${F[k] === v}">${t}</button>`;

function garaje() {
  const g = enGaraje(), cu = s => g.filter(c => c.sec === s).length;
  main.innerHTML = `<div class="barra"><div class="wrap"><label class="busca">${IC.lupa}<input id="q" type="search" placeholder="Buscar un coche" aria-label="Buscar un coche" value="${esc(F.q)}" enterkeyhint="search" autocomplete="off"></label>
  <div class="fila" id="f1" role="group" aria-label="Sección">${chip("sec", "", `Todos <b>${g.length}</b>`)}${Object.entries(SEC).map(([k, t]) => chip("sec", k, `${t} <b>${cu(k)}</b>`)).join("")}</div></div></div>
  <div class="wrap"><div class="caja"><div class="filtros" role="group" aria-label="Filtros rápidos">${favs()}<span class="ra"></span>${tipos()}</div><button id="bF"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h9M18 6h3M3 12h3M12 12h9M3 18h9M18 18h3"/><circle cx="15" cy="6" r="2.600"/><circle cx="9" cy="12" r="2.600"/><circle cx="15" cy="18" r="2.600"/></svg>Filtros<b hidden></b></button></div>
  <div class="colores"><span>Color:</span><div class="fila">${bolas()}</div></div>
  <div class="cuenta"><h2 id="cu"></h2><select id="ord" aria-label="Ordenar"><option value="nuevo">Últimos</option><option value="az">De la A a la Z</option></select></div>
  <div id="lista"></div></div>`;
  $("#ord").value = F.orden;
  $("#ord").onchange = e => { F.orden = e.target.value; pref.set("orden", F.orden); lista(); };
  $("#q").oninput = e => { F.q = e.target.value; lista(); };
  $$("[data-k]", main).forEach(b => b.onclick = () => pulsa(b));
  $("#bF").onclick = verFiltros;
  lista();
}
function lista() {
  const r = filtrados(); if (!$("#lista")) return;
  const nf = [F.tipo, F.color, F.fav].filter(Boolean).length, bn = $("#bF b"); bn.textContent = nf; bn.hidden = !nf;
  $("#cu").textContent = r.length === 1 ? "1 coche" : `${r.length} coches`;
  if (r.length) return $("#lista").innerHTML = `<div class="reja">${r.map(cromo).join("")}</div>`;
  $("#lista").innerHTML = F.q.trim() ? `<div class="vacio"><h2>¡Este no lo tenemos!</h2><p>No hay ningún «${esc(F.q)}» en el garaje.</p><button class="btn" id="aD">Apuntarlo en Deseos</button></div>` : `<div class="vacio"><h2>Aquí no hay coches</h2><p>Prueba a quitar algún filtro.</p><button class="btn sol" id="qF">Ver todos</button></div>`;
  $("#aD") && ($("#aD").onclick = () => abrirForm(null, { nombre: F.q.trim(), sec: "deseo" }));
  $("#qF") && ($("#qF").onclick = () => { F.sec = F.tipo = F.color = F.fav = ""; garaje(); });
}
function deseos() {
  const r = cs.filter(c => c.sec === "deseo").sort((a, b) => (b.creado || 0) - (a.creado || 0));
  main.innerHTML = `<div class="wrap" style="padding-top:16px"><div class="cuenta"><h2>Lista de deseos</h2><button class="btn sol" id="nD">Añadir</button></div>${r.length ? `<div class="reja">${r.map(cromo).join("")}</div>` : `<div class="vacio"><h2>¿Qué coche os falta?</h2><p>Apuntad aquí los que queréis para los Reyes o el cumple. Toda la familia lo verá.</p></div>`}</div>`;
  $("#nD").onclick = () => abrirForm(null, { sec: "deseo" });
}
function jugar() {
  const p = ["c052", "c057"].map(uno).filter(Boolean), m = ["c002", "c055"].map(uno).filter(Boolean);
  main.innerHTML = `<div class="wrap"><div class="juegos">
  <button class="juego" id="jC" style="background:var(--sol)"><span class="dib">${p.map(c => mini(c)).join("")}</span><h2>Carrera</h2><p>Dos jugadores. ¡El que toque más rápido gana!</p></button>
  <button class="juego" id="jM" style="background:#4be0bd"><span class="dib">${m.map(c => mini(c)).join("")}</span><h2>Parejas</h2><p>Busca los dos coches iguales.</p></button></div></div>`;
  $("#jC").onclick = () => elegir(); $("#jM").onclick = parejas;
}
const conFoto = () => enGaraje().filter(c => c.fotos?.length);
const azar = a => a[Math.random() * a.length | 0];
const mezcla = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- ficha ---------- */
async function ficha(id) {
  const c = uno(id); if (!c) return cerrarCapa();
  const misma = abierta === id && capa.classList.contains("on"), y = capa.scrollTop, k0 = misma ? Math.round(($(".carr")?.scrollLeft || 0) / (capa.clientWidth || 1)) : 0;
  abierta = id;
  const deseo = c.sec === "deseo", fs = c.fotos || [];
  const fila = (t, v) => v ? `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>` : "";
  capa.style.setProperty("--f", fondo(c)); tema(fondo(c));
  capa.innerHTML = `<div class="top"><button class="ic" id="ce" aria-label="Volver">${IC.atras}</button>${deseo ? '<span class="placa">Deseo</span>' : ""}<button class="ic" id="ed" aria-label="Editar">${IC.lapiz}</button></div>
  <div class="ficha"><div class="carr" tabindex="0" aria-label="Fotos">${(fs.length ? fs : [""]).map((f, i) => `<div><img data-f="${esc(f)}" alt="${esc(c.nombre)}, foto ${i + 1}" ${f ? "" : 'src="icons/hueco.svg"'}></div>`).join("")}</div>
  ${fs.length > 1 ? `<div class="minis">${fs.map((f, i) => `<button data-i="${i}" aria-label="Foto ${i + 1}" aria-pressed="${i === k0}"><img data-f="${esc(f)}" alt=""></button>`).join("")}</div>` : ""}
  <h2 class="tit">${esc(c.nombre)}</h2>
  ${c.frase ? `<p class="frase">${esc(c.frase)}</p>` : '<p class="frase"></p>'}
  <div class="quiere">${["Teo", "Nico"].map(p => `<button class="${p === "Nico" ? "n" : ""}" data-p="${p}" aria-pressed="${!!c["fav" + p]}">${IC.cor}${p}</button>`).join("")}</div>
  ${deseo ? `<button class="btn tin w" id="ya" style="margin-bottom:14px">${IC.ok}¡Ya lo tenemos!</button>` : ""}
  ${!c.conf && !deseo ? `<div class="mision"><h3>Misión de detectives</h3><p>${c.pista ? esc(c.pista) + ". " : ""}Dale la vuelta al coche: el nombre suele estar escrito debajo, en letra muy pequeña.</p><button class="btn sol w" id="yaS">Ya sé cómo se llama</button></div>` : ""}
  <dl class="datos">${fila("Sección", deseo ? "Lista de deseos" : SEC[c.sec])}${fila("Tipo", TIPO[c.tipo] && TIPO[c.tipo].join(" "))}${fila("Color", COLOR[c.color]?.[2])}${fila("Colección", c.serie)}${fila("Es de", c.dueno)}${fila("Lo regaló", c.regalo)}${fila("Pista", c.conf ? c.pista : "")}${fila("Notas", c.notas)}${fila("Lo añadió", c.por)}</dl>
  <div class="acc">${deseo ? "" : `<button class="btn tin" id="co">${IC.bandera}¡A correr!</button>`}<button class="btn bl" id="ed2">${IC.lapiz}Editar</button></div></div>`;
  capa.classList.add("on"); document.body.style.overflow = "hidden";
  capa.scrollTop = misma ? y : 0;
  $$("img[data-f]", capa).forEach(async i => { if (i.dataset.f) try { const u = await D.foto(i.dataset.f); if (u) i.src = u; else i.src = "icons/hueco.svg"; } catch { i.src = "icons/hueco.svg"; } });
  const ca = $(".carr");
  if (k0) ca.scrollLeft = k0 * ca.clientWidth;
  ca.onscroll = () => { const k = Math.round(ca.scrollLeft / ca.clientWidth); $$(".minis button").forEach((b, i) => b.setAttribute("aria-pressed", i === k)); };
  $$(".minis button").forEach(b => b.onclick = () => ca.scrollTo({ left: b.dataset.i * ca.clientWidth, behavior: quieto ? "auto" : "smooth" }));
  $("#ce").onclick = volver; $("#ed").onclick = $("#ed2").onclick = () => abrirForm(c);
  $$(".quiere button").forEach(b => b.onclick = () => { const k = "fav" + b.dataset.p; if (!c[k]) confeti(30); D.guardar(c.id, { [k]: !c[k] }); });
  $("#yaS") && ($("#yaS").onclick = () => abrirForm(c, { conf: true }));
  $("#ya") && ($("#ya").onclick = () => { D.guardar(c.id, { sec: "hw", n: D.siguienteNumero(), creado: Date.now() }); confeti(140); aviso("¡Al garaje! 🎉"); });
  $("#co") && ($("#co").onclick = () => { volver(); setTimeout(() => { location.hash = "jugar"; setTimeout(() => elegir(c), 60); }, 60); });
}
function cerrarCapa() { tema("#0b57d0"); abierta = null; form = null; capa.classList.remove("on"); capa.innerHTML = ""; document.body.style.overflow = ""; }
const tema = c => $("meta[name=theme-color]").content = c;
let previa = "garaje";
function volver() { location.hash = previa; }

/* ---------- formulario ---------- */
function abrirForm(c, pre = {}) {
  const nuevo = !c, v = { nombre: "", sec: "hw", color: "", tipo: "", serie: "", frase: "", dueno: "", regalo: "", notas: "", conf: nuevo, fotos: [], ...(c || {}), ...pre };
  form = { v, id: c?.id, fotos: (v.fotos || []).map(f => ({ id: f })), ocupadas: 0 };
  const y = form;
  capa.style.setProperty("--f", "#fff"); tema("#ffffff");
  const ch = (k, x, t) => `<button type="button" class="chip" data-c="${k}" data-x="${x}" aria-pressed="${(v[k] || "") === x}">${t}</button>`;
  capa.innerHTML = `<form class="form" novalidate><div class="top"><button type="button" class="ic" id="ce" aria-label="Cancelar" style="background:#e8ecfb">${IC.x}</button><h2>${nuevo ? (v.sec === "deseo" ? "Nuevo deseo" : "Coche nuevo") : "Editar"}</h2><span style="width:48px"></span></div><div class="ficha">
  <span class="l" style="margin-top:8px">Fotos</span><div class="fotos" id="fs"></div>
  <label class="sw" style="margin-top:12px"><input type="checkbox" id="qf" checked>Hacer pegatina para la portada</label><p class="nota">En la ficha la foto sale entera, con su fondo. La pegatina queda mejor con el coche solo, sobre una mesa lisa y con luz.</p>
  <label class="l" for="i-nombre">Nombre</label><input type="text" id="i-nombre" value="${esc(v.nombre)}" placeholder="Mira debajo del coche" autocomplete="off">
  <label class="sw"><input type="checkbox" id="i-conf" ${v.conf ? "checked" : ""}>Sabemos seguro qué modelo es</label><p class="nota" style="margin:0">Si lo dejas sin marcar, el coche lleva un «?» y sale una misión de detectives en su ficha para averiguarlo.</p>
  <span class="l">¿Dónde va?</span><div class="ops">${Object.entries(SEC).map(([k, t]) => ch("sec", k, t)).join("")}${ch("sec", "deseo", "Deseos")}</div>
  <span class="l">Color</span><div class="ops">${Object.entries(COLOR).map(([k, t]) => `<button type="button" class="bola" style="--c:${t[0]}" data-c="color" data-x="${k}" aria-label="${t[2]}" aria-pressed="${v.color === k}"></button>`).join("")}</div>
  <span class="l">Tipo</span><div class="ops">${Object.entries(TIPO).map(([k, t]) => ch("tipo", k, `<i>${t[0]}</i>${t[1]}`)).join("")}</div>
  <span class="l">¿De quién es?</span><div class="ops">${["Teo", "Nico", "Los dos"].map(t => ch("dueno", t, t)).join("")}</div>
  <label class="l" for="i-frase">Algo divertido sobre él</label><input type="text" id="i-frase" value="${esc(v.frase)}" autocomplete="off">
  <label class="l" for="i-serie">Colección y año</label><input type="text" id="i-serie" value="${esc(v.serie)}" autocomplete="off">
  <label class="l" for="i-regalo">¿Quién lo regaló?</label><input type="text" id="i-regalo" value="${esc(v.regalo)}" autocomplete="off">
  <label class="l" for="i-notas">Notas</label><textarea id="i-notas">${esc(v.notas)}</textarea>
  <div class="pie"><p class="err" id="er" hidden></p><button class="btn w" id="gu">${IC.ok}Guardar</button></div>
  ${nuevo ? "" : '<button type="button" class="btn fan w" id="bo" style="color:#b3123c">Quitar del catálogo</button>'}</div></form>`;
  capa.classList.add("on"); capa.scrollTop = 0; document.body.style.overflow = "hidden";
  const salir = () => { form = null; if (c && uno(c.id)) { abierta = null; ficha(c.id); } else { cerrarCapa(); } };
  $("#ce").onclick = () => { if (y.sucio) preguntar("¿Salir sin guardar?", "Se perderán los cambios.", "Salir sin guardar", salir); else salir(); };
  capa.oninput = () => y.sucio = true;
  $$("[data-c]", capa).forEach(b => b.onclick = () => { const k = b.dataset.c; v[k] = v[k] === b.dataset.x && k !== "sec" ? "" : b.dataset.x; y.sucio = true; $$(`[data-c=${k}]`, capa).forEach(o => o.setAttribute("aria-pressed", v[k] === o.dataset.x)); });
  pintarFotos(y);
  $("#bo") && ($("#bo").onclick = () => preguntar("¿Quitar este coche?", `«${c.nombre}» desaparecerá del catálogo de toda la familia.`, "Quitar", () => { D.guardar(c.id, { borrado: true }); form = null; cerrarCapa(); volver(); aviso("Coche quitado", "Deshacer", () => D.guardar(c.id, { borrado: false })); }));
  $("form", capa).onsubmit = async e => {
    e.preventDefault(); if (y.guardando) return;
    const er = t => { $("#er").textContent = t; $("#er").hidden = false; };
    for (const k of ["nombre", "serie", "frase", "regalo", "notas"]) v[k] = $("#i-" + k).value.trim();
    v.conf = $("#i-conf").checked;
    if (!v.nombre) { er("Ponle un nombre, aunque sea inventado."); $("#i-nombre").focus(); return; }
    if (y.ocupadas) return er("Espera un momento, la foto se está preparando.");
    y.guardando = true; $("#gu").disabled = true;
    try {
      for (const f of y.fotos) if (!f.id) f.id = await D.guardarFoto(f);
      const x = {}; for (const k of ["nombre", "sec", "color", "tipo", "serie", "frase", "dueno", "regalo", "notas", "conf"]) x[k] = v[k] ?? "";
      x.color ||= "azul"; x.tipo ||= "carreras";
      if (v.conf && c && !c.conf) x.pista = "";
      x.fotos = y.fotos.map(f => f.id);
      const p = x.fotos[0];
      if (p?.startsWith("f-")) { const m = await D.miniFoto(p); x.mini = m.mini; x.pegatina = m.pegatina; }
      if (c) x.top = x.fotos.join() === (c.fotos || []).join() ? c.top || 0 : 0;
      let id = c?.id;
      const total = enGaraje().length + 1;
      if (nuevo) { id = "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); x.creado = Date.now(); x.por = pref.get("quien") || ""; x.top = 0; }
      if (x.sec !== "deseo" && !c?.n) x.n = D.siguienteNumero();
      form = null; await D.guardar(id, x);
      if (nuevo) { confeti(140); aviso(x.sec === "deseo" ? "Apuntado en Deseos" : `¡Nuevo coche! Ya tenéis ${total}`); abierta = null; if (location.hash === "#" + id) ficha(id); else location.hash = id; }
      else { aviso("Guardado"); abierta = null; ficha(id); }
    } catch (e) { console.error(e); y.guardando = false; form = y; $("#gu").disabled = false; er("No se ha podido guardar. Inténtalo otra vez."); }
  };
}
function pintarFotos(y) {
  const z = $("#fs"); if (!z || form !== y) return;
  z.innerHTML = y.fotos.map((f, i) => `<div class="una ${i ? "" : "p"}"><img alt="Foto ${i + 1}" data-i="${i}"><button type="button" class="x" data-q="${i}" aria-label="Quitar foto ${i + 1}">${IC.x}</button>${i ? `<button type="button" class="pri" data-pr="${i}">Portada</button>` : ""}</div>`).join("") + '<div><div class="gira" role="status" aria-label="Preparando la foto"></div></div>'.repeat(y.ocupadas)
    + (y.fotos.length + y.ocupadas < 6 ? `<label>${IC.cam}Hacer foto<input type="file" accept="image/*" capture="environment" aria-label="Hacer foto"></label><label>${IC.gal}Galería<input type="file" accept="image/*" multiple aria-label="Elegir de la galería"></label>` : "");
  $$("img[data-i]", z).forEach(async i => { const f = y.fotos[i.dataset.i]; i.src = f.grande || await D.foto(f.id).catch(() => "") || "icons/hueco.svg"; });
  $$("[data-q]", z).forEach(b => b.onclick = () => { y.fotos.splice(b.dataset.q, 1); y.sucio = true; pintarFotos(y); });
  $$("[data-pr]", z).forEach(b => b.onclick = () => { y.fotos.unshift(...y.fotos.splice(b.dataset.pr, 1)); y.sucio = true; pintarFotos(y); });
  $$("input[type=file]", z).forEach(i => i.onchange = async () => {
    const fl = [...i.files].slice(0, 6 - y.fotos.length - y.ocupadas), quitar = $("#qf").checked; if (!fl.length) return;
    y.sucio = true; y.ocupadas += fl.length; pintarFotos(y);
    const { procesar } = await import("./pegatina.js");
    for (const f of fl) {
      try { const r = await procesar(f, quitar); y.fotos.push({ grande: r.grande, mini: r.mini, pegatina: r.pegatina }); if (quitar && !r.pegatina) aviso("No he podido quitar el fondo: la portada llevará la foto normal"); }
      catch (e) { console.error(e); aviso("Esa foto no se puede abrir"); }
      y.ocupadas--; pintarFotos(y);
    }
  });
}

/* ---------- juegos ---------- */
async function arriba(c) { const f = c.fotos[c.top || 0] || c.fotos[0], im = new Image(); im.src = f.startsWith("f-") ? srcMini(c) : `img/${f}-m.webp`; await im.decode().catch(() => {}); return { src: im.src, arr: !f.startsWith("f-") && im.naturalHeight > im.naturalWidth }; }
function elegir(c1) {
  const L = conFoto(); if (L.length < 2) return aviso("Hacen falta al menos dos coches");
  let par = [c1 || azar(L), null]; do par[1] = azar(L); while (par[1] === par[0]);
  let j = 0;
  const pinta = () => {
    main.innerHTML = `<div class="wrap" style="padding-top:16px"><h2 style="font-size:32px">¿Quién corre?</h2><div class="elige">${par.map((c, i) => `<button data-j="${i}" aria-pressed="${j === i}"><b>${i ? "Nico" : "Teo"}</b>${mini(c)}<span>${esc(c.nombre)}</span></button>`).join("")}</div>
    <div style="display:grid;gap:10px"><button class="btn w" id="ya">${IC.bandera}¡Empezar!</button><button class="btn bl w" id="az">Elegir al azar</button></div>
    <h2 style="font-size:24px;margin:24px 0 12px">Coche de ${j ? "Nico" : "Teo"}</h2><div class="reja" id="rj">${L.map(c => cromo(c).replace(/^<a (.*?)href="#(.*?)"/, '<a role="button" tabindex="0" $1data-id="$2"')).join("")}</div></div>`;
    $$("[data-j]", main).forEach(b => b.onclick = () => { j = +b.dataset.j; pinta(); });
    $("#az").onclick = () => { const m = mezcla(L); par = [m[0], m[1]]; pinta(); };
    $("#ya").onclick = () => carrera(par);
    $$("#rj [data-id]").forEach(a => { a.onclick = () => { par[j] = uno(a.dataset.id); j = 1 - j; pinta(); scrollTo(0, main.offsetTop); }; a.onkeydown = e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), a.click()); });
  };
  vista = "carrera"; pinta(); scrollTo(0, main.offsetTop);
}
async function carrera(par) {
  const im = await Promise.all(par.map(arriba)), z = document.createElement("div"); z.id = "carrera";
  z.innerHTML = par.map((c, i) => `<div class="carril"><img src="${esc(im[i].src)}" alt="" class="${im[i].arr ? "" : "l"}"><button class="pul" aria-label="Acelerar ${i ? "Nico" : "Teo"}">${i ? "NICO" : "TEO"}</button></div>`).join("") + `<button class="sal ic" aria-label="Salir">${IC.x}</button><div class="cta"></div>`;
  document.body.append(z); document.body.style.overflow = "hidden";
  const im2 = $$(".carril img", z), pu = $$(".pul", z), cta = $(".cta", z), pos = [0, 0], vel = [0, 0]; let ini = false, fin = false, viva = true, t0;
  const fuera = () => { viva = false; z.remove(); document.body.style.overflow = ""; removeEventListener("hashchange", fuera); };
  addEventListener("hashchange", fuera); $(".sal", z).onclick = fuera;
  pu.forEach((b, i) => {
    const da = () => { b.classList.add("ab"); if (ini && !fin) { vel[i] = Math.min(vel[i] + .1, .62); navigator.vibrate?.(8); } }, su = () => b.classList.remove("ab");
    b.onpointerdown = e => { e.preventDefault(); da(); }; b.onpointerup = b.onpointercancel = b.onpointerleave = su;
    b.onclick = e => { if (e.detail === 0) { da(); setTimeout(su, 80); } };
  });
  z.oncontextmenu = e => e.preventDefault();
  for (const t of ["3", "2", "1", "¡YA!"]) { if (!viva) return; cta.textContent = t; if (t === "¡YA!") cta.style.fontSize = "110px"; else await new Promise(r => setTimeout(r, 750)); }
  ini = true; setTimeout(() => !fin && (cta.textContent = ""), 600);
  const paso = t => {
    if (!viva) return; const dt = Math.min(.05, (t - (t0 || t)) / 1000); t0 = t;
    im2.forEach((m, i) => { vel[i] *= Math.exp(-2.1 * dt); pos[i] = Math.min(1, pos[i] + vel[i] * dt); const r = z.clientHeight - 150 - m.offsetHeight - 70; m.style.transform = `translate(-50%,${-pos[i] * r}px)${m.classList.contains("l") ? "" : " rotate(180deg)"}`; });
    if (pos[0] >= 1 || pos[1] >= 1) {
      fin = true; const g = pos[0] === pos[1] ? (vel[0] > vel[1] ? 0 : 1) : pos[0] > pos[1] ? 0 : 1; confeti(200); navigator.vibrate?.([60, 40, 60]);
      cta.style.fontSize = ""; cta.className = "cta fin"; cta.innerHTML = `${mini(par[g])}<div>¡Gana ${g ? "Nico" : "Teo"}!</div><button class="btn sol" id="otra">Otra vez</button><button class="btn bl" id="camb">Cambiar coches</button>`;
      $("#otra").onclick = () => { fuera(); carrera(par); }; $("#camb").onclick = fuera; return;
    }
    requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}
function parejas() {
  vista = "parejas"; let n = +(pref.get("memo") || 6), tiempo;
  const nueva = () => {
    clearTimeout(tiempo);
    const ps = mezcla(conFoto()).slice(0, n), ct = mezcla([...ps, ...ps]); let ab = [], ok = 0, tir = 0;
    main.innerHTML = `<div class="wrap" style="padding-top:16px"><div class="cuenta"><h2>Parejas</h2><b id="ti">0 intentos</b></div><div class="ops">${[[3, "Fácil"], [6, "Normal"], [10, "Difícil"]].map(([k, t]) => `<button class="chip" data-n="${k}" aria-pressed="${k === n}">${t}</button>`).join("")}</div><div class="memo" style="--k:${n === 3 ? 2 : n === 6 ? 3 : 4}">${ct.map((c, i) => `<button data-i="${i}" aria-label="Carta ${i + 1}">?</button>`).join("")}</div><div id="ga"></div></div>`;
    $$("[data-n]", main).forEach(b => b.onclick = () => { n = +b.dataset.n; pref.set("memo", n); nueva(); });
    const bs = $$(".memo button", main), tapa = i => { bs[i].className = ""; bs[i].textContent = "?"; bs[i].setAttribute("aria-label", `Carta ${i + 1}`); };
    bs.forEach((b, i) => b.onclick = () => {
      if (b.classList.contains("v") || ab.length === 2) return;
      b.className = "v"; b.style.setProperty("--f", contraste(ct[i])); b.innerHTML = mini(ct[i]).replace('loading="lazy"', ""); b.setAttribute("aria-label", ct[i].nombre); ab.push(i);
      if (ab.length < 2) return; $("#ti").textContent = ++tir === 1 ? "1 intento" : `${tir} intentos`;
      if (ct[ab[0]] === ct[ab[1]]) { ab.forEach(k => bs[k].classList.add("ok")); ab = []; if (++ok === n) { confeti(180); $("#ga").innerHTML = '<div class="vacio"><h2>¡Todas encontradas!</h2><button class="btn sol" id="ot">Otra vez</button></div>'; $("#ot").onclick = nueva; } }
      else tiempo = setTimeout(() => { ab.forEach(tapa); ab = []; }, 1000);
    });
  };
  nueva(); scrollTo(0, main.offsetTop);
}

/* ---------- avisos, ajustes ---------- */
let tAv; function aviso(t, b, f) { const z = $("#toast"); z.textContent = t; if (b) { const k = document.createElement("button"); k.textContent = b; k.onclick = () => { f(); z.classList.remove("on"); }; z.append(k); } z.classList.add("on"); clearTimeout(tAv); tAv = setTimeout(() => z.classList.remove("on"), b ? 7000 : 3000); }
function preguntar(t, p, b, f) { dlg.innerHTML = `${cabd("")}<p></p><button class="btn w" id="si"></button><button class="btn fan w" id="no">Cancelar</button>`; $("h2", dlg).textContent = t; $("p", dlg).textContent = p; $("#si").textContent = b; $("#si").onclick = () => { dlg.close(); f(); }; $("#no").onclick = $("#xD").onclick = () => dlg.close(); dlg.showModal(); }
let instalar; addEventListener("beforeinstallprompt", e => { e.preventDefault(); instalar = e; });
const pintaYo = () => $("#btnYo").textContent = (pref.get("quien") || "?")[0];
function ajustes(primera) {
  const q = pref.get("quien"), ios = /iPhone|iPad/.test(navigator.userAgent), puesta = matchMedia("(display-mode:standalone)").matches || navigator.standalone;
  dlg.innerHTML = `${cabd("¿Quién eres?")}<p>Así sabremos quién añade cada coche.</p><div class="ops form" style="min-height:0">${GENTE.map(g => `<button class="chip" data-g="${g}" aria-pressed="${g === q}">${g}</button>`).join("")}</div>
  ${puesta ? "" : `<h2 style="margin-top:26px">Instalar en el móvil</h2>${ios ? "<p>En Safari, toca Compartir y después «Añadir a pantalla de inicio».</p>" : instalar ? '<button class="btn tin w" id="ins">Instalar la app</button>' : "<p>En Android, abre el menú de Chrome y toca «Instalar aplicación». En iPhone, en Safari: Compartir y «Añadir a pantalla de inicio».</p>"}`}
  ${D.compartido ? "" : '<p class="nota" style="margin-top:22px">Modo de prueba: los cambios se guardan solo en este móvil.</p>'}<button class="btn w" id="li">Listo</button>`;
  $$("[data-g]", dlg).forEach(b => b.onclick = () => { pref.set("quien", b.dataset.g); pintaYo(); $$("[data-g]", dlg).forEach(o => o.setAttribute("aria-pressed", o === b)); });
  $("#ins") && ($("#ins").onclick = () => { instalar.prompt(); instalar = null; });
  $("#li").onclick = $("#xD").onclick = () => dlg.close(); if (!dlg.open) dlg.showModal();
}
function pedirCodigo() {
  dlg.innerHTML = `<form id="fc">${cabd("Código de la familia")}<p>Escríbelo una vez y este móvil se acordará.</p><input type="password" id="cod" aria-label="Código de la familia" autocomplete="current-password" required autofocus><p class="err" id="ec" hidden></p><button class="btn w">Entrar</button><button type="button" class="btn fan w" id="mir">Solo mirar los coches de siempre</button></form>`;
  $("#mir").onclick = $("#xD").onclick = () => { $("#cod").value = ""; dlg.close(); };
  $("#fc").onsubmit = async e => {
    e.preventDefault();
    try { await D.entrar($("#cod").value); $("#cod").value = ""; dlg.close(); confeti(80); if (!pref.get("quien")) ajustes(); }
    catch (x) { $("#ec").hidden = false; $("#ec").textContent = x.code === "auth/network-request-failed" ? "No hay internet. Prueba en un rato." : x.code === "auth/too-many-requests" ? "Demasiados intentos. Espera unos minutos." : "Ese no es el código. Prueba otra vez."; }
  };
  if (!dlg.open) dlg.showModal();
}
function confeti(n) {
  if (quieto) return; const c = $("#conf"), g = c.getContext("2d"), k = Math.min(devicePixelRatio, 2); c.width = innerWidth * k; c.height = innerHeight * k;
  const co = ["#ffd21f", "#ff6a13", "#e0245e", "#4be0bd", "#fff", "#62cbff"], P = Array.from({ length: n }, () => ({ x: innerWidth / 2, y: innerHeight * .45, a: Math.random() * 6.3, v: 4 + Math.random() * 11, r: 5 + Math.random() * 7, c: azar(co), g: 0 })); let t = 0;
  (function f() { g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); if (t++ > 100) return; for (const p of P) { p.x += Math.cos(p.a) * p.v; p.y += Math.sin(p.a) * p.v + (p.g += .22); p.v *= .97; g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(t * .1 + p.a); g.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * .66); g.restore(); } requestAnimationFrame(f); })();
}

/* ---------- navegación ---------- */
const VISTAS = { garaje, deseos, jugar };
let yGar = 0;
function ruta() {
  const h = location.hash.slice(1) || "garaje";
  if (dlg.open && !$("#fc")) dlg.close();
  if (VISTAS[h]) {
    const venia = abierta; previa = h; form = null; if (capa.classList.contains("on")) cerrarCapa();
    if (!venia || vista !== h) { if (vista !== h || !main.innerHTML) { vista = h; document.body.dataset.v = h; VISTAS[h](); scrollTo(0, h === "garaje" ? yGar : 0); } }
    $$("#nav a").forEach(a => a.dataset.v === h ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  } else if (uno(h)) { if (!main.innerHTML) { vista = previa; document.body.dataset.v = previa; VISTAS[previa](); } form = null; ficha(h); }
  else if (cs.length) location.hash = "garaje";
}
addEventListener("scroll", () => { if (vista === "garaje" && !capa.classList.contains("on")) yGar = scrollY; }, { passive: true });
addEventListener("hashchange", ruta);
addEventListener("keydown", e => { if (e.key === "Escape" && capa.classList.contains("on") && !dlg.open) $("#ce")?.click(); });
$$("#nav a").forEach(a => a.addEventListener("click", () => { if (a.dataset.v !== vista && location.hash === a.hash) { vista = ""; ruta(); } }));
$("#btnMas").onclick = () => abrirForm(null, vista === "deseos" ? { sec: "deseo" } : {});
$("#btnSor").onclick = () => { const c = azar(conFoto()); if (!c) return; confeti(60); location.hash = c.id; };
$("#btnYo").onclick = () => ajustes();

let hecho = false;
D.alFallar(e => { console.error(e); aviso("No se ha podido subir el cambio. Revisa el código de la familia."); });
D.iniciar(() => {
  cs = D.coches();
  if (!hecho) { hecho = true; const l = ["c052", "c055", "c001", "c035", "c057", "c023", "c063", "c082", "c047", "c058"].map(c => `<img src="img/${c}-d.webp" alt="">`).join(""); $("#desfile").innerHTML = l + l; ruta(); pintaYo(); return; }
  if (vista === "garaje") { const g = enGaraje(); $$("#f1 .chip b").forEach((b, i) => b.textContent = i ? g.filter(c => c.sec === Object.keys(SEC)[i - 1]).length : g.length); lista(); } else if (vista === "deseos") deseos();
  if (abierta && !form) uno(abierta) ? ficha(abierta) : volver();
}, pedirCodigo).catch(e => { console.error(e); main.innerHTML = '<div class="wrap"><div class="vacio"><h2>¡Pinchazo!</h2><p>No se ha podido cargar el catálogo. Comprueba internet y vuelve a abrir la app.</p></div></div>'; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
