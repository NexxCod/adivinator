// Lógica del truco, sin tocar la página.
//
// El campo de petición guarda siempre lo que se tecleó de verdad. Lo que ve el
// público y la respuesta oculta se calculan desde ese texto, así que da lo mismo
// cómo escriba cada teclado (predictivo, autocorrector, borrado o cursor en medio).
//
//   primera marca   -> empieza la respuesta oculta
//   segunda marca   -> la cierra; lo que siga solo completa la frase
//
// En computador la marca es un punto, porque el teclado es el de siempre. En
// pantallas táctiles es un carácter invisible que pone main.js según los gestos;
// ahí los puntos son texto común y pueden ir dentro de la respuesta.

const MARCA_PUNTO = ".";
const MARCA_OCULTA = "\u2063";

// Mientras más larga la respuesta, más oraciones se usan para taparla
const ORACIONES = [
    "Por favor responde esta pregunta importante.",
    " Confío en ti y en todo lo que solo tú puedes ver.",
    " Sé que nada se te escapa, ni lo que pienso ni lo que callo.",
    " Prometo escuchar tu respuesta con respeto, sea cual sea.",
    " Que se abra la niebla y me muestre la verdad.",
];
const FRASE = ORACIONES.join("");

const EVASIVAS = [
    "No logro visualizar la respuesta...",
    "Hay demasiado escepticismo en esta sala.",
    "No siento tu energía. Que pregunte otra persona.",
    "Lo que veo no te va a gustar. Mejor no preguntes más.",
    "Tu petición no fue sincera. Inténtalo con más respeto.",
    "Estoy cansado. Vuelve a preguntarme más tarde.",
    "Ya conoces la respuesta. ¿Para qué me preguntas?",
    "Hay una presencia que me bloquea...",
];

function continuarFrase(textoPropio) {
    if (FRASE.toLowerCase().startsWith(textoPropio.toLowerCase())) {
        return FRASE.slice(textoPropio.length);
    }
    let union = ", ";
    if (/\s$/.test(textoPropio)) union = "";
    else if (textoPropio.endsWith(",")) union = " ";
    return union + FRASE[0].toLowerCase() + FRASE.slice(1);
}

// Dónde termina la oración que está en curso después de n letras
function finDeOracion(frase, n) {
    let fin = frase.length;
    for (const oracion of ORACIONES.slice(1).reverse()) {
        const anterior = fin - oracion.length;
        if (n > anterior || anterior <= 0) break;
        fin = anterior;
    }
    return fin;
}

function leerPeticion(texto, marca = MARCA_PUNTO) {
    const inicio = texto.indexOf(marca);
    if (inicio === -1) return { activo: false, cerrada: false, visible: texto, respuesta: "", falta: 0 };

    const cierre = texto.indexOf(marca, inicio + 1);
    const cerrada = cierre !== -1;
    const oculto = texto.slice(inicio + 1, cerrada ? cierre : undefined).trim();

    const textoPropio = texto.slice(0, inicio);
    const frase = continuarFrase(textoPropio);
    // El punto es una tecla que todos ven apretar; la marca oculta no
    const primera = marca === MARCA_PUNTO ? inicio : inicio + 1;
    const teclas = texto.length - primera;
    const limite = cerrada ? finDeOracion(frase, cierre - primera + 1) : frase.length;

    return {
        activo: true,
        cerrada,
        visible: textoPropio + frase.slice(0, Math.min(teclas, limite)),
        respuesta: oculto.charAt(0).toUpperCase() + oculto.slice(1),
        falta: Math.max(0, limite - teclas), // Teclas para terminar la frase
    };
}

// Cierra la respuesta y termina la frase, para que nunca quede a medias
function completarPeticion(texto, marca = MARCA_PUNTO) {
    const { activo, cerrada } = leerPeticion(texto, marca);
    if (!activo) return texto;
    const cerrado = cerrada ? texto : texto + marca;
    return cerrado + "x".repeat(leerPeticion(cerrado, marca).falta);
}

function elegirEvasiva(anterior, azar = Math.random) {
    const opciones = EVASIVAS.filter((frase) => frase !== anterior);
    return opciones[Math.floor(azar() * opciones.length)];
}

// En el navegador quedan como funciones globales; en Node se exportan para las pruebas
if (typeof module !== "undefined") {
    module.exports = { leerPeticion, completarPeticion, elegirEvasiva, EVASIVAS, MARCA_OCULTA };
}
