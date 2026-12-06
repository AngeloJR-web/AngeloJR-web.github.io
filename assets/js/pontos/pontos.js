// Desenha milhares de pontos num canvas com WebGL. Cada desenho (o rosto, um print ou as estrelas)
// guarda onde cada ponto deve ficar, com a cor e o tamanho dele; a física leva os pontos de um desenho ao outro.
import { amostrar } from './amostra.js';
import { criarEstado, avancar } from './fisica.js';
import { COR_ROSTO, REALCE_TELA, ESTRELA_MAX } from './cores.js';

const VERTICES = `
attribute vec2 a_pos;
attribute vec4 a_de;
attribute vec4 a_para;
attribute float a_fase;
attribute float a_atraso;
uniform vec2 u_tela;
uniform float u_t;
uniform float u_dpr;
uniform float u_tempo;
uniform vec2 u_estrelas;
uniform float u_entrada;
varying vec3 v_cor;
void main() {
  // Cada ponto troca de cor e tamanho no seu tempo, junto com o movimento (o mesmo atraso da física).
  float a = a_atraso * 0.45;
  float ti = smoothstep(a, a + 0.55, u_t);
  vec4 m = mix(a_de, a_para, ti);
  // Na entrada, cada ponto cresce no seu tempo e sobe 16 px até o lugar; fora dela, u_entrada fica em 1.
  float te = smoothstep(a, a + 0.55, u_entrada);
  m.w *= te;
  float deriva = mix(u_estrelas.x, u_estrelas.y, ti) * 18.0;
  vec2 p = a_pos + deriva * vec2(sin(u_tempo * 0.07 + a_fase), cos(u_tempo * 0.05 + a_fase * 1.3)) + vec2(0.0, 16.0 * (1.0 - te));
  vec2 c = p / u_tela * 2.0 - 1.0;
  gl_Position = m.w < 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(c.x, -c.y, 0.0, 1.0);
  gl_PointSize = m.w * u_dpr;
  v_cor = m.rgb;
}`;

const FRAGMENTOS = `
precision mediump float;
uniform float u_alfa;
varying vec3 v_cor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = (1.0 - smoothstep(0.05, 0.5, d)) * u_alfa;
  gl_FragColor = vec4(v_cor * a, a);
}`;

// Para cada um dos n pontos, qual ponto da amostra (de m) ele usa. Com menos pontos na amostra,
// os repetidos ficam invisíveis; com mais, a amostra é lida em saltos iguais, sem perder a ordem.
export function distribuir(m, n) {
  const indice = new Int32Array(n);
  const visivel = new Uint8Array(n);
  for (let i = 0, anterior = -1; i < n; i++) {
    const j = Math.floor(i * m / n);
    indice[i] = j;
    visivel[i] = j === anterior ? 0 : 1;
    anterior = j;
  }
  return { indice, visivel };
}

// Atraso de cada ponto na ordem das amostras, que são lidas linha a linha: as trocas viram varreduras
// de cima para baixo. Um pouco de sorte deixa a frente da varredura menos reta.
export function atrasoPorOrdem(n, sorteio = Math.random) {
  const atraso = new Float32Array(n);
  for (let i = 0; i < n; i++) atraso[i] = (i / n) * 0.96 + sorteio() * 0.04;
  return atraso;
}

function montarPrograma(gl) {
  const compilar = (tipo, fonte) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = compilar(gl.VERTEX_SHADER, VERTICES);
  const fs = compilar(gl.FRAGMENT_SHADER, FRAGMENTOS);
  if (!vs || !fs) return null;
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

export function criarPontos(canvas, { maximo, parado = false }) {
  let gl = null;
  try {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false });
  } catch {
    gl = null;
  }
  if (!gl) return null;
  const programa = montarPrograma(gl);
  if (!programa) return null;
  gl.useProgram(programa);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(5 / 255, 6 / 255, 7 / 255, 1);

  const atributo = nome => gl.getAttribLocation(programa, nome);
  const uniforme = nome => gl.getUniformLocation(programa, nome);
  const loc = { pos: atributo('a_pos'), de: atributo('a_de'), para: atributo('a_para'), fase: atributo('a_fase'), atraso: atributo('a_atraso') };
  const uni = { tela: uniforme('u_tela'), t: uniforme('u_t'), dpr: uniforme('u_dpr'), tempo: uniforme('u_tempo'), estrelas: uniforme('u_estrelas'), alfa: uniforme('u_alfa'), entrada: uniforme('u_entrada') };

  const grande = maximo > 8000;
  const GRADE = grande ? { rosto: [280, 350], tela: [230, 144] } : { rosto: [160, 200], tela: [120, 75] };
  const TAMANHO_TELA = grande ? 3.5 : 5.1;
  const n = maximo;

  let L = 1;
  let A = 1;
  let dpr = 1;
  const medir = () => {
    L = Math.max(1, canvas.clientWidth || innerWidth);
    A = Math.max(1, canvas.clientHeight || innerHeight);
    dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(L * dpr);
    const h = Math.round(A * dpr);
    // Regravar o tamanho apaga o canvas, então só regrava quando ele muda.
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    gl.viewport(0, 0, w, h);
  };
  medir();

  const estado = criarEstado(n, { largura: L, altura: A });
  estado.atraso.set(atrasoPorOrdem(n));
  const bufPos = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
  gl.bufferData(gl.ARRAY_BUFFER, estado.pos, gl.DYNAMIC_DRAW);
  const bufFase = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufFase);
  gl.bufferData(gl.ARRAY_BUFFER, estado.fase, gl.STATIC_DRAW);
  const bufAtraso = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufAtraso);
  gl.bufferData(gl.ARRAY_BUFFER, estado.atraso, gl.STATIC_DRAW);

  // id → { estrelas, u, v, aspecto, caixa, alvo, buffer }
  const desenhos = new Map();
  let dormindo = false;
  let parAnterior = '';
  let tempoCongelado = 0;

  function guardar(id, d, atributos) {
    d.buffer = desenhos.get(id)?.buffer ?? gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, d.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, atributos, gl.STATIC_DRAW);
    desenhos.set(id, d);
    dormindo = false;
  }

  function calcularAlvo(d) {
    if (d.estrelas) {
      for (let i = 0; i < n; i++) {
        d.alvo[2 * i] = d.u[i] * L;
        d.alvo[2 * i + 1] = d.v[i] * A;
      }
      return;
    }
    const { cx, cy, w } = d.caixa;
    const h = w * d.aspecto;
    for (let i = 0; i < n; i++) {
      d.alvo[2 * i] = cx - w / 2 + d.u[i] * w;
      d.alvo[2 * i + 1] = cy - h / 2 + d.v[i] * h;
    }
  }

  function desenharImagem(id, imagem, caixa, modo) {
    const [cols, lins] = GRADE[modo];
    const c = document.createElement('canvas');
    c.width = cols;
    c.height = lins;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imagem, 0, 0, cols, lins);
    const rosto = modo === 'rosto';
    const a = amostrar(ctx.getImageData(0, 0, cols, lins).data, cols, lins, rosto ? { minimo: 0.07, densidade: true } : { minimo: 0.04 });
    if (!a.n) return false;

    const { indice, visivel } = distribuir(a.n, n);
    const u = new Float32Array(n);
    const v = new Float32Array(n);
    const atributos = new Float32Array(4 * n);
    for (let i = 0; i < n; i++) {
      const j = indice[i];
      u[i] = a.u[j];
      v[i] = a.v[j];
      const k = 4 * i;
      if (rosto) {
        const brilho = 0.45 + 0.55 * a.luz[j];
        atributos[k] = COR_ROSTO[0] * brilho;
        atributos[k + 1] = COR_ROSTO[1] * brilho;
        atributos[k + 2] = COR_ROSTO[2] * brilho;
        atributos[k + 3] = visivel[i] ? 1.1 + 1.8 * a.luz[j] : 0;
      } else {
        atributos[k] = Math.min(1, a.cor[3 * j] * REALCE_TELA);
        atributos[k + 1] = Math.min(1, a.cor[3 * j + 1] * REALCE_TELA);
        atributos[k + 2] = Math.min(1, a.cor[3 * j + 2] * REALCE_TELA);
        atributos[k + 3] = visivel[i] ? TAMANHO_TELA : 0;
      }
    }
    const largura = imagem.naturalWidth || imagem.width;
    const altura = imagem.naturalHeight || imagem.height;
    const d = { estrelas: false, u, v, aspecto: altura / largura, caixa, alvo: new Float32Array(2 * n) };
    calcularAlvo(d);
    guardar(id, d, atributos);
    return true;
  }

  function desenharEstrelas(id) {
    const u = new Float32Array(n);
    const v = new Float32Array(n);
    const atributos = new Float32Array(4 * n);
    for (let i = 0; i < n; i++) {
      u[i] = -0.1 + Math.random() * 1.2;
      v[i] = -0.1 + Math.random() * 1.2;
      const brilho = 0.6 + 0.4 * Math.random();
      atributos.set([ESTRELA_MAX[0] * brilho, ESTRELA_MAX[1] * brilho, ESTRELA_MAX[2] * brilho, 0.8 + Math.random()], 4 * i);
    }
    const d = { estrelas: true, u, v, alvo: new Float32Array(2 * n) };
    calcularAlvo(d);
    guardar(id, d, atributos);
  }

  // Põe os pontos parados no lugar de um desenho, para a entrada dele começar dali.
  function colocar(id) {
    const d = desenhos.get(id);
    if (!d) return;
    estado.pos.set(d.alvo);
    estado.vel.fill(0);
    dormindo = false;
  }

  // Leva um desenho já amostrado para outra caixa, sem ler a imagem de novo.
  function posicionar(id, caixa) {
    const d = desenhos.get(id);
    if (!d) return;
    if (caixa) d.caixa = caixa;
    calcularAlvo(d);
    dormindo = false;
  }

  function redimensionar() {
    medir();
    for (const d of desenhos.values()) if (d.estrelas) calcularAlvo(d);
    dormindo = false;
  }

  function ligar(local, buffer, tamanho) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(local);
    gl.vertexAttribPointer(local, tamanho, gl.FLOAT, false, 0, 0);
  }

  function velocidadeMedia() {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Math.hypot(estado.vel[2 * i], estado.vel[2 * i + 1]);
    return soma / n;
  }

  // Um quadro. Se um dos desenhos ainda não existe, usa o outro; sem nenhum, só limpa a tela.
  // `alfa` apaga todos os pontos juntos (por exemplo, sob o print nítido), e `entrada` (de 0 a 1)
  // faz os pontos aparecerem de cima para baixo, qualquer que seja o desenho.
  function quadro({ de, para, mistura, alfa = 1, entrada = 1 }, mouse = null, tempo = 0) {
    if (gl.isContextLost()) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    let a = desenhos.get(de);
    let b = desenhos.get(para);
    if (!a && !b) return;
    a ??= b;
    b ??= a;
    let t = a === b ? 0 : mistura;

    const par = `${de}:${para}:${a === b}`;
    if (par !== parAnterior) {
      dormindo = false;
      parAnterior = par;
      tempoCongelado = tempo;
    }
    const soEstrelas = a === b && a.estrelas;

    let mudou = true;
    if (parado) {
      const alvo = t >= 0.5 ? b : a;
      estado.pos.set(alvo.alvo);
      estado.vel.fill(0);
      t = t >= 0.5 ? 1 : 0;
      tempo = 0;
    } else if (!dormindo) {
      // Nas estrelas o tempo da física fica parado, para os pontos sossegarem e a física poder dormir.
      avancar(estado, { de: a.alvo, para: b.alvo, mistura: t, mouse, tempo: soEstrelas ? tempoCongelado : tempo });
      if (soEstrelas && velocidadeMedia() < 0.01) dormindo = true;
    } else {
      mudou = false; // física dormindo: as posições na placa de vídeo já estão certas
    }

    if (mudou) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, estado.pos);
    }
    ligar(loc.pos, bufPos, 2);
    ligar(loc.de, a.buffer, 4);
    ligar(loc.para, b.buffer, 4);
    ligar(loc.fase, bufFase, 1);
    ligar(loc.atraso, bufAtraso, 1);
    gl.uniform1f(uni.alfa, alfa);
    gl.uniform1f(uni.entrada, entrada);
    gl.uniform2f(uni.tela, L, A);
    gl.uniform1f(uni.t, t);
    gl.uniform1f(uni.dpr, dpr);
    gl.uniform1f(uni.tempo, tempo);
    gl.uniform2f(uni.estrelas, a.estrelas ? 1 : 0, b.estrelas ? 1 : 0);
    gl.drawArrays(gl.POINTS, 0, n);
  }

  return {
    desenharImagem,
    desenharEstrelas,
    colocar,
    posicionar,
    quadro,
    redimensionar,
    n,
    get dormindo() { return dormindo; },
  };
}
