// A varredura: a faixa que revela e esconde os prints de cima para baixo, e o tempo da entrada do rosto.
import { suave } from './pontos/fisica.js';

export const BORDA = 12; // metade da borda suave da faixa, em % da altura da imagem

// As duas frentes da faixa, em % da altura: acima de `topo` o print já foi escondido; abaixo de `base` ainda não apareceu.
export function faixa(revela, esconde) {
  const frente = v => -BORDA + v * (100 + 2 * BORDA);
  return { topo: frente(esconde), base: frente(revela) };
}

export function mascara(revela, esconde) {
  const { topo, base } = faixa(revela, esconde);
  const p = v => `${+v.toFixed(2)}%`;
  return `linear-gradient(to bottom, transparent ${p(topo - BORDA)}, #000 ${p(topo + BORDA)}, #000 ${p(base - BORDA)}, transparent ${p(base + BORDA)})`;
}

// Entrada do rosto: os pontos aparecem de cima para baixo enquanto a linha desce.
// No shader, o ponto com atraso x começa a crescer com a mistura em 0,45·x, e os mais claros aparecem
// uns 0,14 depois (os escuros, um pouco mais tarde). Por isso a mistura começa em 0,14, sem tempo parado,
// e a linha vai sempre nessa frente. Quando ela chega ao pé do rosto, some aos poucos.
const INICIO = 0.14; // mistura em que os pontos claros do alto já aparecem
const PERCURSO = 0.45; // quanto a mistura anda enquanto a frente vai do alto ao pé (o 0.45 do shader)
export function entradaDoRosto(tempo, duracao) {
  const t = Math.min(1, Math.max(0, tempo / duracao));
  const mistura = INICIO + (1 - INICIO) * t;
  const frente = (mistura - INICIO) / PERCURSO;
  return { mistura, linha: Math.min(1, frente), brilho: 1 - suave(1, 1.3, frente) };
}
