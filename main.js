const petition = document.getElementById("input-petition");
const question = document.getElementById("input-question");
const boton = document.getElementById("start-btn");
const respuesta = document.getElementById("response-text");
const responseContainer = document.getElementById("response");
const loadingContainer = document.getElementById("loading-container");
const campoPeticion = petition.parentElement;
const peticionVisible = document.getElementById("peticion-visible");
const tutorial = document.getElementById("tutorial");
const logo = document.querySelector(".logo");

let cargando = false; // Evita responder dos veces a la misma pregunta
let ultimaEvasiva = "";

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

function responder() {
    if (cargando) return;
    cargando = true;

    document.activeElement.blur(); // Cierra el teclado para que se vea la respuesta
    loadingContainer.style.display = "flex";
    responseContainer.classList.remove("show"); // Asegura que la respuesta esté oculta

    setTimeout(() => {
        let texto = leerPeticion(petition.value).respuesta;
        if (!texto) {
            texto = elegirEvasiva(ultimaEvasiva);
            ultimaEvasiva = texto;
        }
        respuesta.textContent = texto;

        // Ocultar el loading y mostrar la respuesta con animación
        loadingContainer.style.display = "none";
        responseContainer.classList.add("show");
        responseContainer.scrollIntoView({ block: "nearest" });

        // Reiniciar campos
        petition.value = "";
        question.value = "";
        mostrarPeticion();
        cargando = false;
    }, 2000); // Espera de 2 segundos para el loading
}

boton.addEventListener("click", responder);

// Tecla Enter del teclado: de la petición a la pregunta, y de ahí a responder
petition.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault(); // Que el mismo Enter no llegue al otro campo
        question.focus();
    }
});
question.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) responder();
});

// Tutorial: solo la primera vez, y después con 3 toques seguidos al logo
const TUTORIAL_VISTO = "adivinator-tutorial-visto";

function tutorialVisto() {
    try {
        return localStorage.getItem(TUTORIAL_VISTO) === "si";
    } catch {
        return false; // Sin almacenamiento disponible, se muestra igual
    }
}

document.getElementById("tutorial-cerrar").addEventListener("click", () => tutorial.close());
tutorial.addEventListener("close", () => {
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
        tutorial.showModal();
    }
});

if (!tutorialVisto()) tutorial.showModal();
