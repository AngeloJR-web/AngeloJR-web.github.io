// Converte a rolagem da seção de projetos no que os pontos desenham.
// Desenhos: 0 é o rosto, de 1 a `total` são os apps e `total + 1` são as estrelas.
import { suave } from './fisica.js';

// revela e esconde: quanto a faixa já mostrou do print nítido, de cima para baixo, e quanto já escondeu na saída.
export function etapa(progresso, total) {
  const fora = { nitida: 0, texto: 0, revela: 0, esconde: 0, atual: -1 };
  if (!(progresso >= 0)) return { de: 0, para: 0, mistura: 0, ...fora };
  if (progresso < total) {
    const k = Math.floor(progresso);
    const s = progresso - k;
    const revela = suave(0.42, 0.64, s);
    const esconde = suave(0.82, 0.96, s);
    return {
      de: k,
      para: k + 1,
      mistura: suave(0, 0.4, s),
      nitida: revela * (1 - esconde),
      texto: suave(0.35, 0.5, s) * (1 - suave(0.88, 0.98, s)),
      revela,
      esconde,
      atual: k,
    };
  }
  if (progresso < total + 1) return { de: total, para: total + 1, mistura: suave(0, 0.5, progresso - total), ...fora };
  return { de: total + 1, para: total + 1, mistura: 0, ...fora };
}

// Fração de uma etapa entre o fim do último app e a entrada da próxima seção na tela.
// Até lá os pontos já viraram estrelas (mistura perto de 0,9), e o texto que chega não passa por cima de pontos claros.
export const SAIDA = 0.4;

// Desenho ainda não amostrado vira estrelas: os pontos se espalham enquanto o print nítido aparece direto.
export function trocarFaltantes({ de, para, mistura }, prontos, estrelas) {
  return {
    de: prontos.has(de) ? de : estrelas,
    para: prontos.has(para) ? para : estrelas,
    mistura,
  };
}

// Onde o rosto e os prints ficam na tela: à direita no computador e no celular deitado, em cima no celular em pé.
export function caixas(largura, altura) {
  if (largura < 700 && altura >= largura) {
    return {
      rosto: { cx: largura / 2, cy: altura * 0.3, w: largura * 0.7 },
      tela: { cx: largura / 2, cy: altura * 0.3, w: largura * 0.92 },
    };
  }
  return {
    rosto: { cx: largura * 0.7, cy: altura / 2, w: Math.min(altura * 0.688, largura * 0.46) },
    tela: { cx: largura * 0.66, cy: altura / 2, w: Math.min(largura * 0.52, 940) },
  };
}

// A etapa 0 começa quando o topo da seção passa pelo meio da tela.
export const progressoDaRolagem = (rolagem, topo, alturaDaEtapa, alturaDaTela) =>
  (rolagem + alturaDaTela / 2 - topo) / alturaDaEtapa;

export const rolagemPara = (k, s, topo, alturaDaEtapa, alturaDaTela) =>
  (k + s) * alturaDaEtapa + topo - alturaDaTela / 2;
