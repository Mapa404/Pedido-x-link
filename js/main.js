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

/* Teléfonos que se inclinan y flotan con el scroll (como si los movieras con la mano) */
{
  const fonos = Array.from(document.querySelectorAll("[data-giro]"));
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (fonos.length && !quieto.matches) {
    const estado = fonos.map(() => ({ p: null }));
    let corriendo = false;
    const objetivo = (el) => {
      const r = el.getBoundingClientRect();
      const alto = window.innerHeight || 1;
      // -1 cuando ya subió, 0 en el centro de la pantalla, 1 cuando todavía está abajo
      return Math.max(-1, Math.min(1, ((r.top + r.height / 2) - alto / 2) / alto));
    };
    const pintar = () => {
      let sigue = false;
      const escala = window.innerWidth < 861 ? 0.5 : 1;
      fonos.forEach((el, i) => {
        const meta = objetivo(el);
        const s = estado[i];
        s.p = s.p === null ? meta : s.p + (meta - s.p) * 0.12;
        if (Math.abs(meta - s.p) > 0.001) sigue = true;
        const giro = parseFloat(el.dataset.giro) * s.p * escala;
        el.style.rotate = giro.toFixed(2) + "deg";
        el.style.translate = "0 " + (s.p * 46 * escala).toFixed(1) + "px";
      });
      corriendo = sigue;
      if (sigue) requestAnimationFrame(pintar);
    };
    const arrancar = () => { if (!corriendo) { corriendo = true; requestAnimationFrame(pintar); } };
    window.addEventListener("scroll", arrancar, { passive: true });
    window.addEventListener("resize", arrancar);
    arrancar();
  }
}
