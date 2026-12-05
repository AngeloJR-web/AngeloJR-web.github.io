// Páginas de matéria (projetos e Sobre): entrada da cabeça e da grade, tela ampliada e voltar com a cortina preta.
import { chegada, descobrir, navegarCom, reduzirMovimento } from './comum.js';
import { unidade } from './geometria.js';
import { iniciarFormulario } from './formulario.js';
import { revelarAoRolar } from './revelar.js';

const { gsap } = window;
const raiz = document.documentElement;

/* ---------- Entrada ---------- */

// A cabeça inclui o VOLTAR, que fica fora do <header> mas aparece junto com ele.
const partesDaCabeca = [...document.querySelectorAll('.materia .materia__cabeca > *, .materia__voltar')];
const cartoes = [...document.querySelectorAll('.grade__item')];

// naTela: os cartões da grade que aparecem na tela na abertura (os de baixo entram ao rolar, pelo revelar.js).
function entrar(naTela) {
  // Chegando pela cortina branca, cabeça e VOLTAR já estão à mostra: a cortina mostrou os mesmos, no mesmo lugar.
  const cabecaAnima = chegada !== 'branca';
  if (cabecaAnima) gsap.set(partesDaCabeca, { opacity: 0 });
  gsap.set(naTela, { opacity: 0 });
  raiz.classList.remove('abrindo', 'chegou-branca');

  const tl = gsap.timeline();
  if (reduzirMovimento) {
    tl.to([...(cabecaAnima ? partesDaCabeca : []), ...naTela], { opacity: 1, duration: 0.3 });
    return tl;
  }
  let inicioDosCartoes = 0;
  if (cabecaAnima) {
    tl.fromTo(partesDaCabeca, { opacity: 0, y: () => 0.5 * unidade(innerWidth, innerHeight) }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0);
    inicioDosCartoes = 0.3;
  }
  // Cada cartão sobe da borda de baixo da tela e aparece em 0,2 s, 0,02 s depois do anterior (medido no vídeo).
  // A distância é medida antes de qualquer movimento: o GSAP avalia o valor inicial de novo quando cada cartão começa,
  // e aí a posição já estaria deslocada.
  const distancias = naTela.map(el => Math.max(60, innerHeight - el.getBoundingClientRect().top));
  tl.fromTo(naTela, { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.02 }, inicioDosCartoes);
  tl.fromTo(naTela, { y: i => distancias[i] }, { y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.02 }, inicioDosCartoes);
  return tl;
}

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

/* ---------- Voltar ---------- */

document.querySelector('.materia__voltar')?.addEventListener('click', evento => {
  // Ctrl, Cmd, Shift ou Alt + clique abrem em outra aba ou janela, como em qualquer link.
  if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
  evento.preventDefault();
  navegarCom('preta', evento.currentTarget.href);
});

if (chegada === 'preta') descobrir();
iniciarFormulario(document.querySelector('[data-form]'));
// As seções e os cartões que estão abaixo da tela na abertura animam ao rolar; os demais entram agora.
const abaixoDaTela = cartoes.filter(el => el.getBoundingClientRect().top >= innerHeight);
revelarAoRolar({ cartoes: abaixoDaTela, reduzirMovimento });
entrar(cartoes.filter(el => !abaixoDaTela.includes(el)));
