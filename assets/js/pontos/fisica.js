// Física dos pontos: cada um persegue o seu alvo com uma mola, foge do mouse e respira de leve.

export const FISICA = { mola: 0.045, amortecimento: 0.86, raio: 110, forca: 3.2, respiracao: 0.6 };

export function suave(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function criarEstado(n, { largura, altura, aleatorio = Math.random }) {
  const pos = new Float32Array(2 * n);
  const atraso = new Float32Array(n);
  const fase = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[2 * i] = aleatorio() * largura;
    pos[2 * i + 1] = aleatorio() * altura;
    atraso[i] = aleatorio();
    fase[i] = aleatorio() * Math.PI * 2;
  }
  return { n, pos, vel: new Float32Array(2 * n), atraso, fase };
}

// Um passo da simulação. `de` e `para` trazem o alvo de cada ponto nos dois desenhos;
// o atraso de cada ponto faz uns saírem antes dos outros quando a mistura anda.
export function avancar(estado, { de, para, mistura, mouse = null, tempo = 0 }) {
  const { n, pos, vel, atraso, fase } = estado;
  const { mola, amortecimento, raio, forca, respiracao } = FISICA;
  const raio2 = raio * raio;
  for (let i = 0; i < n; i++) {
    const ix = 2 * i;
    const iy = ix + 1;
    const a = atraso[i] * 0.45;
    const t = suave(a, a + 0.55, mistura);
    const alvoX = de[ix] + (para[ix] - de[ix]) * t + Math.sin(1.3 * tempo + fase[i]) * respiracao;
    const alvoY = de[iy] + (para[iy] - de[iy]) * t + Math.cos(1.1 * tempo + fase[i]) * respiracao;
    let vx = vel[ix] + (alvoX - pos[ix]) * mola;
    let vy = vel[iy] + (alvoY - pos[iy]) * mola;
    if (mouse) {
      const dx = pos[ix] - mouse.x;
      const dy = pos[iy] - mouse.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < raio2 && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        const f = (1 - d / raio) * forca / d;
        vx += dx * f;
        vy += dy * f;
      }
    }
    vx *= amortecimento;
    vy *= amortecimento;
    vel[ix] = vx;
    vel[iy] = vy;
    pos[ix] += vx;
    pos[iy] += vy;
  }
}
