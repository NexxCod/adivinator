// Teclado propio para pantallas táctiles.
//
// El teclado del teléfono muestra una barra de sugerencias con la palabra que
// se está escribiendo, y eso delata la respuesta oculta. La página puede pedirle
// que no lo haga, pero cada teclado decide. Con inputmode="none" no se abre, y
// en su lugar se usa este.
//
//   teclado.conectar(campo, { accion, alAceptar, signos })
//     accion     texto de la tecla principal ("Siguiente", "Revelar")
//     alAceptar  qué hacer al tocarla
//     signos     las dos teclas a los lados del espacio
//   teclado.alCambiar = (abierto) => {}
//
// Las teclas nunca se iluminan: mostrarían la respuesta, y si solo se apagaran
// durante el truco se notaría la diferencia.

const teclado = (() => {
    const FILAS = {
        letras: ["qwertyuiop", "asdfghjklñ", "zxcvbnm"],
        simbolos: ["1234567890", "¿?¡!()-/:;", ",.'\"&%$+"],
    };
    const TILDES = { a: "á", e: "é", i: "í", o: "ó", u: "ú" };
    const ESPERA_TILDE = 350; // Mantener una vocal escribe su versión con tilde
    const ESPERA_BORRAR = 400; // Mantener borrar sigue borrando

    const tactil = matchMedia("(pointer: coarse)");
    const conectados = new Map();
    const apretadas = new Map(); // Un reloj por dedo, para escribir con los dos pulgares
    const panel = document.createElement("div");
    const paginas = {};
    let campo = null;
    let mayus = "no"; // "no", "una" (solo la próxima letra) o "fija"
    let ultimoMayus = 0;

    /* ---------- Dibujo ---------- */

    function crearTecla(nombre, texto, clase = "", etiqueta = "") {
        const tecla = document.createElement("button");
        const cara = document.createElement("span");
        tecla.type = "button";
        tecla.tabIndex = -1;
        tecla.className = `tecla ${clase}`.trim();
        tecla.dataset.tecla = nombre;
        if (etiqueta) tecla.setAttribute("aria-label", etiqueta);
        cara.innerHTML = texto; // Solo textos fijos de este archivo
        tecla.append(cara);
        return tecla;
    }

    const ICONO_MAYUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 4 12.5h4.5V19h7v-6.5H20z"/></svg>';
    const ICONO_BORRAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5h12v13h-12L3 12zM11.5 9.5l5 5m0-5-5 5"/></svg>';

    function crearPagina(nombre) {
        const pagina = document.createElement("div");
        pagina.className = "pagina";
        FILAS[nombre].forEach((letras, i) => {
            const fila = document.createElement("div");
            fila.className = "fila-teclas";
            for (const letra of letras) {
                const tecla = crearTecla(letra, letra === "&" ? "&amp;" : letra);
                if (nombre === "letras" && TILDES[letra]) tecla.dataset.tilde = TILDES[letra];
                fila.append(tecla);
            }
            if (i === 2) {
                if (nombre === "letras") fila.prepend(crearTecla("mayus", ICONO_MAYUS, "funcion", "Mayúsculas"));
                fila.append(crearTecla("borrar", ICONO_BORRAR, "funcion", "Borrar"));
            }
            pagina.append(fila);
        });
        const base = document.createElement("div");
        base.className = "fila-teclas";
        base.append(
            crearTecla("pagina", nombre === "letras" ? "123" : "abc", "funcion media", nombre === "letras" ? "Números y signos" : "Letras"),
            crearTecla(",", ",", "signo"),
            crearTecla("espacio", "", "espacio", "Espacio"),
            crearTecla(".", ".", "signo"),
            crearTecla("aceptar", "", "aceptar"),
        );
        pagina.append(base);
        return pagina;
    }

    function mostrarPagina(nombre) {
        for (const [n, pagina] of Object.entries(paginas)) pagina.hidden = n !== nombre;
        medirTeclas();
    }

    function ponerMayus(estado) {
        mayus = estado;
        panel.classList.toggle("en-mayus", estado !== "no");
        panel.classList.toggle("mayus-fija", estado === "fija");
    }

    // Mayúscula al empezar el campo o después de abrir una pregunta
    function mayusAutomatica() {
        if (mayus === "fija") return;
        const antes = campo.value.slice(0, campo.selectionStart);
        ponerMayus(/(^|[¿¡])\s*$/.test(antes) ? "una" : "no");
    }

    /* ---------- Escribir ---------- */

    function cambiar(texto, desde, hasta) {
        campo.setRangeText(texto, desde, hasta, "end");
        if (campo.selectionEnd === campo.value.length) campo.scrollLeft = campo.scrollWidth;
        campo.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }

    function escribir(texto) {
        cambiar(texto, campo.selectionStart, campo.selectionEnd);
    }

    function borrar() {
        const { selectionStart: desde, selectionEnd: hasta } = campo;
        if (hasta > desde) cambiar("", desde, hasta);
        else if (desde > 0) cambiar("", desde - 1, desde);
        mayusAutomatica();
    }

    function vibrar() {
        try {
            navigator.vibrate?.(8);
        } catch {
            // No todos los navegadores lo permiten
        }
    }

    function tocar(tecla) {
        const nombre = tecla.dataset.tecla;
        vibrar();
        if (nombre === "aceptar") return conectados.get(campo).alAceptar();
        if (nombre === "pagina") return mostrarPagina(paginas.letras.hidden ? "letras" : "simbolos");
        if (nombre === "mayus") {
            const doble = performance.now() - ultimoMayus < 350;
            ultimoMayus = performance.now();
            return ponerMayus(doble ? "fija" : mayus === "no" ? "una" : "no");
        }
        if (nombre === "borrar") return borrar();
        if (nombre === "espacio") return escribir(" ");
        escribir(mayus === "no" ? nombre : nombre.toUpperCase());
        mayusAutomatica();
    }

    function ponerTilde(tecla) {
        const fin = campo.selectionStart;
        const letra = campo.value[fin - 1];
        const tilde = tecla.dataset.tilde;
        if (letra?.toLowerCase() !== tecla.dataset.tecla) return;
        vibrar();
        cambiar(letra === letra.toUpperCase() ? tilde.toUpperCase() : tilde, fin - 1, fin);
    }

    // La tecla más cercana al toque: entre dos teclas, o apenas fuera de una,
    // también cuenta. Escribiendo rápido casi nunca se le acierta al centro.
    let mapa = [];
    function medirTeclas() {
        const base = panel.getBoundingClientRect();
        mapa = [...panel.querySelectorAll(".pagina:not([hidden]) .tecla")].map((tecla) => {
            const c = tecla.getBoundingClientRect();
            return { tecla, x0: c.left - base.left, x1: c.right - base.left, y0: c.top - base.top, y1: c.bottom - base.top };
        });
    }

    function teclaEn(clientX, clientY) {
        const base = panel.getBoundingClientRect();
        const x = clientX - base.left, y = clientY - base.top;
        let mejor = null, menor = Infinity;
        for (const { tecla, x0, x1, y0, y1 } of mapa) {
            const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
            if (d < menor) [mejor, menor] = [tecla, d];
        }
        return mejor;
    }

    function soltar(dedo) {
        clearTimeout(apretadas.get(dedo));
        apretadas.delete(dedo);
    }

    function repetirBorrar(dedo, espera) {
        apretadas.set(dedo, setTimeout(() => {
            if (!campo) return soltar(dedo);
            borrar();
            repetirBorrar(dedo, 55);
        }, espera));
    }

    panel.addEventListener("pointerdown", (e) => {
        e.preventDefault(); // El campo no pierde el foco
        if (!campo) return;
        const tecla = teclaEn(e.clientX, e.clientY);
        tocar(tecla);
        if (!campo) return;
        if (tecla.dataset.tecla === "borrar") repetirBorrar(e.pointerId, ESPERA_BORRAR);
        else if (tecla.dataset.tilde) {
            apretadas.set(e.pointerId, setTimeout(() => campo && ponerTilde(tecla), ESPERA_TILDE));
        }
    });
    for (const fin of ["pointerup", "pointercancel"]) addEventListener(fin, (e) => soltar(e.pointerId));
    for (const evento of ["mousedown", "contextmenu"]) panel.addEventListener(evento, (e) => e.preventDefault());
    // Los lectores de pantalla activan las teclas sin tocar la pantalla directamente
    panel.addEventListener("click", (e) => {
        const tecla = e.target.closest(".tecla");
        if (tecla && campo && e.detail === 0) tocar(tecla);
    });

    /* ---------- Abrir y cerrar ---------- */

    function medir() {
        const alto = campo ? panel.offsetHeight : 0;
        document.body.style.setProperty("--teclado", `${alto}px`);
        document.body.classList.toggle("con-teclado", Boolean(campo));
        document.body.classList.toggle("bajo", innerHeight - alto <= 560);
        medirTeclas();
    }

    function abrir(nuevo) {
        campo = nuevo;
        const { accion, signos } = conectados.get(campo);
        for (const pagina of Object.values(paginas)) {
            const aceptar = pagina.querySelector('[data-tecla="aceptar"] span');
            aceptar.textContent = accion;
            pagina.querySelectorAll(".signo").forEach((tecla, i) => {
                tecla.dataset.tecla = signos[i];
                tecla.firstChild.textContent = signos[i];
            });
        }
        mostrarPagina("letras");
        ponerMayus("no");
        mayusAutomatica();
        medir();
        teclado.alCambiar(true);
    }

    function cerrar() {
        campo = null;
        for (const dedo of [...apretadas.keys()]) soltar(dedo);
        medir();
        teclado.alCambiar(false);
    }

    panel.id = "teclado";
    for (const nombre of Object.keys(FILAS)) panel.append(paginas[nombre] = crearPagina(nombre));
    document.body.append(panel);
    mostrarPagina("letras");
    addEventListener("resize", medir);
    medir();

    function usarPropio() {
        for (const c of conectados.keys()) {
            if (tactil.matches) c.inputMode = "none";
            else c.removeAttribute("inputmode");
        }
    }
    tactil.addEventListener("change", usarPropio);

    return {
        alCambiar() {},
        conectar(c, opciones) {
            conectados.set(c, opciones);
            usarPropio();
            c.addEventListener("focus", () => tactil.matches && abrir(c));
            c.addEventListener("blur", () => setTimeout(() => {
                if (campo && !conectados.has(document.activeElement)) cerrar();
            }));
        },
    };
})();
