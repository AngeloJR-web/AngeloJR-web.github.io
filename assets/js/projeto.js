// Página de projeto: o print principal se monta em pontos na abertura, e cada tela da grade abre ampliada.
import { criarPontos } from './pontos/pontos.js';
import { suave } from './pontos/fisica.js';
import { mascara } from './varredura.js';
import { revelarAoRolar } from './revelar.js';

const { gsap } = window;
const raiz = document.documentElement;
const parametros = new URLSearchParams(location.search);
const reduzirMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Tela ampliada ---------- */

const ampliada = document.getElementById('ampliada');
if (ampliada) {
  const imagem = ampliada.querySelector('.ampliada__imagem');
  const legenda = ampliada.querySelector('.ampliada__legenda');

  document.querySelector('.grade')?.addEventListener('click', evento => {
    const botao = evento.target instanceof Element && evento.target.closest('[data-ampliar]');
    if (!botao) return;
    imagem.src = botao.dataset.ampliar;
    imagem.alt = botao.dataset.legenda;
    legenda.textContent = botao.dataset.legenda;
    if (!gsap) {
      ampliada.showModal(); // sem o GSAP, abre sem animação
      return;
    }
    gsap.killTweensOf([ampliada, imagem]); // reabrir durante a saída não deixa o fechamento pendente
    ampliada.showModal();
    if (reduzirMovimento) {
      gsap.fromTo(ampliada, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      return;
    }
    gsap.timeline()
      .fromTo(ampliada, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0)
      .fromTo(imagem, { scale: 0.96 }, { scale: 1, duration: 0.3, ease: 'power2.out' }, 0);
  });

  // Ao fechar, o navegador devolve o foco ao cartão que abriu a tela.
  const fechar = () => {
    if (!gsap) {
      ampliada.close();
      return;
    }
    gsap.to(ampliada, {
      opacity: 0,
      duration: 0.2,
      onComplete: () => {
        ampliada.close();
        gsap.set(ampliada, { clearProps: 'opacity' });
      },
    });
  };
  ampliada.querySelector('.ampliada__fechar').addEventListener('click', fechar);
  ampliada.addEventListener('cancel', evento => {
    evento.preventDefault();
    fechar();
  });
  // Clique fora da imagem (no fundo do próprio diálogo) fecha.
  ampliada.addEventListener('click', evento => {
    if (evento.target === ampliada) fechar();
  });
}

/* ---------- Revelar ao rolar ---------- */

// Se falhar (por exemplo, sem o GSAP), a página segue sem as animações ao rolar.
try {
  const cartoes = [...document.querySelectorAll('.grade__item')].slice(1);
  revelarAoRolar({ cartoes: cartoes.filter(el => el.getBoundingClientRect().top >= innerHeight), reduzirMovimento });
} catch (erro) {
  console.error(erro);
}

/* ---------- Abertura: o primeiro print se monta em pontos ---------- */

const MONTAGEM = 1600; // ms para os pontos irem do espalhado ao print, de cima para baixo
const REVELAR = 700; // ms da faixa que revela o print nítido por cima dos pontos
const canvas = document.querySelector('.grade__item .pontos');
const print = canvas?.parentElement.querySelector('.grade__cartao img');

function semPontos() {
  raiz.classList.remove('com-pontos');
  raiz.classList.add('sem-pontos');
}

let pontos = null;
if (canvas && print && !parametros.has('sem-webgl') && !reduzirMovimento) pontos = criarPontos(canvas, { maximo: innerWidth < 700 ? 8000 : 25000 });
if (!pontos) semPontos();
else {
  // Se a placa de vídeo perder o canvas (comum no celular em segundo plano), o print nítido aparece direto.
  canvas.addEventListener('webglcontextlost', semPontos);
  montar();
}
// O script do <head> confere esta marca no load: sem ela, a página volta ao print sem pontos.
raiz.classList.add('pronto');

function montar() {
  const caixa = () => ({ cx: canvas.clientWidth / 2, cy: canvas.clientHeight / 2, w: canvas.clientWidth });
  let mouse = null;
  let inicio = 0;
  let relogio = 0;
  let rodando = false;

  canvas.parentElement.addEventListener('pointermove', evento => {
    const r = canvas.getBoundingClientRect();
    mouse = { x: evento.clientX - r.left, y: evento.clientY - r.top };
  }, { passive: true });
  canvas.parentElement.addEventListener('pointerleave', () => { mouse = null; });

  // Um quadro da montagem; `agora` em ms. Devolve false quando acabou.
  function passo(agora) {
    const t = Math.min(1, (agora - inicio) / MONTAGEM);
    // Depois da montagem, uma faixa desce revelando o print nítido, e os pontos se apagam por baixo.
    const revela = suave(0, 1, (agora - inicio - MONTAGEM) / REVELAR);
    if (revela > 0) {
      const m = mascara(revela, 0);
      print.style.opacity = '1';
      print.style.maskImage = m;
      print.style.webkitMaskImage = m;
    }
    pontos.quadro({ de: 0, para: 1, mistura: t, alfa: 1 - 0.9 * revela }, mouse, agora / 1000);
    if (revela < 1) return true;
    print.style.maskImage = 'none';
    print.style.webkitMaskImage = 'none';
    return false;
  }

  const quadro = agora => {
    if (!rodando) return;
    if (passo(agora)) requestAnimationFrame(quadro);
    else rodando = false;
  };

  function comecar() {
    try {
      pontos.desenharEstrelas(0); // a origem: pontos espalhados e apagados
      if (!pontos.desenharImagem(1, print, caixa(), 'tela')) throw new Error('print sem pontos');
    } catch {
      semPontos();
      return;
    }
    inicio = performance.now();
    relogio = inicio;
    rodando = true;
    requestAnimationFrame(quadro);
  }

  if (print.complete && print.naturalWidth) comecar();
  else {
    print.addEventListener('load', comecar, { once: true });
    print.addEventListener('error', semPontos, { once: true });
  }

  let espera;
  addEventListener('resize', () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      pontos.redimensionar();
      pontos.posicionar(1, caixa());
      if (!rodando) pontos.quadro({ de: 1, para: 1, mistura: 1 }, null, performance.now() / 1000);
    }, 200);
  });

  // ?passos: avança quadros à mão, para conferir a página quando o navegador não anima.
  if (parametros.has('passos')) window.__avancar = n => { for (let i = 0; i < n; i++) { relogio += 1000 / 60; passo(relogio); } };
}
