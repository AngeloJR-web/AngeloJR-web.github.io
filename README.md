# Portfólio do Angelo

Meu portfólio, no ar em <https://angelojr-web.github.io>. É HTML, CSS e JavaScript puro, sem build.

Na abertura, meu rosto aparece feito de milhares de pontos. Quando a página rola, os mesmos pontos se desmancham e montam o print de cada app. O desenho é em WebGL, sem biblioteca, e o [GSAP](https://gsap.com) anima os textos. Ele fica guardado aqui mesmo, em `assets/vendor/gsap/`.

## Rodando no computador

```bash
npm run dev
```

Depois é só abrir <http://localhost:4173>.

## Onde fica cada coisa

O Início é o `index.html`, uma página só com a abertura, os projetos, o Sobre e o contato. As páginas dos projetos estão em `projetos/`, uma por app. O `sobre.html` só leva para o Sobre do Início, pra link antigo não quebrar.

Os pontos ficam em `assets/js/pontos/`:

- `amostra.js` lê os pixels de uma imagem e decide onde nasce cada ponto;
- `fisica.js` cuida da mola, da fuga do mouse e da respiração;
- `etapas.js` diz qual desenho aparece em cada trecho da rolagem;
- `pontos.js` desenha tudo no canvas.

Quem liga isso à rolagem e ao mouse é o `inicio.js` e, nas páginas de projeto, o `projeto.js`. As cores, as fontes e o cabeçalho estão no `assets/css/base.css`, e as seções de texto no `conteudo.css`.

Imagens:

- `assets/img/telas/`: prints dos apps, em 1600 × 1000;
- `assets/img/trajetoria/`: os prints da Trajetória que não têm página de projeto;
- `assets/img/angelo.webp`: minha foto, que vira o rosto em pontos;
- `assets/img/og/`: as imagens que aparecem quando alguém compartilha o link, em 1200 × 630.

Sem WebGL, o site mostra a foto e os prints direto. Pra ver essa versão, é só pôr `?sem-webgl` no endereço. Com "reduzir movimento" ligado no sistema, o rosto aparece parado na abertura e os projetos ficam um embaixo do outro, com os prints.

O formulário de contato não precisa de servidor. Ele abre o app de e-mail de quem está visitando, com a mensagem pronta para o endereço que está em `data-email`.

### Pra adicionar um projeto

1. Copio um `<article class="etapa">` no `index.html` e troco o `id`, os textos e o link.
2. Coloco o print principal do app em `assets/img/telas/` (1600 × 1000) e aponto pra ele o `data-tela` da etapa e o `src` da imagem `etapa__tela`, com um `alt` que descreva a tela.
3. Atualizo o total do contador ("/ 05") no `index.html`.
4. Copio uma página de `projetos/`, troco o conteúdo e acerto o "Próximo projeto" da página anterior. O primeiro print da grade precisa ser o mesmo do `data-tela`.
5. Ponho a página nova no `sitemap.xml`.

## Publicação

O site fica no GitHub Pages e sai da branch `main`. Cada push atualiza o endereço em mais ou menos um minuto.

Os caminhos são todos relativos, então dá pra hospedar em outro lugar. Aí só precisa trocar o endereço nas tags de compartilhamento, no `sitemap.xml` e no `robots.txt`.

## Créditos

As telas são prints dos meus apps, com dados de exemplo. Os pôsteres que aparecem no DoramaRank vêm do The Movie Database.

As fontes Space Grotesk e JetBrains Mono estão sob a SIL Open Font License, e os textos das licenças ficam em `assets/fonts/`. O GSAP 3.15.1 usa a licença gratuita "Standard 'No Charge' License", com os detalhes em `assets/vendor/gsap/LICENCA.md`.
