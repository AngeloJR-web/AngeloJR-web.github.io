// Escolhe onde cada ponto nasce a partir dos pixels de uma imagem (RGBA).
// Pixels escuros demais ficam de fora. Com `densidade`, as partes claras recebem mais pontos.

const LIMITE = 1 - 2 ** -24; // maior valor abaixo de 1 que cabe num Float32

export function amostrar(pixels, largura, altura, { minimo = 0.04, densidade = false, aleatorio = Math.random } = {}) {
  const total = largura * altura;
  const brilhos = new Float64Array(total);
  let maximo = 0;
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const b = (0.2126 * pixels[p] + 0.7152 * pixels[p + 1] + 0.0722 * pixels[p + 2]) / 255 * (pixels[p + 3] / 255);
    brilhos[i] = b;
    if (b > maximo) maximo = b;
  }

  // A luz chega a 1 um pouco antes do pixel mais claro, para o rosto não ficar apagado.
  const escala = Math.max(maximo * 0.85 - minimo, 1e-6);
  const u = [];
  const v = [];
  const cor = [];
  const luz = [];
  for (let y = 0, i = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++, i++) {
      const b = brilhos[i];
      if (b < minimo) continue;
      const l = Math.min(1, Math.max(0, (b - minimo) / escala));
      if (densidade && aleatorio() > l ** 1.35) continue;
      u.push(Math.min((x + aleatorio()) / largura, LIMITE));
      v.push(Math.min((y + aleatorio()) / altura, LIMITE));
      const p = i * 4;
      cor.push(pixels[p] / 255, pixels[p + 1] / 255, pixels[p + 2] / 255);
      luz.push(l);
    }
  }
  return { n: luz.length, u: Float32Array.from(u), v: Float32Array.from(v), cor: Float32Array.from(cor), luz: Float32Array.from(luz) };
}
