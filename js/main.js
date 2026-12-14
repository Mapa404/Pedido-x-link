/* Pedido x link · idioma y animaciones. JavaScript sin dependencias. */
{
  const T = window.TEXTOS;
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const menosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

  /* ---------- Idioma ---------- */
  // El español se toma del propio HTML al cargar
  const es = {};
  $$("[data-i18n]").forEach((el) => { es[el.dataset.i18n] = el.textContent.trim(); });
  $$("[data-i18n-html]").forEach((el) => { es[el.dataset.i18nHtml] = el.innerHTML.trim(); });
  $$("[data-i18n-aria]").forEach((el) => { es[el.dataset.i18nAria] = el.getAttribute("aria-label"); });
  $$("[data-i18n-alt]").forEach((el) => { es[el.dataset.i18nAlt] = el.getAttribute("alt"); });
  const dic = { es, en: T.en };

  let idioma = leer("pl-idioma") || ((navigator.language || "es").toLowerCase().startsWith("en") ? "en" : "es");

  function aplicar(lg) {
    idioma = lg;
    const d = dic[lg];
    document.documentElement.lang = lg === "en" ? "en" : "es-AR";
    document.title = T.meta[lg].title;
    const md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", T.meta[lg].desc);
    $$("[data-i18n]").forEach((el) => { const v = d[el.dataset.i18n]; if (v != null) el.textContent = v; });
    // Solo textos propios del diccionario (nunca contenido del usuario)
    $$("[data-i18n-html]").forEach((el) => { const v = d[el.dataset.i18nHtml]; if (v != null) el.innerHTML = v; });
    $$("[data-i18n-aria]").forEach((el) => { const v = d[el.dataset.i18nAria]; if (v != null) el.setAttribute("aria-label", v); });
    $$("[data-i18n-alt]").forEach((el) => { const v = d[el.dataset.i18nAlt]; if (v != null) el.setAttribute("alt", v); });
    $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lg)));
    monedas();
    reiniciarRota();
  }
  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.lang === idioma) return;
    guardar("pl-idioma", b.dataset.lang);
    aplicar(b.dataset.lang);
  }));

  /* ---------- Precios en pesos si la visita es desde Argentina ---------- */
  // Se decide por la zona horaria del dispositivo; si no se puede leer, quedan en dólares
  let enArgentina = false;
  try { enArgentina = /^America\/(Argentina\/|Buenos_Aires$)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ""); } catch (e) { /* queda en dólares */ }
  function monedas() {
    if (!enArgentina) return;
    $$(".monto[data-ars]").forEach((el) => { el.textContent = el.dataset.ars; });
    const aviso = document.getElementById("moneda");
    if (aviso) aviso.hidden = false;
  }

  /* ---------- Palabra que rota en la etiqueta ---------- */
  const rota = document.getElementById("rota");
  let iRota = 0, tRota = null;
  function reiniciarRota() {
    clearInterval(tRota);
    const lista = T.rota[idioma];
    iRota = lista.length - 1;
    rota.textContent = lista[iRota];
    if (menosMovimiento.matches) return; // queda fija en "locales de comida"
    tRota = setInterval(() => {
      rota.classList.add("sale");
      setTimeout(() => {
        iRota = (iRota + 1) % lista.length;
        rota.textContent = lista[iRota];
        rota.classList.remove("sale");
        rota.classList.add("entra");
        setTimeout(() => rota.classList.remove("entra"), 400);
      }, 280);
    }, 2200);
  }
  // Pausa cuando la pestaña no se ve
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearInterval(tRota); else reiniciarRota();
  });

  /* ---------- Aparición al scrollear ---------- */
  const revelables = $$(".revelar");
  if (!("IntersectionObserver" in window) || menosMovimiento.matches) {
    revelables.forEach((el) => el.classList.add("visible"));
  } else {
    const io = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("visible");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revelables.forEach((el) => io.observe(el));
  }

  /* ---------- Inicio ---------- */
  aplicar(idioma);
}

/* Medición: cada clic en un elemento con data-evento se manda a Google Tag Manager
   como el evento "clic_boton", con el nombre del botón y dónde está en la página. */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-evento]');
  if (!el) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: 'clic_boton', boton: el.dataset.evento, ubicacion: el.dataset.ubicacion || '' });
});

/* Un solo teléfono que viaja del hero al bloque del problema y cambia de pantalla */
{
  const origen = document.querySelector(".hero .telefono");
  const destino = document.querySelector(".problema__chat .telefono");
  const caja = document.querySelector(".problema__chat");
  const escritorio = window.matchMedia("(min-width: 861px)");
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (origen && destino && caja) {
    const GIRO_A = 7, GIRO_B = -3;
    let m = null, pedido = false;
    const limpiar = () => {
      [origen, destino].forEach((el) => { el.style.translate = el.style.rotate = el.style.scale = el.style.opacity = ""; });
      caja.classList.remove("viaje", "llego");
    };
    const centro = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY, w: el.offsetWidth }; };
    const medir = () => {
      limpiar();
      if (!escritorio.matches || quieto.matches) { m = null; return; }
      caja.classList.add("viaje");
      const a = centro(origen), b = centro(destino);
      m = { a, b, fin: Math.max(1, b.y - innerHeight * 0.5) };
      pintar();
    };
    const suave = (t) => t * t * (3 - 2 * t);
    const pintar = () => {
      pedido = false;
      if (!m) return;
      const t = Math.min(1, Math.max(0, scrollY / m.fin));
      const e = suave(t);
      const dx = (m.b.x - m.a.x) * e, dy = (m.b.y - m.a.y) * e;
      const giro = GIRO_A + (GIRO_B - GIRO_A) * e;
      const esc = 1 + (m.b.w / m.a.w - 1) * e;
      const cambio = suave(Math.min(1, Math.max(0, (t - 0.1) / 0.22)));
      origen.style.translate = dx.toFixed(1) + "px " + dy.toFixed(1) + "px";
      origen.style.rotate = (giro - GIRO_A).toFixed(2) + "deg";
      origen.style.scale = esc.toFixed(4);
      origen.style.opacity = cambio >= 1 ? "0" : "1";
      destino.style.translate = (dx - (m.b.x - m.a.x)).toFixed(1) + "px " + (dy - (m.b.y - m.a.y)).toFixed(1) + "px";
      destino.style.rotate = (giro - GIRO_B).toFixed(2) + "deg";
      destino.style.scale = (esc * m.a.w / m.b.w).toFixed(4);
      destino.style.opacity = cambio.toFixed(3);
      caja.classList.toggle("llego", t > 0.6);
    };
    const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(pintar); } };
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", () => requestAnimationFrame(medir));
    escritorio.addEventListener("change", medir);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    addEventListener("load", medir);
    medir();
  }
}
