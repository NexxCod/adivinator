const petition = document.getElementById("input-petition");
const question = document.getElementById("input-question");
const ritual = document.getElementById("ritual");
const otra = document.getElementById("otra");
const estado = document.getElementById("estado");
const respuesta = document.getElementById("response-text");
const respuestaLector = document.getElementById("response-lector");
const responseContainer = document.getElementById("response");
const campoPeticion = petition.parentElement;
const peticionVisible = document.getElementById("peticion-visible");
const tutorial = document.getElementById("tutorial");
const logo = document.querySelector(".logo");
const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
const tactil = matchMedia("(pointer: coarse)");

const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));

let ultimaEvasiva = "";

function vibrar(patron) {
    try {
        navigator.vibrate?.(patron);
    } catch {
        // Hay navegadores que no lo permiten; no hace falta avisar
    }
}

/* ---------- Escribir ---------- */

const marca = () => (tactil.matches ? MARCA_OCULTA : MARCA_PUNTO);

// Mostrar la frase falsa encima de lo que se escribe de verdad
function mostrarPeticion() {
    const { activo, visible } = leerPeticion(petition.value, marca());
    campoPeticion.classList.toggle("secreto", activo);
    peticionVisible.textContent = activo ? visible : "";
    peticionVisible.scrollLeft = peticionVisible.scrollWidth;
}

/* Con pantalla táctil el truco no usa ninguna tecla que se note:
     mantener el dedo sobre la petición  -> empieza la respuesta oculta
     dos espacios seguidos               -> la cierran
   Solo aquí se modifica el campo mientras se escribe. Con el teclado propio es
   seguro; a un teclado predictivo lo confundiría y duplicaría letras. */

const ESPERA_SECRETO = 400;
let relojSecreto;
let armado = false;
let textoPropio = ""; // Lo que ya estaba escrito al armar el truco

function armar(si) {
    armado = si;
    textoPropio = si ? petition.value : "";
    campoPeticion.classList.toggle("armado", si); // Solo cambia el color del cursor
}

function ponerMarcas() {
    const texto = petition.value;
    if (armado) {
        if (texto.length > textoPropio.length && texto.startsWith(textoPropio)) {
            petition.value = textoPropio + MARCA_OCULTA + texto.slice(textoPropio.length);
        }
        return armar(false);
    }
    const { activo, cerrada } = leerPeticion(texto, MARCA_OCULTA);
    if (!activo) return;
    if (texto.indexOf(MARCA_OCULTA) === texto.length - 1) {
        // Borró toda la respuesta: el truco sigue listo para empezar de nuevo
        petition.value = texto.slice(0, -1);
        armar(true);
    } else if (!cerrada && /\S {2}$/.test(texto)) {
        petition.value = texto.slice(0, -1) + MARCA_OCULTA;
    }
}

function enfocarPeticion() {
    petition.focus();
    petition.setSelectionRange(petition.value.length, petition.value.length);
}

petition.addEventListener("touchstart", (e) => {
    if (!tactil.matches) return;
    e.preventDefault(); // Sin el menú de pegar ni la lupa del sistema
    clearTimeout(relojSecreto);
    relojSecreto = setTimeout(() => {
        enfocarPeticion();
        if (!leerPeticion(petition.value, MARCA_OCULTA).activo) armar(true);
        vibrar(25);
    }, ESPERA_SECRETO);
}, { passive: false });

petition.addEventListener("touchend", () => {
    if (!tactil.matches) return;
    clearTimeout(relojSecreto);
    if (document.activeElement !== petition) enfocarPeticion();
});
petition.addEventListener("touchcancel", () => clearTimeout(relojSecreto));

petition.addEventListener("input", () => {
    if (tactil.matches) ponerMarcas();
    mostrarPeticion();
});

// Al salir del campo la frase se termina sola: nunca queda a medias
petition.addEventListener("blur", () => {
    armar(false);
    petition.value = completarPeticion(petition.value, marca());
    mostrarPeticion();
});

// Si hacen clic en el campo con el truco activo, seguir escribiendo desde el final
petition.addEventListener("click", () => {
    if (leerPeticion(petition.value, marca()).activo) enfocarPeticion();
});

// Tecla Enter del teclado: de la petición pasa a la pregunta
petition.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        question.focus();
    }
});

function avisar(campo, texto) {
    if (!texto && !campo.hasAttribute("aria-invalid")) return;
    document.getElementById(campo.getAttribute("aria-describedby")).textContent = texto;
    campo.toggleAttribute("aria-invalid", false);
    if (texto) campo.setAttribute("aria-invalid", "true");
}

for (const campo of [petition, question]) {
    campo.addEventListener("input", () => {
        escena.pulso(); // La esfera reacciona a cada tecla
        avisar(campo, "");
    });
}

/* ---------- Revelar ---------- */

// Cada letra sale de la niebla un poco después que la anterior
function escribirRespuesta(texto) {
    const pausa = Math.min(45, 1300 / texto.length);
    let i = 0;
    respuesta.replaceChildren();
    for (const trozo of texto.split(/(\s+)/)) {
        if (!trozo.trim()) {
            respuesta.append(trozo);
            continue;
        }
        const palabra = document.createElement("span");
        palabra.className = "palabra";
        for (const caracter of trozo) {
            const letra = document.createElement("span");
            letra.className = "letra";
            letra.textContent = caracter;
            letra.style.animationDelay = `${pausa * i++}ms`;
            palabra.append(letra);
        }
        respuesta.append(palabra);
    }
}

// La letra más grande con la que la respuesta cabe dentro de la esfera
let cajaMedida = "";
const medidaCaja = () => `${responseContainer.clientWidth}x${responseContainer.clientHeight}`;

function ajustarRespuesta() {
    const caja = responseContainer;
    caja.classList.remove("desborda");
    caja.classList.add("midiendo"); // Sin animación: a medio camino las letras miden más
    let tamano = 47;
    let cabe = false;
    while (!cabe && tamano > 15) {
        caja.style.fontSize = `${--tamano}px`;
        cabe = caja.scrollHeight <= caja.clientHeight && caja.scrollWidth <= caja.clientWidth;
    }
    caja.classList.remove("midiendo");
    caja.classList.toggle("desborda", !cabe); // Ni con la letra más chica: se desliza con el dedo
    cajaMedida = medidaCaja();
}

// Si la esfera cambia de tamaño, la letra se vuelve a ajustar
new ResizeObserver(() => {
    if (document.body.dataset.fase === "revelar" && medidaCaja() !== cajaMedida) ajustarRespuesta();
}).observe(responseContainer);

async function responder() {
    if (document.body.dataset.fase !== "pedir") return;
    if (!petition.value.trim()) {
        avisar(petition, "Escríbela primero");
        return petition.focus();
    }
    if (!question.value.trim()) {
        avisar(question, "Falta tu pregunta");
        return question.focus();
    }

    let texto = leerPeticion(petition.value, marca()).respuesta;
    if (!texto) {
        texto = elegirEvasiva(ultimaEvasiva);
        ultimaEvasiva = texto;
    }
    const pregunta = question.value.trim();

    document.activeElement.blur(); // Cierra el teclado
    document.body.dataset.fase = "saliendo";
    escena.energia(1);
    vibrar(15);
    await esperar(240);

    const pausa = sinMovimiento.matches ? 700 : 1600;
    estado.textContent = "Escuchando tu petición…";
    document.body.dataset.fase = "consultar";
    await esperar(pausa);
    estado.textContent = "La niebla se está abriendo…";
    escena.claro(1);
    await esperar(pausa);

    estado.textContent = pregunta;
    escribirRespuesta(texto);
    respuestaLector.textContent = texto;
    document.body.dataset.fase = "revelar";
    ajustarRespuesta();
    escena.energia(0.15);
    escena.pulso();
    vibrar([20, 60, 40]);

    // Reiniciar campos
    petition.value = "";
    question.value = "";
    mostrarPeticion();
}

ritual.addEventListener("submit", (e) => {
    e.preventDefault();
    responder();
});

otra.addEventListener("click", () => {
    escena.energia(0);
    escena.claro(0);
    respuesta.textContent = "";
    respuestaLector.textContent = "";
    estado.textContent = "";
    document.body.dataset.fase = "pedir";
});

/* ---------- Teclado en pantalla ---------- */

teclado.conectar(petition, { accion: "Siguiente", alAceptar: () => question.focus(), signos: [",", "."] });
teclado.conectar(question, { accion: "Revelar", alAceptar: responder, signos: ["¿", "?"] });
teclado.alCambiar = (abierto) => escena.calma(abierto); // Primero la escritura, después el espectáculo

/* ---------- Tutorial ---------- */

// Se abre solo la primera vez, y después con 3 toques seguidos al logo
const TUTORIAL_VISTO = "adivinator-tutorial-visto";
const TUTORIAL_VERSION = "2"; // Subirla cuando cambien las instrucciones, para que se vuelva a mostrar
const demoDedos = document.getElementById("demo-dedos");
const demoPantalla = document.getElementById("demo-pantalla");
const DEMO_RESPUESTA = "Polera azul";
const demoTeclas = () => {
    const inicio = tactil.matches ? `${MARCA_OCULTA}${DEMO_RESPUESTA} ` : `.${DEMO_RESPUESTA}`;
    return (inicio + marca()).padEnd(46, "asdfghjkl");
};
let relojDemo;

function pintarDemo(n) {
    const tecleado = demoTeclas().slice(0, n);
    const corte = DEMO_RESPUESTA.length + (tactil.matches ? 1 : 2);
    const secreto = document.createElement("b");
    const relleno = document.createElement("i");
    secreto.textContent = tecleado.slice(0, corte).replace(MARCA_OCULTA, "");
    // Los dos espacios que cierran se muestran como puntos altos, para que se vean
    relleno.textContent = tecleado.slice(corte).replace(` ${MARCA_OCULTA}`, "··").replace(/^ $/, "·");
    demoDedos.replaceChildren(secreto, relleno);
    demoPantalla.textContent = leerPeticion(tecleado, marca()).visible;
}

function animarDemo(n = 0) {
    pintarDemo(n);
    const final = n >= demoTeclas().length;
    relojDemo = setTimeout(() => animarDemo(final ? 0 : n + 1), final ? 2200 : 120);
}

function abrirTutorial() {
    tutorial.showModal();
    clearTimeout(relojDemo);
    if (sinMovimiento.matches) pintarDemo(demoTeclas().length);
    else animarDemo();
}

function tutorialVisto() {
    try {
        return localStorage.getItem(TUTORIAL_VISTO) === TUTORIAL_VERSION;
    } catch {
        return false; // Sin almacenamiento disponible, se muestra igual
    }
}

document.getElementById("tutorial-cerrar").addEventListener("click", () => tutorial.close());
tutorial.addEventListener("close", () => {
    clearTimeout(relojDemo);
    try {
        localStorage.setItem(TUTORIAL_VISTO, TUTORIAL_VERSION);
    } catch {
        // Sin almacenamiento, volverá a aparecer la próxima vez
    }
});

let toques = 0;
let relojToques;
logo.addEventListener("click", () => {
    toques++;
    clearTimeout(relojToques);
    relojToques = setTimeout(() => { toques = 0; }, 600);
    if (toques === 3) {
        toques = 0;
        abrirTutorial();
    }
});

if (!tutorialVisto()) abrirTutorial();
