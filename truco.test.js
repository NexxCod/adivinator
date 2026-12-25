// Pruebas de la lógica del truco. Se corren con: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { leerPeticion, elegirEvasiva, EVASIVAS } = require("./truco.js");

const FRASE = "Por favor responde esta pregunta importante.";

test("sin punto, el texto se ve tal cual y no hay respuesta oculta", () => {
    assert.deepEqual(leerPeticion("Hola Adivinator"), {
        activo: false, visible: "Hola Adivinator", respuesta: "",
    });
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

test("la evasiva nunca repite la anterior", () => {
    for (const anterior of EVASIVAS) {
        for (const azar of [0, 0.25, 0.5, 0.75, 0.999]) {
            const nueva = elegirEvasiva(anterior, () => azar);
            assert.ok(EVASIVAS.includes(nueva));
            assert.notEqual(nueva, anterior);
        }
    }
});
