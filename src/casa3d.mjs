// Gera os modelos glTF (.glb) da casa usada na simulação de obra sobre o mapa real.
// Cada etapa da obra é um arquivo separado, com origem no chão (y = 0), para que a
// página possa fazer cada parte "subir" ou "pousar" sobre o terreno.
// Unidades em metros. +Y para cima, frente da casa voltada para +Z.

const MAT = {
  terra: { cor: [0.30, 0.19, 0.11], rug: 1 },
  tapume: { cor: [0.035, 0.085, 0.065], rug: 0.65, met: 0.15 },
  faixa: { cor: [0.62, 0.45, 0.20], rug: 0.35, met: 0.6 },
  concreto: { cor: [0.48, 0.48, 0.46], rug: 0.95 },
  reboco: { cor: [0.86, 0.84, 0.80], rug: 0.9 },
  laje: { cor: [0.93, 0.92, 0.89], rug: 0.85 },
  madeira: { cor: [0.36, 0.19, 0.09], rug: 0.6 },
  vidro: { cor: [0.04, 0.07, 0.09], rug: 0.05, met: 0.35 },
  aluminio: { cor: [0.025, 0.025, 0.025], rug: 0.4, met: 0.5 },
  grama: { cor: [0.12, 0.27, 0.07], rug: 1 },
  arbusto: { cor: [0.05, 0.16, 0.04], rug: 1 },
  piso: { cor: [0.62, 0.60, 0.56], rug: 0.9 },
  tronco: { cor: [0.22, 0.14, 0.08], rug: 1 },
};

function malha() {
  const grupos = {};
  const add = (mat, x0, y0, z0, x1, y1, z1) => {
    const g = (grupos[mat] ||= { p: [], n: [], i: [] });
    const faces = [
      [[1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]],
      [[-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]],
      [[0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]],
      [[0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]],
      [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]],
      [[0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]],
    ];
    for (const [n, vs] of faces) {
      const b = g.p.length / 3;
      for (const v of vs) { g.p.push(...v); g.n.push(...n); }
      g.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  };
  return { grupos, add };
}

function glb(grupos) {
  const nomes = Object.keys(grupos);
  const partes = [];
  let off = 0;
  const bufferViews = [], accessors = [], materials = [], primitives = [];
  const push = (arr, Tipo, alvo) => {
    const buf = Buffer.from(new Tipo(arr).buffer);
    const pad = (4 - (buf.length % 4)) % 4;
    partes.push(buf, Buffer.alloc(pad));
    bufferViews.push({ buffer: 0, byteOffset: off, byteLength: buf.length, target: alvo });
    off += buf.length + pad;
    return bufferViews.length - 1;
  };
  nomes.forEach((nome, k) => {
    const g = grupos[nome], m = MAT[nome];
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let j = 0; j < g.p.length; j += 3) for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], g.p[j + a]); max[a] = Math.max(max[a], g.p[j + a]); }
    const vp = push(g.p, Float32Array, 34962), vn = push(g.n, Float32Array, 34962), vi = push(g.i, Uint16Array, 34963);
    accessors.push({ bufferView: vp, componentType: 5126, count: g.p.length / 3, type: 'VEC3', min, max });
    accessors.push({ bufferView: vn, componentType: 5126, count: g.n.length / 3, type: 'VEC3' });
    accessors.push({ bufferView: vi, componentType: 5123, count: g.i.length, type: 'SCALAR' });
    materials.push({ name: nome, pbrMetallicRoughness: { baseColorFactor: [...m.cor, 1], metallicFactor: m.met || 0, roughnessFactor: m.rug } });
    primitives.push({ attributes: { POSITION: k * 3, NORMAL: k * 3 + 1 }, indices: k * 3 + 2, material: k });
  });
  const bin = Buffer.concat(partes);
  const json = {
    asset: { version: '2.0', generator: 'Impera showroom' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives }], materials, accessors, bufferViews,
    buffers: [{ byteLength: bin.length }],
  };
  let js = Buffer.from(JSON.stringify(json));
  js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const cab = Buffer.alloc(12);
  cab.writeUInt32LE(0x46546c67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const c1 = Buffer.alloc(8); c1.writeUInt32LE(js.length, 0); c1.writeUInt32LE(0x4e4f534a, 4);
  const c2 = Buffer.alloc(8); c2.writeUInt32LE(bin.length, 0); c2.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([cab, c1, js, c2, bin]);
}

// Lote de referência: 9 m de frente × 30 m de fundo, frente em z = +11.
const LX = 4.5, ZF = 11, ZT = -19;

function tapume() {
  const { grupos, add } = malha();
  const h = 2.2, e = 0.06, b = -3;
  add('tapume', -LX, b, ZT, LX, h, ZT + e);
  add('tapume', -LX, b, ZF - e, -1.6, h, ZF);
  add('tapume', 1.6, b, ZF - e, LX, h, ZF);
  add('tapume', -LX, b, ZT, -LX + e, h, ZF);
  add('tapume', LX - e, b, ZT, LX, h, ZF);
  // faixa dourada da marca
  add('faixa', -LX - 0.01, 1.82, ZF - 0.02, -1.6, 1.94, ZF + 0.01);
  add('faixa', 1.6, 1.82, ZF - 0.02, LX + 0.01, 1.94, ZF + 0.01);
  add('faixa', -LX - 0.01, 1.82, ZT, -LX + 0.07, 1.94, ZF);
  add('faixa', LX - 0.07, 1.82, ZT, LX + 0.01, 1.94, ZF);
  // portão de obra
  add('aluminio', -1.6, 0, ZF - 0.04, 1.6, 2.1, ZF - 0.01);
  return grupos;
}

function terreno() {
  const { grupos, add } = malha();
  // platô: o aterro desce abaixo do nível para assentar a casa em terrenos inclinados
  add('terra', -LX + 0.1, -4, ZT + 0.1, LX - 0.1, 0.06, ZF - 0.1);
  return grupos;
}

function fundacao() {
  const { grupos, add } = malha();
  add('concreto', -3.8, -1.2, -6.2, 3.8, 0.35, 6.2);
  return grupos;
}

function paredes(sobrado) {
  const { grupos, add } = malha();
  add('reboco', -3.6, 0.35, -6, 3.6, 3.35, 6);
  if (sobrado) add('reboco', -3.6, 3.6, -4.2, 3.6, 6.4, 4.6);
  else add('reboco', -3.6, 3.35, 1.4, -0.4, 4.6, 6);
  return grupos;
}

function cobertura(sobrado) {
  const { grupos, add } = malha();
  const laje = (x0, y, z0, x1, z1) => {
    add('laje', x0, y, z0, x1, y + 0.25, z1);
    const t = 0.15, hp = 0.45;
    add('laje', x0, y + 0.25, z0, x1, y + 0.25 + hp, z0 + t);
    add('laje', x0, y + 0.25, z1 - t, x1, y + 0.25 + hp, z1);
    add('laje', x0, y + 0.25, z0, x0 + t, y + 0.25 + hp, z1);
    add('laje', x1 - t, y + 0.25, z0, x1, y + 0.25 + hp, z1);
  };
  laje(-3.9, 3.35, -6.3, 3.9, 6.3);
  if (sobrado) laje(-3.85, 6.4, -4.45, 3.85, 4.85);
  else laje(-3.8, 4.6, 1.2, -0.2, 6.25);
  // marquise da entrada
  add('laje', -0.2, 3.0, 6.0, 3.9, 3.22, 7.6);
  return grupos;
}

function esquadrias(sobrado) {
  const { grupos, add } = malha();
  const zf = 6, d = 0.08;
  const janelaFrente = (x0, y0, x1, y1, z = zf) => {
    add('vidro', x0, y0, z, x1, y1, z + d);
    add('aluminio', x0 - 0.06, y0 - 0.06, z, x1 + 0.06, y0, z + d + 0.02);
    add('aluminio', x0 - 0.06, y1, z, x1 + 0.06, y1 + 0.06, z + d + 0.02);
    add('aluminio', x0 - 0.06, y0, z, x0, y1, z + d + 0.02);
    add('aluminio', x1, y0, z, x1 + 0.06, y1, z + d + 0.02);
    const n = Math.max(1, Math.round((x1 - x0) / 1.2));
    for (let k = 1; k < n; k++) { const x = x0 + ((x1 - x0) * k) / n; add('aluminio', x - 0.025, y0, z, x + 0.025, y1, z + d + 0.02); }
  };
  const janelaLado = (lado, z0, y0, z1, y1) => {
    const x = lado * 3.6, a = Math.min(x, x + lado * d), b = Math.max(x, x + lado * d);
    add('vidro', a, y0, z0, b, y1, z1);
    add('aluminio', Math.min(x, x + lado * (d + 0.02)), y1, z0 - 0.05, Math.max(x, x + lado * (d + 0.02)), y1 + 0.06, z1 + 0.05);
  };
  // porta de entrada em madeira
  add('madeira', 0.5, 0.35, zf, 1.7, 2.75, zf + 0.1);
  if (sobrado) {
    janelaFrente(-3.1, 0.9, -0.3, 2.7);
    janelaFrente(2.1, 1.2, 3.3, 2.6);
    janelaFrente(-3.1, 4.1, 3.1, 5.9, 4.6);
    add('aluminio', -3.4, 4.0, 4.6, 3.4, 4.05, 5.6);
    add('vidro', -3.4, 4.05, 5.55, 3.4, 5.0, 5.6);
    janelaLado(1, -3.4, 4.3, -0.6, 5.7); janelaLado(-1, -3.4, 4.3, -0.6, 5.7);
  } else {
    janelaFrente(-3.1, 0.6, -0.9, 4.2);
    janelaFrente(2.1, 1.2, 3.3, 2.6);
    add('madeira', -3.68, 0.35, 1.4, -3.6, 4.6, 6); // painel ripado lateral
    for (let z = 1.55; z < 5.9; z += 0.3) add('madeira', -3.74, 0.35, z, -3.68, 4.6, z + 0.12);
  }
  // fundos: porta de correr grande
  add('vidro', -3.0, 0.4, -6.08, 2.6, 2.95, -6);
  add('aluminio', -3.06, 2.95, -6.1, 2.66, 3.02, -6);
  // laterais
  janelaLado(1, -4.2, 1.2, -1.6, 2.6); janelaLado(1, -0.4, 1.2, 1.6, 2.6);
  janelaLado(-1, -4.2, 1.2, -1.6, 2.6);
  return grupos;
}

function acabamento() {
  const { grupos, add } = malha();
  add('grama', -LX + 0.1, 0, ZT + 0.1, LX - 0.1, 0.09, ZF - 0.1);
  add('piso', 1.0, 0.0, 6.2, 4.3, 0.12, ZF - 0.1); // garagem descoberta
  add('piso', 0.6, 0.0, 6.2, 1.6, 0.12, ZF - 0.1); // caminho
  add('piso', -3.9, 0.0, -9.5, 3.9, 0.12, -6.2); // área gourmet nos fundos
  add('piso', -LX + 0.1, 0, ZF - 0.35, 0.4, 0.9, ZF - 0.1); // muro baixo
  // arbustos e uma árvore
  for (const [x, z] of [[-3.6, 8.4], [-2.4, 9.6], [-1.2, 8.2], [-3.8, -13], [3.6, -15]]) add('arbusto', x - 0.45, 0.08, z - 0.45, x + 0.45, 0.95, z + 0.45);
  add('tronco', -2.15, 0, -15.15, -1.85, 2.4, -14.85);
  add('arbusto', -3.3, 2.0, -16.3, -0.7, 4.6, -13.7);
  add('arbusto', -2.8, 4.6, -15.8, -1.2, 5.4, -14.2);
  return grupos;
}

export function gerarModelosCasa() {
  return {
    'tapume': glb(tapume()),
    'terreno': glb(terreno()),
    'fundacao': glb(fundacao()),
    'terrea-paredes': glb(paredes(false)),
    'terrea-cobertura': glb(cobertura(false)),
    'terrea-esquadrias': glb(esquadrias(false)),
    'sobrado-paredes': glb(paredes(true)),
    'sobrado-cobertura': glb(cobertura(true)),
    'sobrado-esquadrias': glb(esquadrias(true)),
    'acabamento': glb(acabamento()),
  };
}
