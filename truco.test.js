// Pruebas de la lógica del truco. Se corren con: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { leerPeticion, completarPeticion, elegirEvasiva, EVASIVAS, MARCA_OCULTA } = require("./truco.js");

const FRASE = "Por favor responde esta pregunta importante.";

test("sin punto, el texto se ve tal cual y no hay respuesta oculta", () => {
    const r = leerPeticion("Hola Adivinator");
    assert.equal(r.activo, false);
    assert.equal(r.visible, "Hola Adivinator");
    assert.equal(r.respuesta, "");
});

test("cada tecla después del punto muestra una letra de la frase", () => {
    assert.equal(leerPeticion(".").visible, "P");
    assert.equal(leerPeticion(".Rojo").visible, "Por f");
});

test("lo escrito después del punto es la respuesta", () => {
    assert.equal(leerPeticion(".Rojo").respuesta, "Rojo");
});

test("el segundo punto cierra la respuesta y la frase se sigue completando", () => {
    const r = leerPeticion(".Rojo.asdfgh");
    assert.equal(r.respuesta, "Rojo");
    assert.equal(r.visible, FRASE.slice(0, 12));
});

test("con la respuesta cerrada, la frase se detiene al terminar la oración", () => {
    assert.equal(leerPeticion(".Rojo." + "x".repeat(200)).visible, FRASE);
});

test("una respuesta más larga que la oración no se pierde ni se muestra", () => {
    const larga = "Tienes puesta una polera azul y unos jeans negros hoy";
    const r = leerPeticion("." + larga + "." + "x".repeat(200));
    assert.equal(r.respuesta, larga);
    assert.ok(r.visible.startsWith(FRASE + " "));
    assert.ok(r.visible.endsWith("."));
    assert.ok(!r.visible.includes("polera"));
});

test("si ya había texto propio, la frase continúa después de él", () => {
    const relleno = ".Rojo." + "x".repeat(200);
    const resto = "por favor responde esta pregunta importante.";
    assert.equal(leerPeticion("Adivinator" + relleno).visible, "Adivinator, " + resto);
    assert.equal(leerPeticion("Adivinator," + relleno).visible, "Adivinator, " + resto);
    assert.equal(leerPeticion("Adivinator " + relleno).visible, "Adivinator " + resto);
});

test("si el texto propio es el comienzo de la frase, se completa desde ahí", () => {
    assert.equal(leerPeticion("por fav.Rojo." + "x".repeat(200)).visible, "por favor responde esta pregunta importante.");
});

test("la respuesta sale sin espacios sobrantes y con mayúscula inicial", () => {
    assert.equal(leerPeticion(". una polera azul .").respuesta, "Una polera azul");
});

/* Pantallas táctiles: la marca es invisible y no la escribe el usuario */

const M = MARCA_OCULTA;

test("la marca oculta no muestra nada por sí sola", () => {
    assert.equal(leerPeticion(M, M).visible, "");
    assert.equal(leerPeticion(M + "R", M).visible, "P");
    assert.equal(leerPeticion(M + "Rojo", M).visible, "Por ");
});

test("con la marca oculta, los puntos son parte de la respuesta", () => {
    const larga = "Estás pensando en la playa. Quieres ir con el Dr. Pérez, son $3.500.";
    assert.equal(leerPeticion(M + larga + M + "asdf", M).respuesta, larga);
});

test("con la marca oculta, un punto común no activa el truco", () => {
    const r = leerPeticion("Hola. Dime la verdad", M);
    assert.equal(r.activo, false);
    assert.equal(r.visible, "Hola. Dime la verdad");
});

test("la frase alcanza para respuestas de más de 200 letras", () => {
    for (let n = 1; n <= 240; n++) {
        assert.equal(leerPeticion(M + "a".repeat(n), M).visible.length, n);
    }
});

test("al cerrar, la frase termina en la oración que está en curso", () => {
    const r = leerPeticion(M + "a".repeat(60) + M + "x".repeat(300), M);
    assert.ok(r.visible.endsWith("solo tú puedes ver."), r.visible);
});

test("completar termina la frase sin cambiar la respuesta", () => {
    for (const [texto, marca] of [[M + "Rojo", M], [M + "Rojo " + M + "as", M], [".Rojo", "."], [".Rojo.a", "."]]) {
        const r = leerPeticion(completarPeticion(texto, marca), marca);
        assert.equal(r.visible, FRASE);
        assert.equal(r.respuesta, "Rojo");
    }
    assert.equal(completarPeticion("Hola", M), "Hola");
});

test("la evasiva nunca repite la anterior", () => {
    for (const anterior of EVASIVAS) {
        for (const azar of [0, 0.25, 0.5, 0.75, 0.999]) {
            const nueva = elegirEvasiva(anterior, () => azar);
            assert.ok(EVASIVAS.includes(nueva));
            assert.notEqual(nueva, anterior);
        }
    }
});
