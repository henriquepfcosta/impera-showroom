# Impera Incorporações — novo site (protótipo)

Proposta de novo site para a [Impera Incorporações](https://imperaincorporacoes.com.br), de Muriaé (MG).
Site estático, sem WordPress e sem dependências: abre rápido no celular e pode ser hospedado de graça.

**Primeira tela: showroom espacial.** Uma janela de vidro fosco flutua sobre um **sobrevoo 3D** do loteamento, feito em WebGL no próprio site (`assets/js/cena3d.js`): relevo de morros, ruas, lotes, casas nos lotes vendidos, árvores, lago, sombras de fim de tarde e câmera de drone. Ao tocar num lote da planta, a câmera voa até ele. Cada aba (Villa Real, Jardins, Aldeia do Lago, Chalé, Cristo Redentor) tem a sua cena. Sem WebGL, o site usa o vídeo gravado `assets/video/sobrevoo-3d.mp4`.

A planta 2D e a cena 3D vêm do mesmo gerador (`assets/js/planta.js`), então mostram exatamente os mesmos lotes. Quando a Impera mandar a planta real, é ela que alimenta as duas.

**Direção visual:** luxo escuro. Fundo verde-noite, marfim e ouro envelhecido, fotos em tela cheia,
títulos em Cardo (serifada clássica) e texto em DM Sans. As fontes estão no próprio repositório (`assets/fonts`, licença OFL).

## O que tem de novo

- **Abertura em tela cheia** com as fotos dos empreendimentos se alternando, e o nome de cada um embaixo.
- **Vitrine editorial**: cada empreendimento com foto grande, situação, resumo e link para a página dele.
- **Planta interativa dos loteamentos** (nas páginas dos loteamentos): lotes coloridos por situação (disponível, reservado, vendido). Ao tocar num lote, aparecem a área, a frente e o valor, com os botões "Quero este lote" (WhatsApp com a mensagem pronta) e "Simular parcela".
- **Simulador de parcelas**: valor, entrada e prazo. O resultado vai pronto para o WhatsApp do consultor.
- **Uma página para cada empreendimento** (`/empreendimentos/<nome>/`), com foto em destaque, dados principais, diferenciais, planta, simulador e contato.
- **Contato que vira lead**: o formulário monta a mensagem e abre o WhatsApp da Impera.
- **Três caminhos de atendimento**: quem quer comprar, quem tem uma área para lotear e quem quer investir.
- **SEO**: título e descrição por página, dados estruturados (schema.org), `sitemap.xml` e `robots.txt`.
- Funciona bem no celular, com navegação por teclado e respeito a quem prefere menos animação.

## Como ver no computador

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Acrescente `?revisar` ao endereço (ex.: `http://localhost:8000/?revisar`) para destacar em amarelo
**tudo que é conteúdo de exemplo** e precisa ser confirmado com a Impera.

## O que trocar antes de mostrar ou publicar

Tudo fica em `src/dados.mjs`:

- Tipo, situação, descrição, diferenciais e metragens de cada empreendimento (hoje são exemplos).
- A planta (`planta`): quantidade de quadras e lotes, área base e valor do m². O ideal é trocar pela planta real de cada loteamento (dá para desenhar as quadras reais em SVG) e pela disponibilidade real.
- A taxa do simulador (`TAXA_MENSAL` em `build.mjs`, hoje 0,9% ao mês).
- **Fotos (o mais importante):** hoje as imagens vêm do site atual da Impera. Para a versão final, coloque fotos em alta resolução (pelo menos 2000 px de largura: drone, fachada, renders) em `assets/img/` e aponte para elas em `src/dados.mjs`.
- Logo: o cabeçalho usa a marca em texto. Se houver o logo em SVG, troque em `cabecalho()` no `build.mjs`.

Depois de editar, gere as páginas de novo:

```bash
node build.mjs
```

## Como publicar

- **GitHub Pages**: Settings > Pages > Branch `main`, pasta `/ (root)`. O site fica em `https://<usuario>.github.io/impera/`.
- **Vercel ou Netlify**: importe o repositório sem comando de build. O diretório de saída é a raiz.
- Para usar o domínio `imperaincorporacoes.com.br`, aponte o DNS para a hospedagem escolhida.

## Próximos passos sugeridos

- Planta real de cada loteamento, com a disponibilidade atualizada por um painel simples (planilha ou banco de dados).
- Galeria de fotos e vídeo de drone por empreendimento.
- Depoimentos reais de clientes (com autorização).
- Pixel do Meta e Google Analytics para medir de onde vêm os contatos.

## Estrutura

```
build.mjs              gera as páginas a partir dos dados
src/dados.mjs          conteúdo: empresa, empreendimentos, plantas
assets/css/estilo.css  visual
assets/js/site.js      planta interativa, simulador, formulário, menu
index.html             página inicial (gerada)
empreendimentos/       uma página por empreendimento (gerada)
```
