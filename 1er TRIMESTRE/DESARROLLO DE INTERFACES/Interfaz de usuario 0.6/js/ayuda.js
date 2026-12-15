/**
 * @file Ayuda integrada: panel contextual (botón «?» y tecla F1), buscador de la ayuda y recorridos guiados.
 *
 * El contenido procede de la documentación en Markdown (`docs/`): `scripts/generar-ayuda.mjs`
 * extrae el resumen de cada pantalla y los apartados del manual a `data/ayuda.json`.
 * Las ayudas de campo están en `data/ayuda-campos.json` y los recorridos en `data/recorridos.json`.
 */
(() => {
  "use strict";
  const iu = window.Alfredo.iu;
  const { DOM, Utilidades } = iu;
  const esc = Utilidades.escapar;

  /** Prefijo de las rutas del sitio de documentación servido junto a la aplicación. */
  const BASE_AYUDA = "ayuda/";

  /**
   * Normaliza un texto para buscar sin distinguir tildes ni mayúsculas.
   * @param {string} texto
   * @returns {string}
   */
  const normalizar = (texto) =>
    String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("es");

  /**
   * Búsqueda en los apartados del manual. Sin DOM: se prueba con Node.
   * @memberof Alfredo.iu
   */
  class BuscadorAyuda {
    /**
     * Devuelve los apartados que contienen todas las palabras de la consulta.
     * Los que coinciden en el título aparecen primero.
     * @param {Array<{pagina: string, titulo: string, texto: string, enlace: string}>} temas Apartados de `data/ayuda.json`.
     * @param {string} consulta Texto escrito por el usuario.
     * @param {number} [limite=8] Número máximo de resultados.
     * @returns {Array<{pagina: string, titulo: string, texto: string, enlace: string, puntos: number}>}
     */
    static buscar(temas, consulta, limite = 8) {
      const palabras = normalizar(consulta).split(/\s+/).filter((p) => p.length > 1);
      if (!palabras.length) return [];
      return temas
        .map((tema) => {
          const titulo = normalizar(`${tema.pagina} ${tema.titulo}`);
          const texto = normalizar(tema.texto);
          if (!palabras.every((p) => titulo.includes(p) || texto.includes(p))) return null;
          const puntos = palabras.reduce((s, p) => s + (titulo.includes(p) ? 3 : 0) + (texto.includes(p) ? 1 : 0), 0);
          return { ...tema, puntos };
        })
        .filter(Boolean)
        .sort((a, b) => b.puntos - a.puntos || a.pagina.localeCompare(b.pagina, "es"))
        .slice(0, limite);
    }

    /**
     * Fragmento del texto alrededor de la primera coincidencia.
     * @param {string} texto
     * @param {string} consulta
     * @param {number} [ancho=140]
     * @returns {string}
     */
    static fragmento(texto, consulta, ancho = 140) {
      const palabra = normalizar(consulta).split(/\s+/).find((p) => p.length > 1) ?? "";
      const posicion = Math.max(0, normalizar(texto).indexOf(palabra));
      const inicio = Math.max(0, posicion - Math.floor(ancho / 3));
      const corte = texto.slice(inicio, inicio + ancho).trim();
      return `${inicio > 0 ? "…" : ""}${corte}${inicio + ancho < texto.length ? "…" : ""}`;
    }
  }

  /**
   * Panel de ayuda sensible al contexto. Se abre con el botón «?», con F1 o con «?» fuera de un campo.
   * Muestra la ayuda del campo enfocado (si la tiene), la de la pantalla actual, sus campos,
   * un buscador en todo el manual y el acceso a los recorridos guiados.
   * @memberof Alfredo.iu
   */
  class AyudaIU {
    /**
     * @param {Alfredo.iu.AplicacionIU} app Aplicación principal.
     */
    constructor(app) {
      this.app = app;
      this.capa = DOM.uno("#ayudaCapa");
      this.panel = DOM.uno("#ayudaPanel");
      this.titulo = DOM.uno("#ayudaTitulo");
      this.cuerpo = DOM.uno("#ayudaCuerpo");
      this.recorrido = new RecorridoIU(app);
      DOM.uno("#ayudaAbrir")?.addEventListener("click", () => this.abrir());
      DOM.todos("[data-ayuda-cerrar]", this.capa).forEach((nodo) => nodo.addEventListener("click", () => this.cerrar()));
    }

    /** Contenido generado desde la documentación. */
    get datos() {
      return this.app.ayuda ?? { pantallas: {}, temas: [] };
    }

    /** @returns {boolean} Si el panel está abierto. */
    get abierto() {
      return Boolean(this.capa && !this.capa.hidden);
    }

    /**
     * Abre la ayuda de la pantalla actual. Si `origen` es un control con `data-ayuda`,
     * muestra primero la ayuda de ese campo.
     * @param {Element} [origen=document.activeElement] Elemento que tenía el foco.
     */
    abrir(origen = document.activeElement) {
      if (!this.capa) return;
      if (!this.abierto) this.focoAnterior = origen;
      const pantalla = this.app.estado.moduloActivo;
      const info = this.datos.pantallas[pantalla] ?? null;
      const nombre = this.app.estado.menu.find((m) => m.id === pantalla)?.texto ?? "Alfredo";
      const campo = AyudaIU.campoDe(origen);
      const campos = iu.AyudaCampos.pantalla(pantalla);
      const recorrido = this.recorrido.para(pantalla);
      this.titulo.textContent = `Ayuda · ${nombre}`;
      this.cuerpo.innerHTML = `
        ${campo ? `<section class="ayuda-campo" aria-labelledby="ayudaCampoTitulo"><h3 id="ayudaCampoTitulo">Campo: ${esc(campo.etiqueta)}</h3><p>${esc(campo.ayuda)}</p></section>` : ""}
        <section aria-labelledby="ayudaPantallaTitulo">
          <h3 id="ayudaPantallaTitulo">En esta pantalla</h3>
          <div class="ayuda-contenido">${info?.html ?? "<p>No hay ayuda específica para esta pantalla. Consulta el manual completo.</p>"}</div>
          ${info?.enlace ? `<p><a class="ju-text-link" href="${esc(BASE_AYUDA + info.enlace)}" target="_blank" rel="noopener">Abrir este apartado en el manual<span class="sr-only"> (se abre en una pestaña nueva)</span> →</a></p>` : ""}
        </section>
        ${campos ? `<details class="ayuda-campos"><summary>Campos de esta pantalla (${Object.keys(campos.campos).length})</summary><dl>${Object.values(campos.campos).map((c) => `<div><dt>${esc(c.etiqueta)}</dt><dd>${esc(c.ayuda)}</dd></div>`).join("")}</dl></details>` : ""}
        <section aria-labelledby="ayudaRecorridoTitulo">
          <h3 id="ayudaRecorridoTitulo">Aprende con un recorrido</h3>
          <p>Te señala paso a paso los controles de la pantalla.</p>
          <div class="ju-button-row"><button type="button" class="ju-btn" id="ayudaRecorrido" data-recorrido="${esc(recorrido.id)}">Iniciar recorrido: ${esc(recorrido.titulo)}</button></div>
        </section>
        <section aria-labelledby="ayudaBuscarTitulo">
          <h3 id="ayudaBuscarTitulo">Buscar en la ayuda</h3>
          <form class="ayuda-buscador" role="search" id="ayudaBuscador">
            <label for="ayudaConsulta" class="sr-only">Palabras que quieres buscar</label>
            <input type="search" id="ayudaConsulta" placeholder="Por ejemplo: reservar stock" autocomplete="off" aria-describedby="ayudaResultadosEstado">
          </form>
          <p id="ayudaResultadosEstado" class="ayuda-nota" role="status">Escribe al menos dos letras.</p>
          <ul class="ayuda-resultados" id="ayudaResultados"></ul>
        </section>
        <section aria-labelledby="ayudaMasTitulo">
          <h3 id="ayudaMasTitulo">Más ayuda</h3>
          <ul class="ayuda-enlaces">
            <li><a href="${BASE_AYUDA}guia-rapida/" target="_blank" rel="noopener">Guía rápida</a></li>
            <li><a href="${BASE_AYUDA}tutoriales/pedido-a-informe/" target="_blank" rel="noopener">Tutorial: del pedido al informe</a></li>
            <li><a href="${BASE_AYUDA}faq/" target="_blank" rel="noopener">Preguntas frecuentes</a></li>
            <li><a href="${BASE_AYUDA}" target="_blank" rel="noopener">Manual completo</a> · <a href="${BASE_AYUDA}descargas/manual-alfredo.pdf" target="_blank" rel="noopener">PDF</a></li>
          </ul>
          <p class="ayuda-nota">Los enlaces se abren en una pestaña nueva. Atajos: <kbd>F1</kbd> ayuda · <kbd>/</kbd> o <kbd>Ctrl K</kbd> buscar registros · <kbd>Esc</kbd> cerrar.</p>
        </section>`;
      const consulta = DOM.uno("#ayudaConsulta", this.cuerpo);
      DOM.uno("#ayudaBuscador", this.cuerpo).addEventListener("submit", (e) => e.preventDefault());
      consulta.addEventListener("input", () => this.buscar(consulta.value));
      DOM.uno("#ayudaRecorrido", this.cuerpo).addEventListener("click", (e) => {
        this.cerrar(false);
        this.recorrido.iniciar(e.currentTarget.dataset.recorrido);
      });
      this.capa.hidden = false;
      this.capa.setAttribute("aria-hidden", "false");
      // Cada apertura empieza arriba, donde está la ayuda del campo.
      this.cuerpo.scrollTop = 0;
      this.panel.scrollTop = 0;
      iu.FocoIU.sincronizar();
      this.titulo.focus();
    }

    /**
     * Muestra los resultados del buscador de la ayuda.
     * @param {string} consulta
     */
    buscar(consulta) {
      const lista = DOM.uno("#ayudaResultados", this.cuerpo);
      const estado = DOM.uno("#ayudaResultadosEstado", this.cuerpo);
      const resultados = BuscadorAyuda.buscar(this.datos.temas ?? [], consulta);
      lista.innerHTML = resultados
        .map((r) => `<li><a href="${esc(BASE_AYUDA + r.enlace)}" target="_blank" rel="noopener"><strong>${esc(r.titulo)}</strong><span>${esc(r.pagina)}</span></a><p>${esc(BuscadorAyuda.fragmento(r.texto, consulta))}</p></li>`)
        .join("");
      estado.textContent =
        normalizar(consulta).trim().length < 2
          ? "Escribe al menos dos letras."
          : resultados.length
            ? `${resultados.length} ${resultados.length === 1 ? "apartado encontrado" : "apartados encontrados"}.`
            : "No hay apartados con esas palabras. Prueba con otra palabra o consulta las preguntas frecuentes.";
    }

    /**
     * Cierra el panel y devuelve el foco al elemento desde el que se abrió.
     * @param {boolean} [devolverFoco=true]
     */
    cerrar(devolverFoco = true) {
      if (!this.abierto) return;
      this.capa.hidden = true;
      this.capa.setAttribute("aria-hidden", "true");
      iu.FocoIU.sincronizar();
      if (devolverFoco) iu.FocoIU.devolver(this.focoAnterior);
    }

    /**
     * Ayuda del campo asociado a un elemento (`data-ayuda="pantalla.campo"`).
     * @param {Element} [elemento]
     * @returns {{etiqueta: string, ayuda: string}|null}
     */
    static campoDe(elemento) {
      const clave = elemento?.closest?.("[data-ayuda]")?.dataset.ayuda;
      if (!clave) return null;
      const [pantalla, campo] = clave.split(".");
      return iu.AyudaCampos.campo(pantalla, campo);
    }

    /**
     * Muestra, solo la primera vez, una invitación al recorrido guiado en el Resumen.
     */
    invitar() {
      if (this.app.estado.moduloActivo !== "resumen" || this.recorrido.visto) return;
      const escenario = DOM.uno("#escenario");
      if (DOM.uno(".ayuda-invitacion", escenario)) return;
      const aviso = document.createElement("aside");
      aviso.className = "ayuda-invitacion";
      aviso.setAttribute("aria-label", "Recorrido guiado");
      aviso.innerHTML = `<p><strong>¿Es tu primera vez en Alfredo?</strong> Un recorrido de un minuto te enseña dónde está cada cosa. Puedes repetirlo cuando quieras desde la ayuda (<kbd>F1</kbd>).</p><div class="ju-button-row"><button type="button" class="ju-btn" id="invitacionEmpezar">Empezar recorrido</button><button type="button" class="ju-btn secondary" id="invitacionDescartar">Ahora no</button></div>`;
      DOM.uno(".page-heading", escenario)?.after(aviso);
      DOM.uno("#invitacionEmpezar", aviso).addEventListener("click", () => {
        aviso.remove();
        this.recorrido.iniciar("primeros-pasos");
      });
      DOM.uno("#invitacionDescartar", aviso).addEventListener("click", () => {
        this.recorrido.marcarVisto();
        aviso.remove();
        DOM.uno("#escenario").focus();
      });
    }
  }

  /**
   * Recorrido guiado: resalta los controles uno a uno con una explicación.
   * Es un diálogo modal accesible: foco atrapado, Escape para salir y botones Anterior/Siguiente.
   * @memberof Alfredo.iu
   */
  class RecorridoIU {
    /** Clave de localStorage que recuerda que el usuario ya vio o descartó el recorrido. */
    static CLAVE = "Alfredo.iu.recorrido.v1";

    /**
     * @param {Alfredo.iu.AplicacionIU} app
     */
    constructor(app) {
      this.app = app;
      this.activo = null;
      this.indice = 0;
      this.reposicionar = () => this.colocar();
    }

    /** @returns {Object<string, {titulo: string, pantallas: string[], pasos: Array}>} */
    get definiciones() {
      return this.app.recorridos?.recorridos ?? {};
    }

    /** @returns {boolean} Si el recorrido ya se completó o descartó en este navegador. */
    get visto() {
      try {
        return window.localStorage.getItem(RecorridoIU.CLAVE) === "visto";
      } catch {
        return true;
      }
    }

    /** Guarda que el recorrido ya se ha visto. */
    marcarVisto() {
      try {
        window.localStorage.setItem(RecorridoIU.CLAVE, "visto");
      } catch {
        /* Sin almacenamiento, la invitación volverá a aparecer: no impide usar la aplicación. */
      }
    }

    /**
     * Recorrido más adecuado para una pantalla.
     * @param {string} pantalla
     * @returns {{id: string, titulo: string}}
     */
    para(pantalla) {
      const entrada =
        Object.entries(this.definiciones).find(([, r]) => r.pantallas?.includes(pantalla)) ??
        Object.entries(this.definiciones)[0] ?? ["primeros-pasos", { titulo: "Primeros pasos" }];
      return { id: entrada[0], titulo: entrada[1].titulo };
    }

    /**
     * Empieza un recorrido.
     * @param {string} id Clave en `data/recorridos.json`.
     */
    iniciar(id) {
      const definicion = this.definiciones[id];
      if (!definicion?.pasos?.length) return;
      this.cerrar(false);
      this.activo = { id, ...definicion };
      this.indice = 0;
      this.focoAnterior = DOM.uno("#ayudaAbrir");
      this.capa = document.createElement("div");
      this.capa.className = "recorrido";
      this.capa.id = "recorrido";
      this.capa.innerHTML = `<div class="recorrido-foco" aria-hidden="true"></div>
        <section class="recorrido-tarjeta" role="dialog" aria-modal="true" aria-labelledby="recorridoTitulo" aria-describedby="recorridoTexto">
          <p class="recorrido-paso" id="recorridoPaso"></p>
          <h2 id="recorridoTitulo" tabindex="-1"></h2>
          <p id="recorridoTexto"></p>
          <div class="ju-button-row">
            <button type="button" class="ju-btn secondary" id="recorridoAnterior">Anterior</button>
            <button type="button" class="ju-btn" id="recorridoSiguiente">Siguiente</button>
            <button type="button" class="ju-btn secondary" id="recorridoSalir">Salir del recorrido</button>
          </div>
        </section>`;
      document.body.appendChild(this.capa);
      DOM.uno("#recorridoAnterior", this.capa).addEventListener("click", () => this.ir(this.indice - 1));
      DOM.uno("#recorridoSiguiente", this.capa).addEventListener("click", () =>
        this.indice === this.activo.pasos.length - 1 ? this.cerrar(true) : this.ir(this.indice + 1),
      );
      DOM.uno("#recorridoSalir", this.capa).addEventListener("click", () => this.cerrar(true));
      window.addEventListener("resize", this.reposicionar);
      iu.FocoIU.sincronizar();
      this.ir(0);
    }

    /**
     * Muestra un paso: cambia de pantalla si hace falta y resalta su control.
     * @param {number} indice
     */
    ir(indice) {
      if (!this.activo) return;
      this.indice = Math.min(this.activo.pasos.length - 1, Math.max(0, indice));
      const paso = this.activo.pasos[this.indice];
      if (paso.ruta && this.app.estado.moduloActivo !== paso.ruta) {
        this.app.cambiarModulo(paso.ruta);
        history.replaceState(null, "", `#${paso.ruta}`);
      }
      const total = this.activo.pasos.length;
      DOM.uno("#recorridoPaso", this.capa).textContent = `Paso ${this.indice + 1} de ${total} · ${this.activo.titulo}`;
      DOM.uno("#recorridoTitulo", this.capa).textContent = paso.titulo;
      DOM.uno("#recorridoTexto", this.capa).textContent = paso.texto;
      DOM.uno("#recorridoAnterior", this.capa).disabled = this.indice === 0;
      DOM.uno("#recorridoSiguiente", this.capa).textContent = this.indice === total - 1 ? "Terminar" : "Siguiente";
      this.objetivo = DOM.uno(paso.selector);
      this.objetivo?.scrollIntoView?.({ block: "center", inline: "nearest" });
      this.colocar();
      DOM.uno("#recorridoTitulo", this.capa).focus();
    }

    /** Sitúa el resaltado sobre el control y la tarjeta junto a él. */
    colocar() {
      if (!this.capa) return;
      const foco = DOM.uno(".recorrido-foco", this.capa);
      const tarjeta = DOM.uno(".recorrido-tarjeta", this.capa);
      const rect = this.objetivo?.getBoundingClientRect?.();
      if (!rect || (!rect.width && !rect.height)) {
        foco.hidden = true;
        tarjeta.classList.add("centrada");
        tarjeta.style.top = tarjeta.style.left = "";
        return;
      }
      const margen = 6;
      foco.hidden = false;
      Object.assign(foco.style, {
        top: `${rect.top - margen}px`,
        left: `${rect.left - margen}px`,
        width: `${rect.width + margen * 2}px`,
        height: `${rect.height + margen * 2}px`,
      });
      tarjeta.classList.remove("centrada");
      const ancho = tarjeta.offsetWidth || 340;
      const alto = tarjeta.offsetHeight || 180;
      const abajo = rect.bottom + margen + 12;
      const top = abajo + alto < window.innerHeight ? abajo : Math.max(12, rect.top - margen - 12 - alto);
      const left = Math.min(Math.max(12, rect.left), window.innerWidth - ancho - 12);
      tarjeta.style.top = `${top}px`;
      tarjeta.style.left = `${Math.max(12, left)}px`;
    }

    /**
     * Termina el recorrido.
     * @param {boolean} [completado=false] Si se debe recordar como visto y devolver el foco.
     */
    cerrar(completado = false) {
      if (!this.capa) return;
      window.removeEventListener("resize", this.reposicionar);
      this.capa.remove();
      this.capa = null;
      this.activo = null;
      iu.FocoIU.sincronizar();
      if (completado) {
        this.marcarVisto();
        this.app.toast.mostrar("info", "Recorrido terminado", "Puedes repetirlo cuando quieras desde la ayuda (F1).");
        iu.FocoIU.devolver(this.focoAnterior);
      }
    }
  }

  Object.assign(iu, { AyudaIU, RecorridoIU, BuscadorAyuda });
})();
