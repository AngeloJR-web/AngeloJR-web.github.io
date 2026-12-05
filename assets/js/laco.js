// Laço de quadros com no máximo um pedido pendente: parar cancela o pedido,
// e iniciar de novo (ao voltar à aba, por exemplo) não cria um segundo laço.
export function criarLaco(aoQuadro, { pedir = requestAnimationFrame, cancelar = cancelAnimationFrame } = {}) {
  let pedido = null;
  const quadro = agora => {
    pedido = pedir(quadro);
    aoQuadro(agora);
  };
  return {
    iniciar() {
      if (pedido === null) pedido = pedir(quadro);
    },
    parar() {
      if (pedido !== null) cancelar(pedido);
      pedido = null;
    },
    get rodando() {
      return pedido !== null;
    },
  };
}
