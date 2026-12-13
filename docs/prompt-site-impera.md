# IMPERA — showroom imobiliário espacial flutuando sobre um voo de drone

Crie um site **responsivo, altamente interativo e de alto padrão** para a Impera Incorporações (Muriaé, MG). A primeira tela é um **showroom espacial**: uma janela de vidro fosco, uma barra de abas em pílula e um trilho fino de ícones flutuam na frente de um **vídeo em loop, em tela cheia, de um drone sobrevoando um loteamento ao pôr do sol**. A câmera do vídeo contorna a avenida principal e volta exatamente ao enquadramento inicial.

A janela reúne:
- um bloco de **vista aérea ao vivo**;
- a **planta interativa** do loteamento, em que o visitante toca num lote;
- uma pílula com o **lote selecionado** e um botão de WhatsApp;
- um card de **localização**;
- um card dourado de **simulação de parcela**;
- um **controle deslizante de prazo** que recalcula a parcela ao vivo;
- uma **galeria** de imagens.

Tudo inclina em 3D acompanhando o mouse. Abaixo do showroom, a página continua rolando com as seções institucionais. As cores de destaque são ouro, champanhe e marfim sobre verde-noite. Siga cada detalhe abaixo.

---

## 1. Global

- **Fontes:** **Cardo** (títulos e números grandes) e **DM Sans** (interface e texto, 300–600). Os arquivos já estão no repositório, em `assets/fonts`. A alternativa é Georgia / system-ui.
- **Cores:**
  - gradiente dourado `--grad: linear-gradient(135deg, #f3e2b3 0%, #e2c58b 45%, #b8873f 100%)`
  - `--ouro: #c9a25e`
  - `--ouro-claro: #e2c58b`
  - `--noite: #0f1a16`
  - `--marfim: #ede6d6`
- **Status dos lotes:**
  - disponível `#6f9c7c`
  - reservado `--ouro`
  - vendido `#2f3c37`
  - selecionado `--marfim`
- **Vidros:**
  - vidro da janela `rgba(18,28,24,.42)`
  - cards internos `rgba(255,255,255,.06)`, com borda de 1 px `rgba(255,255,255,.14)`
- **Texto:** marfim. O texto secundário usa `rgba(237,230,214,.62)`.
- **Curvas de animação:**
  - `--out: cubic-bezier(.16,1,.3,1)`
  - `--ease: cubic-bezier(.65,0,.35,1)`
  - `--spring: cubic-bezier(.34,1.56,.64,1)`
- **Escala fluida, só no showroom:** `font-size: min(calc(100vw/144), calc(100vh/81))`, de modo que 1rem = 10 px numa prancheta de 1440×810. Dimensione o showroom todo em rem.
- **Material de vidro** (`.glass`):
  - `backdrop-filter: blur(28px) saturate(1.3)`
  - borda `1px rgba(255,255,255,.18)`
  - brilho interno no topo `inset 0 1px 0 rgba(255,255,255,.22)`
  - sombra `0 3rem 8rem -3rem rgba(0,0,0,.55)`
- **Desktop:** o showroom ocupa 100vh. Ao rolar, a página continua nas seções da parte 10.

## 2. Mídia (substitua cada `COLE_O_LINK` pelo link real)

**Regra:** toda imagem ou vídeo gerado por IA leva um selo discreto "Imagem ilustrativa" no canto inferior direito, em 1.1rem e com 60% de opacidade. Fotos e plantas reais não levam o selo.

- **Vídeo do drone** (loop de 10 s, tela cheia com object-fit cover, reaproveitado no bloco de vista aérea): `COLE_O_LINK`
- **Imagem estática do vídeo:** é o pôster dos dois vídeos. `COLE_O_LINK`
- **Vista aérea de cada empreendimento** (aparece no bloco aéreo quando a aba muda):
  - Villa Real: `COLE_O_LINK`
  - Jardins: `COLE_O_LINK`
  - Aldeia do Lago: `COLE_O_LINK`
  - Chalé: `COLE_O_LINK`
  - Complexo Cristo Redentor: `COLE_O_LINK`
- **Galeria:** de 3 a 6 imagens por empreendimento, de preferência fotos reais. `COLE_OS_LINKS`
- **Planta real de cada loteamento** (PDF ou imagem enviada pela Impera). Ela é redesenhada em SVG, com cada lote como um `<path>` identificado por quadra e número. Enquanto a planta real não chega, use uma planta ilustrativa marcada como tal.
- **Logo oficial em SVG:** `COLE_O_LINK`. Sem ele, use a marca em texto "IMPERA" (Cardo, espaçamento .34em) com "Incorporações" embaixo, em dourado.
- **Foto do responsável técnico:** `https://imperaincorporacoes.com.br/wp-content/uploads/2026/12/adriano-foto-e-impera2.png`
- O resto é SVG ou CSS no próprio código. O vídeo faz o loop sozinho: nunca use fade entre o fim e o começo dele.

## 3. Camadas da cena

- **`#cena`:** fixa, com inset −3%. Contém a imagem estática, o vídeo e três camadas por cima:
  - um brilho de sol `radial-gradient(40% 50% at 78% 28%, rgba(255,214,150,.30), transparent 70%)` com mesclagem soft-light;
  - uma vinheta nas bordas;
  - uma camada `#0f1a16` com 35% de opacidade, que garante a leitura do vidro.
- **Parallax do mouse** (lerp .05):
  - a cena faz `scale(1.04) translate(sx·18px, sy·12px)`;
  - a camada da interface (`perspective: 1600px` no palco) faz `rotateY(sx·4deg) rotateX(−sy·3deg)` e se desloca `(sx·−14px, sy·−10px)`.
- O parallax desliga quando o showroom sai da tela ou com `prefers-reduced-motion`.

## 4. Marca e barra de abas (topo)

- **Marca:** "IMPERA / Incorporações" no canto superior esquerdo (left 4rem, top 3.6rem).
- **Botão de WhatsApp:** em vidro, no canto superior direito, com o ícone e o texto "Falar com um consultor".
- **Barra de abas:** uma pílula de vidro centralizada no topo, a 3.2rem, com 6rem de altura e .6rem de padding.
- **Abas:** pílulas de 4.8rem com um ícone de linha e o rótulo em DM Sans 1.45rem, peso 600:
  - **Villa Real** (casa)
  - **Jardins** (folha)
  - **Aldeia do Lago** (onda)
  - **Chalé** (telhado em A)
  - **Cristo Redentor** (montanha)
- **Aba ativa:** uma pílula marfim **desliza com efeito de mola** para baixo dela (left e width, em .7s `--spring`), e o rótulo ativo fica `#0f1a16`.
- **Ao trocar de empreendimento:**
  - o bloco aéreo desce uma cortina escura com `clip-path`, troca a imagem e a cortina sai;
  - os títulos dos cards saem e entram rolando, um após o outro;
  - todos os cards fazem um pequeno mergulho;
  - a planta se redesenha, com os lotes ganhando cor em sequência;
  - o simulador anima até o valor-base do empreendimento;
  - aparece um aviso como "Villa Real · 38 lotes disponíveis".
- **Empreendimentos sem planta** (Chalé e Cristo Redentor): o card da planta vira um card de apresentação, com uma imagem grande, o texto e "Receber o material completo".

## 5. Trilho de ícones (esquerda)

- Uma pílula de vidro com 6.4rem de largura, na posição left 11.4rem, top 27.4rem.
- Cinco botões de 4.8rem: **Visão geral**, **Planta** (ativo), **Simulação**, **Localização**, **Galeria**. Cada um destaca e rola até o card correspondente.
- O botão ativo é marfim, com traços escuros.
- Ao passar o mouse, o botão cresce 1.08 e mostra uma pequena dica em vidro, que desliza para a direita.

## 6. Janela

- **Tamanho:** left 20.4rem, top 11.2rem, 111.8 × 63.4rem, raio de 4.2rem, em vidro.
- **Cards internos:** raio de 2.8rem, posicionados de forma absoluta.

### 6.1 Vista aérea

- Posição: 2.2rem, 1.8rem; 53.6 × 27rem.
- **Na aba Villa Real**, mostra o vídeo do drone ampliado 1.35 a partir do ponto 60% 45%. **Nas outras abas**, mostra a vista aérea estática daquele empreendimento com um zoom lento (Ken Burns).
- **Camadas por cima:**
  - um degradê em cima e embaixo;
  - um chip de vidro "● Vista aérea" com o ponto dourado pulsando;
  - o nome e o tipo no canto inferior esquerdo ("Villa Real / Loteamento residencial");
  - o selo "Imagem ilustrativa" quando a mídia for gerada por IA.
- **Clique:** o bloco se expande e ocupa a janela inteira (.8 s `--ease`). Um novo clique o devolve ao lugar.

### 6.2 Planta interativa

- **Card:** 57.8rem, 1.8rem; 51.8 × 40.2rem.
- **Cabeçalho:** "Planta do Villa Real" em Cardo 2.6rem. Embaixo, a legenda com contagens (Disponível 38, Reservado 9, Vendido 21), cada item com uma bolinha de cor. Um botão redondo de tela cheia gira 90° ao passar o mouse.
- **Desenho:** SVG com a gleba em `#172620`, curvas de nível douradas a 10% de opacidade, as quadras com borda marfim a 32% e o nome de cada quadra. A "Avenida principal" aparece escrita ao longo da rua central. Áreas verdes, o lago e a portaria têm desenho próprio.
- **Lotes:** cada lote é tocável, com o número dentro. Disponíveis e reservados recebem foco pelo teclado (Enter seleciona). Os vendidos não reagem.
- **Ao tocar num lote:**
  - o lote fica marfim, com um brilho dourado;
  - a pílula 6.3 e o simulador 6.5 se atualizam;
  - aparece o aviso "Quadra B, lote 12 selecionado".
- **No celular:** a planta rola na horizontal dentro do card, com uma dica de arrastar.

### 6.3 Pílula do lote selecionado

- Posição: 2.2rem, 30.6rem; 26.2 × 7rem; totalmente arredondada.
- **Conteúdo:** um círculo dourado de 5rem com o ícone de um marcador de lote, o texto "Quadra B, lote 12 / 300 m², R$ 102.000" e um botão redondo de WhatsApp.
- **Sem lote escolhido:** mostra "Escolha um lote / na planta ao lado".
- **Ao tocar no WhatsApp:**
  - uma onda champanhe se expande a partir do toque;
  - abre `wa.me/5532991266162` com a mensagem pronta: "Olá! Tenho interesse no lote 12 da quadra B do Loteamento Villa Real (300 m², R$ 102.000). Ele ainda está disponível?"

### 6.4 Localização

- Posição: 2.2rem, 39.4rem; 26.2 × 22.2rem.
- **Conteúdo:**
  - um mapa estilizado em SVG, com linhas finas douradas de ruas e um pino pulsando;
  - o título "Localização" e o bairro;
  - três linhas de distância (Centro, Hospital, Rodovia), cada uma com o tempo em minutos;
  - um botão "Abrir no mapa" que abre o Google Maps.

### 6.5 Simulação (card dourado)

- Posição: 30.2rem, 30.6rem; 25.6 × 22.4rem.
- **Visual:** gradiente dourado, texto verde-noite e um ícone de calculadora com brilho quente.
- **Conteúdo:**
  - "Entrada" com três chips (10%, 20%, 30%);
  - a parcela grande em Cardo 4.6rem ("60× R$ 1.472");
  - "Total R$ 105.303";
  - o botão "Enviar simulação", que abre o WhatsApp com o valor do lote, a entrada, o prazo e a parcela.
- **Comportamento:**
  - as mudanças de valor animam com ease-out em 700 ms;
  - a taxa de juros vem de uma constante (exemplo: 0,9% a.m.);
  - a nota "Simulação ilustrativa" fica no rodapé do card.

### 6.6 Prazo (controle deslizante)

- Posição: 30.2rem, 54.8rem; 25.6 × 7rem.
- **Visual:** uma pílula arredondada com preenchimento dourado proporcional ao valor (mínimo de 18% visual), um ícone de calendário que balança enquanto é arrastado e o texto "60 meses".
- **Arrastar** define de 12 a 120 meses, em passos de 12 (com pointer capture). A parcela do card 6.5 recalcula ao vivo.

### 6.7 Galeria

- Posição: 57.8rem, 43.6rem; 51.8 × 18.2rem.
- **Esquerda:** uma imagem arredondada de 15rem.
- **Direita:**
  - um chip "Galeria" com o contador "2 / 6";
  - a legenda da foto (2.2rem) e o tipo de imagem ("Foto do local" ou "Imagem ilustrativa");
  - uma barra fina de progresso;
  - anterior, um botão redondo de pausar/tocar a apresentação, e próxima.
- **Comportamento:**
  - avança sozinha a cada 6 s e pausa ao passar o mouse;
  - anterior e próxima trazem a nova imagem com `clip-path`, e a legenda rola;
  - clicar na imagem abre um visualizador em tela cheia.

## 7. Aviso e acessibilidade

- **Aviso:** uma pílula de vidro centralizada embaixo, com um círculo dourado de ✓. Sobe em .7 s `--out` e some depois de 2.4 s. Use `aria-live="polite"`.
- O `h1` real da página é "Impera Incorporações — loteamentos e empreendimentos em Muriaé, MG". Ele fica visualmente oculto no showroom.
- Todo controle precisa ter foco visível em dourado e funcionar pelo teclado.

## 8. Abertura

1. A cena perde o desfoque.
2. A janela voa para a frente a partir de `translateZ(-260px) translateY(6rem) scale(.9)` (1.4 s).
3. A barra de abas desce.
4. O trilho desliza para dentro, com os botões surgindo em mola.
5. Os cards sobem e perdem o desfoque, um após o outro.
6. Os lotes da planta ganham cor em sequência, e a parcela conta de R$ 0 até o valor.

## 9. Responsivo (≤900 px)

- A página rola e o parallax é desligado.
- As abas viram uma pílula de vidro com rolagem horizontal, e o trilho some.
- A janela vira uma grade de 2 colunas:
  - vista aérea (16:9, largura total);
  - planta (largura total, com rolagem horizontal interna);
  - pílula do lote e prazo (largura total em ≤480 px);
  - localização e simulação lado a lado (empilhados em ≤480 px);
  - galeria (largura total).
- Botão flutuante de WhatsApp dourado, fixo no canto inferior direito.
- Nada pode estourar na horizontal.

## 10. Seções abaixo do showroom (rolagem normal, tema escuro)

1. **Manifesto:** "Mais do que fazer negócios, conectamos pessoas, projetos e oportunidades." Em Cardo grande, seguido dos pilares Credibilidade para construir, Parceria para crescer e Oportunidade para transformar.
2. **Como podemos ajudar:** três cards ("Quero comprar", "Tenho uma área", "Quero investir"), cada um abrindo o WhatsApp com uma mensagem própria.
3. **Atendimento:** a foto de Adriano Reis Pedrosa, responsável técnico (CRECI-MG F0025081).
4. **Contato:** um formulário que monta a mensagem e abre o WhatsApp. Os interesses são: Lotes em loteamento, Lotes em condomínio, Posto de combustível, Áreas comerciais, Compra de imóvel, Venda de imóvel, Intermediação imobiliária, Parcerias e oportunidades de negócio. Ao lado, o mapa do Google em tons escuros.
5. **Rodapé:**
   - endereço: Praça Deputado Walton Goulart, São Francisco, Muriaé-MG, CEP 36881-028;
   - WhatsApp (32) 99126-6162 e (32) 99887-0000;
   - Instagram @impera.br;
   - CRECI-MG J0010682;
   - o ano atual, calculado automaticamente.
6. **Uma página por empreendimento** em `/empreendimentos/<nome>/`, com o mesmo showroom já aberto na aba daquele empreendimento. Cada página tem título, descrição e dados estruturados próprios, e o site tem `sitemap.xml`.

## 11. Dados de cada empreendimento (preencher com a Impera)

| Empreendimento | Tipo | Situação | Lotes a partir de | Valor do m² | Parcelamento | Bairro / distância do centro |
|---|---|---|---|---|---|---|
| Loteamento Villa Real | Loteamento residencial | Lotes à venda | 250 m² | R$ 340 | até 120× | [confirmar] |
| Jardins | Loteamento residencial | Lançamento | 300 m² | R$ 310 | até 100× | [confirmar] |
| Aldeia do Lago | Condomínio fechado | Últimas unidades | 360 m² | R$ 390 | [confirmar] | [confirmar] |
| Chalé | [confirmar] | [confirmar] | — | — | — | [confirmar] |
| Complexo Cristo Redentor Muriaé | [confirmar] | [confirmar] | — | — | — | [confirmar] |

Todos os valores acima são exemplos até que a Impera confirme.

## 12. Não faça

- Nada de depoimentos, números da empresa ou prêmios inventados.
- Nenhuma imagem gerada por IA sem o selo "Imagem ilustrativa".
- Nenhuma marca de terceiros.
- Nada de fade em loop no vídeo e nenhuma moldura de aparelho.

---

# Anexo: como gerar a mídia (Kling / Higgsfield)

Gere em 16:9 e na maior resolução disponível. Os prompts estão em inglês porque funcionam melhor nessas ferramentas.

**Vídeo do drone (loop de 10 s):**
```
Cinematic aerial drone shot at golden hour over a newly built residential lot development on gentle green hills in Minas Gerais, Brazil. Freshly paved curving streets with white curbs, graded empty lots covered in short green grass, sidewalks lined with young trees, a few modern single-story houses, a landscaped green area with a small plaza, lush Atlantic Forest hills and a small city in the hazy background. Warm low sun from the right, long soft shadows, light haze, gentle wind in the trees. Slow smooth orbit around the central avenue that ends exactly at the starting framing for a seamless loop. Photorealistic, natural colors, no text, no logos, no people, no cars moving.
```

**Imagem estática do vídeo:** exporte o primeiro quadro do vídeo em 1920 px.

**Vistas aéreas por empreendimento:** use o mesmo estilo do vídeo e troque o trecho central.
- **Jardins:** `...with tree-lined boulevards, flower beds and two small landscaped squares between the blocks...`
- **Aldeia do Lago:** `...a gated condominium with a guardhouse entrance, larger lots arranged around a calm central lake reflecting the sunset, wooden deck and leisure area...`
- **Chalé:** `...a cluster of modern A-frame wooden chalets with large glass fronts on a forested hillside, warm interior lights at dusk...`
- **Cristo Redentor:** `...a hilltop Christ statue viewpoint with a new landscaped plaza, small commercial pavilions and a scenic overlook above the city at sunset...`

**Importante:** se a Impera tiver fotos de drone ou renders oficiais, eles são sempre melhores que a IA para mostrar o produto. Use a IA para o clima da abertura e as imagens reais para cada empreendimento.
