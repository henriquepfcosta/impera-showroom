// Dados do site da Impera Incorporações.
// Tudo que estiver listado em `revisar` é EXEMPLO e precisa ser confirmado com a Impera.
// Abra o site com ?revisar no fim do endereço para ver esses itens destacados em amarelo.

const WP = 'https://imperaincorporacoes.com.br/wp-content/uploads/';

// Chave do Google Maps (restrita ao site henriquepfcosta.github.io e à Maps JavaScript API)
export const GOOGLE_MAPS_CHAVE = 'AIzaSyD8mP8z9YhmbGvPgl_KL5wdayuF-MDVNF8';
export const MURIAE = [-21.13056, -42.36639];

export const empresa = {
  nome: 'Impera Incorporações',
  site: 'https://imperaincorporacoes.com.br',
  whatsapp: '5532991266162',
  whatsappAlt: '5532998870000',
  instagram: 'impera.br',
  endereco: {
    rua: 'Praça Deputado Walton Goulart',
    bairro: 'São Francisco',
    cidade: 'Muriaé',
    uf: 'MG',
    cep: '36881-028',
  },
  creci: 'CRECI-MG J0010682',
  responsavel: { nome: 'Adriano Reis Pedrosa', creci: 'CRECI-MG F0025081' },
  fotoResponsavel: WP + '2026/12/adriano-foto-e-impera2.png',
};

export const areasDeInteresse = [
  'Lotes em loteamento',
  'Lotes em condomínio',
  'Posto de combustível',
  'Áreas comerciais',
  'Compra de imóvel',
  'Venda de imóvel',
  'Intermediação imobiliária',
  'Parcerias e oportunidades de negócio',
];

// cena: tipo de cena 3D (loteamento, chale ou cristo). valorRef: valor usado no simulador quando não há lote escolhido.
// distancias: tempos de deslocamento mostrados no card de localização (EXEMPLOS).
// planta: configuração da planta interativa (gerada no navegador).
//   colunas x linhas = grade de quadras; lotes = lotes por quadra (par);
//   precoM2 = valor de referência por m²; areaBase = área do lote padrão em m².
//   especiais: células da grade ocupadas por lago, área verde ou lazer.
export const empreendimentos = [
  {
    slug: 'villa-real',
    coord: [-21.143438, -42.362313], // posição no mapa (a confirmar com a Impera)
    de: 'do', em: 'no',
    cena: 'loteamento', icone: 'casa', valorRef: 85000,
    distancias: [['Centro de Muriaé', '6 min'], ['Hospital', '9 min'], ['BR-116', '4 min']],
    nome: 'Loteamento Villa Real',
    curto: 'Villa Real',
    tipo: 'Loteamento residencial',
    status: 'Lotes à venda',
    local: 'Muriaé, MG',
    imagem: WP + 'elementor/thumbs/VILA-REAL-rxk1ex7kg5qm0wbrnp2556dnbvdd2iddqc91kpwirk.png',
    resumo: 'Lotes planos com infraestrutura completa, a poucos minutos do centro de Muriaé.',
    descricao: [
      'O Villa Real foi planejado para quem quer construir a casa própria com tranquilidade: ruas largas, lotes regulares e documentação em dia.',
      'Asfalto, rede de água e esgoto, energia e iluminação pública entregues pelo loteador.',
    ],
    diferenciais: ['Lotes a partir de 250 m²', 'Asfalto e meio-fio', 'Rede de água, esgoto e energia', 'Parcelamento direto com a incorporadora', 'Área verde no loteamento'],
    fatos: [['Lotes a partir de', '250 m²'], ['Situação', 'Em vendas'], ['Parcelamento', 'Até 120 meses']],
    planta: { seed: 11, colunas: 3, linhas: 2, lotes: 16, areaBase: 250, precoM2: 340, especiais: { '2,1': 'verde' } },
    revisar: ['tipo', 'status', 'local', 'resumo', 'descricao', 'diferenciais', 'fatos', 'planta', 'distancias', 'valorRef'],
  },
  {
    slug: 'jardins',
    coord: [-21.1211697, -42.352532], // posição no mapa (a confirmar com a Impera)
    de: 'do', em: 'no',
    cena: 'loteamento', icone: 'folha', valorRef: 93000,
    distancias: [['Centro de Muriaé', '8 min'], ['Escolas', '5 min'], ['BR-116', '7 min']],
    nome: 'Jardins',
    curto: 'Jardins',
    tipo: 'Loteamento residencial',
    status: 'Lançamento',
    local: 'Muriaé, MG',
    imagem: WP + 'elementor/thumbs/01-jardins-ru6q4fcrttztcorvlwnrk85fqn1ia4ylb8hlcj9jwg.png',
    resumo: 'Bairro planejado com lotes amplos e áreas verdes entre as quadras.',
    descricao: [
      'O Jardins nasce com o paisagismo como ponto de partida: canteiros, praças e calçadas arborizadas fazem parte do projeto desde o primeiro traço.',
      'Lotes amplos para casas térreas ou sobrados, com acesso fácil às principais vias da cidade.',
    ],
    diferenciais: ['Lotes a partir de 300 m²', 'Praças e áreas verdes', 'Calçadas arborizadas', 'Condições de lançamento'],
    fatos: [['Lotes a partir de', '300 m²'], ['Situação', 'Lançamento'], ['Parcelamento', 'Até 100 meses']],
    planta: { seed: 23, colunas: 4, linhas: 2, lotes: 12, areaBase: 300, precoM2: 310, especiais: { '1,0': 'verde', '2,1': 'lazer' } },
    revisar: ['tipo', 'status', 'local', 'resumo', 'descricao', 'diferenciais', 'fatos', 'planta', 'distancias', 'valorRef'],
  },
  {
    slug: 'aldeia-do-lago',
    coord: [-21.1556358, -42.3732833], // posição no mapa (a confirmar com a Impera)
    de: 'da', em: 'na',
    cena: 'loteamento', icone: 'onda', valorRef: 140000,
    distancias: [['Centro de Muriaé', '10 min'], ['Supermercado', '6 min'], ['BR-116', '5 min']],
    nome: 'Aldeia do Lago',
    curto: 'Aldeia do Lago',
    tipo: 'Condomínio fechado',
    status: 'Últimas unidades',
    local: 'Muriaé, MG',
    imagem: WP + 'elementor/thumbs/ALDEIA-ru6q1f9bzvvu9j4w53xo3hfffbuaoy1gkdgr5ppts0.png',
    resumo: 'Condomínio fechado com portaria e lotes ao redor de um lago.',
    descricao: [
      'A Aldeia do Lago reúne segurança e contato com a natureza: portaria controlada, lago central e lotes voltados para o verde.',
      'Ideal para quem quer sair do centro sem abrir mão da praticidade.',
    ],
    diferenciais: ['Portaria controlada', 'Lago central', 'Lotes a partir de 360 m²', 'Área de lazer comum'],
    fatos: [['Lotes a partir de', '360 m²'], ['Situação', 'Últimas unidades'], ['Portaria', '24 horas']],
    planta: { seed: 37, colunas: 3, linhas: 2, lotes: 10, areaBase: 360, precoM2: 390, portaria: true, especiais: { '1,0': 'lago' } },
    revisar: ['tipo', 'status', 'local', 'resumo', 'descricao', 'diferenciais', 'fatos', 'planta', 'distancias', 'valorRef'],
  },
  {
    slug: 'chale',
    coord: null, // posição no mapa (a confirmar com a Impera)
    de: 'do', em: 'no',
    cena: 'chale', icone: 'chale', valorRef: 280000,
    distancias: [['Centro de Muriaé', '20 min'], ['Cachoeira', '5 min'], ['BR-116', '15 min']],
    nome: 'Chalé',
    curto: 'Chalé',
    tipo: 'Empreendimento de lazer',
    status: 'Em estruturação',
    local: 'Região de Muriaé, MG',
    imagem: WP + 'elementor/thumbs/FOTO-ru6jo1p68bvv36bgjgk54v70tcerbyfip2c65vte68.png',
    resumo: 'Projeto de chalés para descanso e renda com locação de temporada.',
    descricao: [
      'Um projeto para quem quer um refúgio perto de casa ou um imóvel que gere renda com locação por temporada.',
      'Fale com um consultor para receber o material completo e as condições de reserva.',
    ],
    diferenciais: ['Uso próprio ou locação', 'Cercado de natureza', 'Gestão de locação opcional'],
    fatos: [['Formato', 'Chalés'], ['Situação', 'Em estruturação'], ['Uso', 'Próprio ou locação']],
    planta: null,
    revisar: ['tipo', 'status', 'local', 'resumo', 'descricao', 'diferenciais', 'fatos', 'distancias', 'valorRef'],
  },
  {
    slug: 'cristo-redentor',
    coord: [-21.1275582, -42.3662886], // posição no mapa (a confirmar com a Impera)
    altitude: 330, // altitude aproximada do morro, em metros, para centralizar a câmera
    de: 'do', em: 'no',
    cena: 'cristo', icone: 'cristo', valorRef: 180000,
    distancias: [['Centro de Muriaé', '7 min'], ['Rodoviária', '9 min'], ['BR-116', '6 min']],
    nome: 'Complexo Cristo Redentor Muriaé',
    curto: 'Complexo Cristo Redentor',
    tipo: 'Complexo turístico e comercial',
    status: 'Em estruturação',
    local: 'Muriaé, MG',
    imagem: WP + 'elementor/thumbs/Complexo-Cristo-Redentor-Muriae-ru6qhtjz7ubwsnbge73dlcgwhb0syv4w5j5ojhel8g.png',
    resumo: 'Projeto turístico e comercial em torno de um dos pontos mais conhecidos da cidade.',
    descricao: [
      'Um projeto que valoriza o Cristo Redentor de Muriaé como destino, com espaços comerciais, mirante e estrutura para visitantes.',
      'Abre oportunidades para lojistas, investidores e parceiros que queiram participar desde o início.',
    ],
    diferenciais: ['Espaços comerciais', 'Mirante e área de visitação', 'Oportunidade para investidores e parceiros'],
    fatos: [['Formato', 'Complexo turístico'], ['Situação', 'Em estruturação'], ['Para quem', 'Lojistas e investidores']],
    planta: null,
    revisar: ['tipo', 'status', 'local', 'resumo', 'descricao', 'diferenciais', 'fatos', 'distancias', 'valorRef'],
  },
];
