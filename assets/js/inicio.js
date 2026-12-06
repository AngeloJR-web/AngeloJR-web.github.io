// Página inicial: o rosto em pontos na abertura e, ao rolar, os mesmos pontos montando o print de cada app.
import { criarPontos } from './pontos/pontos.js';
import { etapa, caixas, progressoDaRolagem, rolagemPara, trocarFaltantes } from './pontos/etapas.js';
import { criarLaco } from './laco.js';
import { mascara, entradaDoRosto } from './varredura.js';
import { revelarAoRolar } from './revelar.js';
import { iniciarFormulario } from './formulario.js';

const raiz = document.documentElement;
const parametros = new URLSearchParams(location.search);
const reduzirMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

const canvas = document.querySelector('.pontos');
const secao = document.getElementById('projetos');
const etapas = [...secao.querySelectorAll('.etapa')];
const textos = etapas.map(e => e.querySelector('.etapa__texto'));
const telas = etapas.map(e => e.querySelector('.etapa__tela'));
const contador = secao.querySelector('.projetos__contador');
const numeroDoContador = secao.querySelector('.projetos__atual');
const linha = document.querySelector('.varredura');
const TOTAL = etapas.length;
const ESTRELAS = TOTAL + 1; // desenhos: 0 é o rosto, de 1 a 5 os apps, 6 as estrelas
const DURACAO_ENTRADA = 2800; // ms
const PASSO = 1000 / 60;

let animado = false;
const laco = criarLaco(quadro);

// Volta ao layout sem pontos e desfaz o que o laço escreveu nas etapas, para nada ficar invisível.
function semPontos() {
  animado = false;
  laco.parar();
  raiz.classList.remove('com-pontos', 'rosto-parado');
  raiz.classList.add('sem-pontos');
  for (const el of [...textos, ...telas]) {
    el.style.removeProperty('opacity');
    el.style.removeProperty('--desvio');
    el.style.removeProperty('--meio');
    el.style.removeProperty('mask-image');
    el.style.removeProperty('-webkit-mask-image');
    el.classList.remove('ativo');
  }
}

let pontos = null;
if (!parametros.has('sem-webgl')) {
  if (reduzirMovimento) raiz.classList.add('rosto-parado');
  pontos = criarPontos(canvas, { maximo: innerWidth < 700 ? 8000 : 25000, parado: reduzirMovimento });
}
if (!pontos) semPontos();
else if (reduzirMovimento) raiz.classList.add('sem-pontos');
animado = Boolean(pontos) && !reduzirMovimento;
const usaCanvas = () => animado || raiz.classList.contains('rosto-parado');

let largura = 1;
let altura = 1;
let caixa = caixas(innerWidth, innerHeight);
let alturaDaEtapa = 1;

function medir() {
  largura = canvas.clientWidth || innerWidth;
  altura = canvas.clientHeight || innerHeight;
  caixa = caixas(largura, altura);
  alturaDaEtapa = etapas[0].getBoundingClientRect().height || altura * 1.2;
  raiz.style.setProperty('--tela-cx', `${caixa.tela.cx}px`);
  raiz.style.setProperty('--tela-cy', `${caixa.tela.cy}px`);
  raiz.style.setProperty('--tela-w', `${caixa.tela.w}px`);
  for (const t of textos) t.style.setProperty('--meio', `${Math.round(t.offsetHeight / 2)}px`);
}

const topoDaSecao = () => secao.getBoundingClientRect().top + scrollY;
const progresso = () => progressoDaRolagem(scrollY, topoDaSecao(), alturaDaEtapa, altura);

function irPara(k, comportamento = 'instant') {
  scrollTo({ top: rolagemPara(k, 0.6, topoDaSecao(), alturaDaEtapa, altura), behavior: comportamento });
}

const lerHash = texto => {
  try {
    return decodeURIComponent(texto);
  } catch {
    return '';
  }
};
const etapaDoId = id => (id === 'projetos' ? 0 : etapas.findIndex(e => e.id === id));

/* ---------- Textos e prints de cada etapa ---------- */

const prontos = new Set();
const mostrados = { telas: telas.map(() => -1), textos: textos.map(() => -1), contador: -2 };

// O print nítido entra e sai por uma faixa que desce (varredura). Sem a amostra pronta, ele aparece direto.
function mostrarTela(k, e, ativo) {
  const tela = telas[k];
  let chave;
  if (prontos.has(k + 1)) {
    const revela = ativo ? e.revela : 0;
    const esconde = ativo ? e.esconde : 0;
    chave = `${revela.toFixed(3)}|${esconde.toFixed(3)}`;
    if (chave === mostrados.telas[k]) return;
    const visivel = revela > 0 && esconde < 1;
    tela.style.opacity = visivel ? '1' : '0';
    if (visivel) {
      const m = mascara(revela, esconde);
      tela.style.maskImage = m;
      tela.style.webkitMaskImage = m;
    }
  } else {
    const n = ativo ? Math.round(Math.max(e.nitida, e.texto) * 100) / 100 : 0;
    chave = `direto ${n}`;
    if (chave === mostrados.telas[k]) return;
    tela.style.opacity = n;
    tela.style.maskImage = 'none';
    tela.style.webkitMaskImage = 'none';
  }
  mostrados.telas[k] = chave;
}

function mostrar(e) {
  for (let k = 0; k < TOTAL; k++) {
    const ativo = k === e.atual;
    mostrarTela(k, e, ativo);
    const texto = ativo ? e.texto : 0;
    const t = Math.round(texto * 100) / 100;
    if (t !== mostrados.textos[k]) {
      textos[k].style.opacity = t;
      textos[k].style.setProperty('--desvio', `${Math.round((1 - t) * 24)}px`);
      textos[k].classList.toggle('ativo', t > 0.5);
      mostrados.textos[k] = t;
    }
  }
  if (e.atual !== mostrados.contador) {
    contador.classList.toggle('visivel', e.atual >= 0);
    if (e.atual >= 0) numeroDoContador.textContent = String(e.atual + 1).padStart(2, '0');
    mostrados.contador = e.atual;
  }
}

/* ---------- Laço ---------- */

let mouse = null;
let anterior = 0;
let acumulado = 0;
let tempo = 0;
let entrada = null; // { inicio } enquanto o rosto está nascendo na abertura
let linhaVisivel = false;

// A linha verde que desce sobre o rosto na entrada.
function mostrarLinha(ent) {
  if (!ent || ent.brilho <= 0) {
    if (linhaVisivel) linha.style.opacity = '0';
    linhaVisivel = false;
    return;
  }
  const { cx, cy, w } = caixa.rosto;
  const h = w * 1.25; // a foto é 480 × 600
  linha.style.width = `${Math.round(w * 1.1)}px`;
  linha.style.transform = `translate3d(${Math.round(cx - w * 0.55)}px, ${Math.round(cy - h / 2 + ent.linha * h)}px, 0)`;
  linha.style.opacity = String(ent.brilho);
  linhaVisivel = true;
}

function passo() {
  tempo += PASSO / 1000;
  const e = etapa(progresso(), TOTAL);
  // A entrada vai até o fim mesmo se a pessoa rolar antes; a linha só aparece enquanto o rosto está na tela.
  let surgir = 1;
  if (entrada) {
    const ent = entradaDoRosto((tempo - entrada.inicio) * 1000, DURACAO_ENTRADA);
    surgir = ent.mistura;
    mostrarLinha(e.de === 0 && e.para === 0 ? ent : null);
    if (ent.mistura >= 1) {
      entrada = null;
      mostrarLinha(null);
    }
  }
  // Sob o print nítido, os pontos se apagam; quando a faixa esconde o print, eles voltam.
  pontos.quadro({ ...trocarFaltantes(e, prontos, ESTRELAS), alfa: 1 - 0.9 * e.nitida, entrada: surgir }, mouse, tempo);
  mostrar(e);
}

// A física anda até 60 passos por segundo, também em telas de 120 Hz; depois de uma pausa, o passo não passa de 50 ms.
function quadro(agora) {
  acumulado += Math.min(50, agora - anterior);
  anterior = agora;
  if (acumulado < PASSO * 0.9) {
    mostrar(etapa(progresso(), TOTAL));
    return;
  }
  acumulado = Math.max(-PASSO, Math.min(acumulado - PASSO, PASSO));
  passo();
}

function iniciar() {
  if (laco.rodando || !animado || document.hidden) return;
  anterior = performance.now();
  acumulado = PASSO;
  laco.iniciar();
}
const parar = () => laco.parar();

/* ---------- Amostras: o rosto primeiro, depois as estrelas e os prints, um por vez ---------- */

const carregar = src => new Promise((ok, erro) => {
  const imagem = new Image();
  imagem.onload = () => ok(imagem);
  imagem.onerror = erro;
  imagem.src = src;
});
const esperarOcioso = () => new Promise(ok => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 1000 }) : setTimeout(ok, 60)));

async function amostrar() {
  try {
    const rosto = await carregar('assets/img/angelo.webp');
    pontos.desenharImagem(0, rosto, caixa.rosto, 'rosto');
    prontos.add(0);
  } catch {
    semPontos();
    return;
  }
  if (!animado) {
    pontos.quadro({ de: 0, para: 0, mistura: 0 });
    return;
  }
  // Abertura em varredura: os pontos já ficam no lugar do rosto e aparecem de cima para baixo, subindo um pouco.
  pontos.colocar(0);
  entrada = { inicio: tempo };
  pontos.desenharEstrelas(ESTRELAS);
  prontos.add(ESTRELAS);
  // Começa pelas etapas mais perto de onde a pessoa está.
  const aqui = Math.min(TOTAL - 1, Math.max(0, Math.floor(progresso())));
  const ordem = etapas.map((_, k) => k).sort((a, b) => Math.abs(a - aqui) - Math.abs(b - aqui));
  for (const k of ordem) {
    try {
      const imagem = await carregar(etapas[k].dataset.tela);
      await esperarOcioso();
      if (pontos.desenharImagem(k + 1, imagem, caixa.tela, 'tela')) prontos.add(k + 1);
    } catch {
      // Sem a imagem, a etapa mostra o print direto.
    }
  }
}

// O foco vai junto com a rolagem, para o Tab e o leitor de tela continuarem do destino.
function focar(el) {
  if (!el.matches('a[href], button, input, select, textarea, [tabindex]')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

/* ---------- Início ---------- */

if (pontos) {
  // Se a placa de vídeo perder o canvas (comum no celular em segundo plano), a página mostra a foto e os prints.
  canvas.addEventListener('webglcontextlost', semPontos);
  medir();
  // As fontes mudam a altura dos textos; mede de novo quando elas chegam.
  document.fonts?.ready.then(() => { if (animado) medir(); });

  if (animado) {
    // Links antigos para uma etapa (#fii-tracker) caem com ela já montada, também quando só o # muda.
    // Ao recarregar ou voltar, o navegador devolve a pessoa aonde ela estava, e o # do endereço não manda.
    const navegacao = performance.getEntriesByType?.('navigation')[0]?.type;
    const seguirEndereco = navegacao !== 'reload' && navegacao !== 'back_forward';
    const k = seguirEndereco ? etapaDoId(lerHash(location.hash.slice(1))) : -1;
    if (k >= 0) irPara(k);
    addEventListener('hashchange', () => {
      const etapaNova = etapaDoId(lerHash(location.hash.slice(1)));
      if (animado && etapaNova >= 0) irPara(etapaNova);
    });
    let mexeu = false;
    for (const tipo of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(tipo, () => { mexeu = true; }, { once: true, passive: true });
    // Fotos e fontes que chegam depois mudam a altura da página; refaz o pulo se a pessoa ainda não mexeu.
    const carregou = new Promise(ok => addEventListener('load', ok, { once: true }));
    Promise.all([carregou, document.fonts?.ready]).then(() => {
      if (animado && k >= 0 && !mexeu) irPara(k);
    });

    // Links internos rolam com suavidade; os de projetos param no meio da etapa, com o texto à mostra.
    // (Sem scroll-behavior no CSS: assim, abrir a página já com #sobre não atravessa o site inteiro.)
    document.addEventListener('click', evento => {
      if (!animado) return;
      const link = evento.target instanceof Element && evento.target.closest('a[href^="#"]');
      if (!link || link.classList.contains('pular') || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
      const id = lerHash(link.getAttribute('href').slice(1));
      const destino = etapaDoId(id);
      const alvo = document.getElementById(id);
      if (destino < 0 && !alvo) return;
      evento.preventDefault();
      history.pushState(null, '', `#${id}`);
      if (destino >= 0) {
        irPara(destino, 'smooth');
        focar(etapas[destino]);
      } else {
        alvo.scrollIntoView({ behavior: 'smooth' });
        focar(alvo);
      }
    });

    // Pelo teclado, o foco no link de uma etapa leva até ela, com o texto à mostra.
    secao.addEventListener('focusin', evento => {
      const destino = etapas.findIndex(e => e.contains(evento.target));
      if (animado && destino >= 0 && evento.target !== etapas[destino] && evento.target.matches(':focus-visible')) irPara(destino);
    });

    const tocar = (x, y) => { mouse = { x, y }; };
    addEventListener('pointermove', evento => tocar(evento.clientX, evento.clientY), { passive: true });
    addEventListener('pointerdown', evento => tocar(evento.clientX, evento.clientY), { passive: true });
    addEventListener('touchmove', evento => {
      const toque = evento.touches[0];
      if (toque) tocar(toque.clientX, toque.clientY);
    }, { passive: true });
    addEventListener('touchend', () => { mouse = null; }, { passive: true });
    addEventListener('touchcancel', () => { mouse = null; }, { passive: true });
    raiz.addEventListener('pointerleave', () => { mouse = null; });
    addEventListener('blur', () => { mouse = null; });

    document.addEventListener('visibilitychange', () => (document.hidden ? parar() : iniciar()));
    addEventListener('pagehide', parar);
    addEventListener('pageshow', iniciar);
    iniciar();
  }

  // No celular, a barra do navegador aparece e some ao rolar; o canvas (100lvh) não muda, então nada é refeito.
  let espera;
  addEventListener('resize', () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (!usaCanvas() || (canvas.clientWidth === largura && canvas.clientHeight === altura)) return;
      pontos.redimensionar();
      medir();
      pontos.posicionar(0, caixa.rosto);
      for (let k = 1; k <= TOTAL; k++) pontos.posicionar(k, caixa.tela);
      if (animado) passo();
      else pontos.quadro({ de: 0, para: 0, mistura: 0 });
    }, 200);
  });

  amostrar();

  // ?passos: avança quadros à mão, para conferir a página quando o navegador não anima.
  if (parametros.has('passos')) window.__avancar = n => { for (let i = 0; i < n; i++) passo(); };
}

// O script do <head> confere esta marca no load: sem ela, a página volta ao layout sem pontos.
raiz.classList.add('pronto');

// Partes que não podem esconder a página se falharem (por exemplo, quando o GSAP não carrega).
try {
  iniciarFormulario(document.querySelector('[data-form]'));
} catch (erro) {
  console.error(erro);
}
try {
  revelarAoRolar({ reduzirMovimento });
} catch (erro) {
  console.error(erro);
}
