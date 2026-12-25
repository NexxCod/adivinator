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

// Mostrar la frase falsa encima de lo que se escribe de verdad.
// Nunca se modifica el campo mientras se escribe: eso confunde a los teclados
// predictivos y duplica letras en la respuesta.
function mostrarPeticion() {
    const { activo, visible } = leerPeticion(petition.value);
    campoPeticion.classList.toggle("secreto", activo);
    peticionVisible.textContent = activo ? visible : "";
    peticionVisible.scrollLeft = peticionVisible.scrollWidth;
}

petition.addEventListener("input", mostrarPeticion);

// Si tocan el campo con el truco activo, seguir escribiendo desde el final
petition.addEventListener("click", () => {
    if (leerPeticion(petition.value).activo) {
        petition.setSelectionRange(petition.value.length, petition.value.length);
    }
});

// Tecla Enter del teclado: de la petición pasa a la pregunta
petition.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        question.focus();
    }
});

function avisar(campo, texto) {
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
function ajustarRespuesta() {
    for (let tamano = 46; tamano >= 15; tamano -= 1) {
        responseContainer.style.fontSize = `${tamano}px`;
        const cabe = responseContainer.scrollHeight <= responseContainer.clientHeight
            && responseContainer.scrollWidth <= responseContainer.clientWidth;
        if (cabe) return;
    }
}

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

    let texto = leerPeticion(petition.value).respuesta;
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

addEventListener("resize", () => {
    if (document.body.dataset.fase === "revelar") requestAnimationFrame(ajustarRespuesta);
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
// Con el truco activo no se resaltan las teclas: mostrarían la respuesta
teclado.discreto = () => document.activeElement === petition && leerPeticion(petition.value).activo;

/* ---------- Tutorial ---------- */

// Se abre solo la primera vez, y después con 3 toques seguidos al logo
const TUTORIAL_VISTO = "adivinator-tutorial-visto";
const demoDedos = document.getElementById("demo-dedos");
const demoPantalla = document.getElementById("demo-pantalla");
const DEMO_RESPUESTA = "Polera azul";
const DEMO_TECLAS = `.${DEMO_RESPUESTA}.asdfghjkl`.padEnd(46, "asdfghjkl");
let relojDemo;

function pintarDemo(n) {
    const tecleado = DEMO_TECLAS.slice(0, n);
    const secreto = document.createElement("b");
    const relleno = document.createElement("i");
    secreto.textContent = tecleado.slice(0, DEMO_RESPUESTA.length + 2);
    relleno.textContent = tecleado.slice(DEMO_RESPUESTA.length + 2);
    demoDedos.replaceChildren(secreto, relleno);
    demoPantalla.textContent = leerPeticion(tecleado).visible;
}

function animarDemo(n = 0) {
    pintarDemo(n);
    const final = n >= DEMO_TECLAS.length;
    relojDemo = setTimeout(() => animarDemo(final ? 0 : n + 1), final ? 2200 : 120);
}

function abrirTutorial() {
    tutorial.showModal();
    clearTimeout(relojDemo);
    if (sinMovimiento.matches) pintarDemo(DEMO_TECLAS.length);
    else animarDemo();
}

function tutorialVisto() {
    try {
        return localStorage.getItem(TUTORIAL_VISTO) === "si";
    } catch {
        return false; // Sin almacenamiento disponible, se muestra igual
    }
}

document.getElementById("tutorial-cerrar").addEventListener("click", () => tutorial.close());
tutorial.addEventListener("close", () => {
    clearTimeout(relojDemo);
    try {
        localStorage.setItem(TUTORIAL_VISTO, "si");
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
