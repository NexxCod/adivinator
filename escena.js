// Telón de terciopelo y esfera, dibujados con WebGL.
//
// La esfera se mueve sola hacia el espacio #esfera de la página, así que el
// diseño (teclado abierto, revelación, celular acostado) se decide en el CSS.
//
//   escena.pulso()        destello breve, uno por cada tecla
//   escena.energia(0..1)  qué tan agitada está la niebla
//   escena.claro(0..1)    abre la niebla para leer la respuesta
//   escena.calma(si)      dibuja menos, para que el teclado responda al instante

const escena = (() => {
    const VERTICES = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

    const PIXELES = `
precision highp float;
uniform vec2 uRes, uC;
uniform float uDpr, uT, uR, uEnergia, uPulso, uClaro;

const vec3 CELESTE = vec3(.56, .80, .91);
const vec3 MALVA = vec3(.50, .19, .47);
const vec3 HONDO = vec3(.085, .055, .150);

float azar(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}
float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(azar(i), azar(i + vec2(1., 0.)), f.x),
               mix(azar(i + vec2(0., 1.)), azar(i + vec2(1., 1.)), f.x), f.y);
}
float nubes(vec2 p) {
    float s = 0., a = .5;
    for (int i = 0; i < 4; i++) {
        s += a * ruido(p);
        p = mat2(1.6, 1.2, -1.2, 1.6) * p;
        a *= .5;
    }
    return s;
}

// Terciopelo en pliegues verticales, iluminado solo por la esfera
vec3 telon(vec2 q, vec2 v, float d) {
    float fase = q.x / 8.5 + 1.5 * sin(q.x / 41. + .7) + .8 * sin(q.x / 97.) + .35 * sin(q.y / 170. + q.x / 60.);
    float alto = .5 + .5 * sin(fase);
    alto = alto * alto * (3. - 2. * alto);
    vec3 normal = normalize(vec3(-cos(fase) * .75, 0., 1.));
    vec3 luz = normalize(vec3(-v, uR * .95));
    float difusa = max(dot(normal, luz), 0.);
    float cerca = 1. / (1. + pow(d / (uR * 2.1), 2.6));
    float fuerza = .62 + .30 * uEnergia + .22 * uPulso + .38 * uClaro;
    vec3 base = mix(vec3(.115, .028, .070), vec3(.355, .100, .195), alto);
    vec3 col = base * (.24 + 1.45 * difusa * cerca * fuerza);
    // Rayos finos del logo, solo al revelar
    float ang = atan(v.y, v.x);
    float rayo = smoothstep(.975, 1., cos(ang * 40.));
    float largo = 1.42 + .34 * ruido(vec2(floor(ang * 40. / 6.2832 + .5) * 3.7, 1.));
    float dn = d / uR;
    rayo *= smoothstep(1.16, 1.24, dn) * (1. - smoothstep(largo - .3, largo, dn));
    return col + CELESTE * rayo * uClaro * .30;
}

vec3 esfera(vec2 p, float dn) {
    float z = sqrt(max(0., 1. - dn * dn));
    // El vidrio agranda el centro y comprime los bordes
    vec2 m = p * (1.45 - .75 * z);
    float giro = uT * .35 + (1. - dn) * 1.6 * uEnergia;
    m = mat2(cos(giro), -sin(giro), sin(giro), cos(giro)) * m;
    vec2 w = vec2(nubes(m * 1.7 + vec2(0., uT * .5)), nubes(m * 1.7 + vec2(5.2, -uT * .4)));
    float n = nubes(m * 1.9 + w * 2.3 + uT * .2);
    float niebla = smoothstep(.34, .72, n + .06 * uEnergia);

    float altura = smoothstep(-.85, .85, p.y + (w.x - .5) * .7);
    vec3 tinte = mix(CELESTE, MALVA, altura);
    vec3 col = mix(HONDO, tinte, niebla * .92);
    col += tinte * pow(niebla, 4.) * (.16 + .20 * uEnergia);
    col = mix(col, HONDO * .85, uClaro * .90 * (1. - smoothstep(.55, 1., dn)));

    // Estrella de cuatro puntas del logo
    float tam = (.30 + .10 * uPulso) * (1. + 1.6 * uClaro);
    vec2 e = abs(p) / tam;
    float s = pow(e.x + .0001, .58) + pow(e.y + .0001, .58);
    float visible = (1. - uClaro) * (1. - .75 * uEnergia);
    col += CELESTE * exp(-dn * 4.5) * (.40 + .5 * uPulso) * visible;
    col = mix(col, vec3(1., .985, .96), (1. - smoothstep(.86, 1., s)) * visible);

    // Borde de vidrio, luz que se junta abajo y reflejo arriba
    vec3 aro = mix(CELESTE * 1.1, vec3(.72, .42, .72), smoothstep(-.7, .8, p.y));
    col = mix(col, aro, pow(1. - z, 2.4) * .85);
    float abajo = smoothstep(.62, .92, length(p - vec2(-.10, -.16)));
    col += vec3(.85, .62, .78) * abajo * smoothstep(.1, .9, dot(p, vec2(.5, .85))) * .24;
    vec2 r = mat2(.80, .60, -.60, .80) * (p - vec2(-.42, -.56));
    col += vec3(1.) * (1. - smoothstep(.55, 1., length(r / vec2(.24, .11)))) * .80 * (1. - .85 * uClaro);
    vec2 r2 = p - vec2(-.68, -.22);
    col += vec3(1.) * (1. - smoothstep(.3, 1., length(r2 / vec2(.045, .06)))) * .55;
    return col;
}

void main() {
    vec2 q = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
    vec2 v = q - uC;
    float d = length(v), dn = d / uR;
    vec3 col = telon(q, v, d);
    float halo = exp(-max(dn - 1., 0.) * 3.4);
    col += mix(CELESTE, vec3(.62, .40, .62), smoothstep(-1.2, 1.2, v.y / uR))
         * halo * (.17 + .12 * uEnergia + .16 * uPulso + .14 * uClaro);
    if (dn < 1.03) {
        float borde = 1.2 / (uR * uDpr);
        col = mix(col, esfera(v / uR, min(dn, 1.)), 1. - smoothstep(1. - borde, 1. + borde, dn));
    }
    col += (azar(gl_FragCoord.xy) - .5) / 80.; // Grano, para que los degradados no se escalonen
    gl_FragColor = vec4(col, 1.);
}`;

    const lienzo = document.getElementById("escena");
    const espacio = document.getElementById("esfera");
    const quieto = matchMedia("(prefers-reduced-motion: reduce)");
    const actual = { x: 0, y: 0, r: 0, energia: 0, claro: 0, pulso: 0, t: 40 };
    const meta = { energia: 0, claro: 0, calma: false };
    let gl, u, calidad = Math.min(devicePixelRatio || 1, 1.5);

    function rendirse() {
        gl = null;
        document.body.classList.add("sin-webgl");
    }

    function preparar() {
        gl = lienzo.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
        if (!gl) return rendirse();
        const programa = gl.createProgram();
        for (const [tipo, fuente] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, PIXELES]]) {
            const s = gl.createShader(tipo);
            gl.shaderSource(s, fuente);
            gl.compileShader(s);
            gl.attachShader(programa, s);
        }
        gl.linkProgram(programa);
        if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return rendirse();
        gl.useProgram(programa);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.bindAttribLocation(programa, 0, "p");
        gl.vertexAttribPointer(gl.getAttribLocation(programa, "p"), 2, gl.FLOAT, false, 0, 0);
        u = {};
        for (const n of ["uRes", "uC", "uDpr", "uT", "uR", "uEnergia", "uPulso", "uClaro"]) {
            u[n] = gl.getUniformLocation(programa, n);
        }
    }

    lienzo.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        rendirse();
    });

    // Dónde y de qué tamaño debe quedar la esfera
    function destino() {
        const c = espacio.getBoundingClientRect();
        const holgura = meta.claro || meta.energia > 0.5 ? 0.97 : 0.8; // Aire para el halo
        const r = Math.min(Math.min(c.width, c.height) / 2 * holgura, 190);
        return { x: c.left + c.width / 2, y: c.top + c.height / 2, r };
    }

    let antes = 0, lentos = 0, radioPuesto = 0;
    function cuadro(ahora) {
        requestAnimationFrame(cuadro);
        const dt = Math.min((ahora - antes) / 1000, 0.1);
        const enReposo = !meta.energia && !meta.claro && actual.pulso < 0.02 && actual.energia < 0.02;
        // Escribiendo bastan unos 20 cuadros por segundo; en reposo, 30
        const minimo = meta.calma ? 0.048 : enReposo ? 0.03 : 0;
        if (dt < minimo) return;
        antes = ahora;

        const m = destino();
        const seguir = (v, a, ritmo) => a + (v - a) * (quieto.matches ? 1 : 1 - Math.exp(-dt * ritmo));
        if (!actual.r) Object.assign(actual, m);
        actual.x = seguir(m.x, actual.x, 7);
        actual.y = seguir(m.y, actual.y, 7);
        actual.r = seguir(m.r, actual.r, 6);
        actual.energia = seguir(meta.energia, actual.energia, 2.2);
        actual.claro = seguir(meta.claro, actual.claro, 2.6);
        actual.pulso *= Math.exp(-dt * 5);
        actual.t += dt * (quieto.matches ? 0.02 : 0.16 + 1.5 * actual.energia + 0.25 * actual.pulso);

        if (Math.abs(m.r - radioPuesto) > 0.5) {
            radioPuesto = m.r;
            espacio.style.setProperty("--radio", m.r + "px");
        }
        if (!gl) return;

        // Si el teléfono no da abasto, bajar la resolución antes que la fluidez
        if (!minimo) lentos = dt > 0.028 ? lentos + 1 : Math.max(0, lentos - 1);
        if (lentos > 24 && calidad > 0.7) {
            calidad *= 0.8;
            lentos = 0;
        }

        const nitidez = meta.calma ? Math.min(calidad, 0.8) : calidad;
        const ancho = Math.round(lienzo.clientWidth * nitidez), alto = Math.round(lienzo.clientHeight * nitidez);
        if (lienzo.width !== ancho || lienzo.height !== alto) {
            lienzo.width = ancho;
            lienzo.height = alto;
            gl.viewport(0, 0, ancho, alto);
        }
        const flota = quieto.matches ? 0 : Math.sin(ahora / 1700) * 4 * (1 - actual.claro);
        gl.uniform2f(u.uRes, ancho, alto);
        gl.uniform2f(u.uC, actual.x, actual.y + flota);
        gl.uniform1f(u.uDpr, nitidez);
        gl.uniform1f(u.uT, actual.t);
        gl.uniform1f(u.uR, Math.max(actual.r, 1));
        gl.uniform1f(u.uEnergia, actual.energia);
        gl.uniform1f(u.uPulso, actual.pulso);
        gl.uniform1f(u.uClaro, actual.claro);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    preparar();
    requestAnimationFrame(cuadro);

    return {
        pulso() { actual.pulso = Math.min(1, actual.pulso + 0.6); },
        energia(v) { meta.energia = v; },
        claro(v) { meta.claro = v; },
        calma(v) { meta.calma = v; },
    };
})();
