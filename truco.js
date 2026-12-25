// Lógica del truco, sin tocar la página.
//
// El campo de petición guarda siempre lo que se tecleó de verdad, por ejemplo
// ".Rojo.asdf". Lo que ve el público y la respuesta oculta se calculan desde
// ese texto, así que da lo mismo cómo escriba cada teclado (predictivo,
// autocorrector, borrado o cursor en medio).
//
//   primer punto   -> empieza la respuesta oculta
//   segundo punto  -> la cierra; lo que siga solo completa la frase

const ORACION = "Por favor responde esta pregunta importante.";
// Se usa solo si la respuesta oculta es más larga que la primera oración
const ORACION_EXTRA = " Confío en ti y en todo lo que solo tú puedes ver.";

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
    const frase = ORACION + ORACION_EXTRA;
    if (frase.toLowerCase().startsWith(textoPropio.toLowerCase())) {
        return frase.slice(textoPropio.length);
    }
    let union = ", ";
    if (/\s$/.test(textoPropio)) union = "";
    else if (textoPropio.endsWith(",")) union = " ";
    return union + frase[0].toLowerCase() + frase.slice(1);
}

function leerPeticion(texto) {
    const inicio = texto.indexOf(".");
    if (inicio === -1) return { activo: false, visible: texto, respuesta: "" };

    const cierre = texto.indexOf(".", inicio + 1);
    const cerrada = cierre !== -1;
    const oculto = texto.slice(inicio + 1, cerrada ? cierre : undefined).trim();

    const textoPropio = texto.slice(0, inicio);
    const frase = continuarFrase(textoPropio);
    const teclas = texto.length - inicio; // incluye el punto

    // Con la respuesta cerrada, la frase se detiene en el primer final de
    // oración que alcance a taparla completa.
    let limite = frase.length;
    if (cerrada) {
        const finOracion = frase.length - ORACION_EXTRA.length;
        if (cierre - inicio < finOracion) limite = finOracion;
    }

    return {
        activo: true,
        visible: textoPropio + frase.slice(0, Math.min(teclas, limite)),
        respuesta: oculto.charAt(0).toUpperCase() + oculto.slice(1),
    };
}

function elegirEvasiva(anterior, azar = Math.random) {
    const opciones = EVASIVAS.filter((frase) => frase !== anterior);
    return opciones[Math.floor(azar() * opciones.length)];
}

// En el navegador quedan como funciones globales; en Node se exportan para las pruebas
if (typeof module !== "undefined") {
    module.exports = { leerPeticion, elegirEvasiva, EVASIVAS };
}
