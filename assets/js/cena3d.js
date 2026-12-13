/* Impera — cena 3D do sobrevoo (WebGL2, sem bibliotecas).
   Relevo de morros da Zona da Mata, loteamento gerado a partir da mesma planta da tela,
   casas nos lotes vendidos, árvores, lago, sombras do pôr do sol e câmera de drone em loop.
   API: Cena3D.iniciar(canvas) -> { carregar(cfg), focar(lote|null), quadro(t), capturar(vista), tamanho() } */
(() => {
  /* ---------- matemática ---------- */
  const V = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  };
  const M = {
    persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; },
    ortho(r, n, f) { return [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]; },
    look(e, c, up) {
      const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1];
    },
    mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
    inv(m) {
      const a = m, o = new Array(16);
      const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6];
      const b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
      const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
      o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
      o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
      o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
      o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
      return o;
    },
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* ---------- ruído ---------- */
  function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function ruido(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
  }
  const fbm = (x, y) => ruido(x, y) * 0.55 + ruido(x * 2.1, y * 2.1) * 0.3 + ruido(x * 4.3, y * 4.3) * 0.15;

  /* ---------- cores (sRGB -> linear) ---------- */
  const lin = (hex) => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((c) => Math.pow(c, 2.2)); };
  const varia = (c, rnd, a = 0.12) => { const k = 1 + (rnd() - 0.5) * a; return [c[0] * k, c[1] * k, c[2] * k]; };
  const C = {
    grama: lin('#5f8a3a'), pasto: lin('#9a9a4c'), mata: lin('#2a4726'), terra: lin('#9a7550'),
    asfalto: lin('#3a3a3c'), calcada: lin('#c9c3b6'), meioFio: lin('#e8e4da'),
    loteDisp: lin('#7fae5f'), loteRes: lin('#c9a25e'), loteVend: lin('#5e8a45'),
    parede: [lin('#f1ece2'), lin('#e8dccb'), lin('#f6f3ee'), lin('#d9d2c4')],
    telhado: [lin('#8a4b34'), lin('#3d3a38'), lin('#7a4230'), lin('#4c4844')],
    vidro: lin('#2d3a40'), madeira: lin('#5a3a24'), pedra: lin('#e3e0d8'), agua: lin('#2a4a52'),
    copa: [lin('#2f5a2c'), lin('#3e6b33'), lin('#4c7a3a'), lin('#24481f'), lin('#5d7f3a')], tronco: lin('#4a3424'),
    ouro: lin('#c9a25e'), quadra: lin('#4a7a52'), piscina: lin('#3f8fa0'), areia: lin('#cbb991'),
  };

  /* ---------- construtor de geometria ---------- */
  class Geo {
    constructor() { this.d = []; }
    v(p, n, c, e = 0) { this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], e); }
    tri(a, b, c, cor, e = 0) { const n = V.norm(V.cross(V.sub(b, a), V.sub(c, a))); this.v(a, n, cor, e); this.v(b, n, cor, e); this.v(c, n, cor, e); }
    quad(a, b, c, d, cor, e = 0) { this.tri(a, b, c, cor, e); this.tri(a, c, d, cor, e); }
    caixa(x0, y0, z0, x1, y1, z1, cor, topo = cor, e = 0) {
      const p = (x, y, z) => [x, y, z];
      this.quad(p(x0, y1, z0), p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), topo, e);
      this.quad(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), cor, e);
      this.quad(p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), cor, e);
      this.quad(p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), cor, e);
      this.quad(p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0), cor, e);
    }
    // copa de árvore: icosaedro achatado
    copa(cx, cy, cz, r, ry, cor) {
      const t = (1 + Math.sqrt(5)) / 2;
      const vs = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => {
        const n = V.norm(v); return [cx + n[0] * r, cy + n[1] * ry, cz + n[2] * r];
      });
      const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
      for (const [a, b, c] of f) this.tri(vs[a], vs[b], vs[c], cor);
    }
    arvore(x, y, z, s, rnd) {
      const cor = varia(C.copa[Math.floor(rnd() * C.copa.length)], rnd, 0.25);
      this.caixa(x - 0.18 * s, y, z - 0.18 * s, x + 0.18 * s, y + 2.2 * s, z + 0.18 * s, C.tronco);
      this.copa(x, y + 3.4 * s, z, 2.2 * s, 2.0 * s, cor);
    }
    palmeira(x, y, z, s) {
      this.caixa(x - 0.2, y, z - 0.2, x + 0.2, y + 7 * s, z + 0.2, lin('#7a6a55'));
      const top = [x, y + 7 * s, z];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2, d = 3.6 * s;
        const ponta = [x + Math.cos(a) * d, y + 5.6 * s, z + Math.sin(a) * d];
        const lado = [Math.cos(a + 1.57) * 0.7, 0, Math.sin(a + 1.57) * 0.7];
        this.tri(top, V.add(V.mul(V.add(top, ponta), 0.5), lado), ponta, C.copa[1]);
        this.tri(top, ponta, V.sub(V.mul(V.add(top, ponta), 0.5), lado), C.copa[2]);
      }
    }
    get dados() { return new Float32Array(this.d); }
  }

  /* ---------- shaders ---------- */
  const VS = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aE;
  uniform mat4 uVP, uLVP; uniform float uEsc, uBaseY, uDesl; out vec3 vW, vN, vC; out float vE; out vec4 vL;
  void main(){ vec3 p=aP; p.y=uBaseY+(p.y-uBaseY)*uEsc+uDesl; vW=p; vN=aN; vC=aC; vE=aE; vL=uLVP*vec4(p,1.); gl_Position=uVP*vec4(p,1.); }`;
  const COMUM = `
  uniform vec3 uSol, uSolCor, uCam, uCeu, uChao, uNevA, uNevB; uniform float uNev;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  vec3 neblina(vec3 rd){ return mix(uNevA, uNevB, pow(max(dot(rd,uSol),0.),3.)); }
  vec3 saida(vec3 c){ return pow(aces(c), vec3(1./2.2)); }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vW, vN, vC; in float vE; in vec4 vL; out vec4 o;
  uniform sampler2DShadow uSM; ${COMUM}
  float sombra(float ndl){ vec3 p=vL.xyz/vL.w*.5+.5; float bias=max(.004*(1.-ndl),.0009); if(any(lessThan(p.xy,vec2(0.)))||any(greaterThan(p.xy,vec2(1.)))) return 1.;
    vec2 t=1./vec2(textureSize(uSM,0)); float s=0.;
    for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture(uSM, vec3(p.xy+vec2(i,j)*t*1.2, p.z-bias));
    return s/9.; }
  void main(){
    vec3 n=normalize(vN), v=normalize(uCam-vW), c=vC, col;
    float sh=sombra(max(dot(n,uSol),0.));
    if(vE>1.5){
      vec3 r=reflect(-v,vec3(0,1,0));
      vec3 ceu=mix(neblina(r), uCeu*1.6, clamp(r.y*1.6,0.,1.));
      float fr=.03+.97*pow(1.-max(v.y,0.),5.);
      col=mix(c*.6, ceu, fr) + uSolCor*pow(max(dot(r,uSol),0.),300.)*6.*sh;
    } else {
      float ndl=max(dot(n,uSol),0.);
      vec3 amb=mix(uChao,uCeu,n.y*.5+.5);
      col=c*(uSolCor*ndl*sh+amb) + c*vE*vec3(2.2,1.4,.7);
      col*=1.12;
    }
    float d=length(vW-uCam);
    float f=1.-exp(-d*uNev);
    col=mix(col, neblina(-v), clamp(f,0.,1.));
    o=vec4(saida(col),1.);
  }`;
  const VS_SOMBRA = `#version 300 es
  layout(location=0) in vec3 aP; uniform mat4 uLVP; void main(){ gl_Position=uLVP*vec4(aP,1.); }`;
  const FS_SOMBRA = `#version 300 es
  precision mediump float; out vec4 o; void main(){ o=vec4(1.); }`;
  const VS_CEU = `#version 300 es
  out vec2 vP; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2)*2.-1.; vP=p; gl_Position=vec4(p,.9999,1.); }`;
  const FS_CEU = `#version 300 es
  precision highp float; in vec2 vP; out vec4 o; uniform mat4 uIVP; ${COMUM}
  void main(){
    vec4 a=uIVP*vec4(vP,-1.,1.), b=uIVP*vec4(vP,1.,1.);
    vec3 rd=normalize(b.xyz/b.w-a.xyz/a.w);
    vec3 h=neblina(rd);
    vec3 col=mix(h, vec3(.09,.17,.36), smoothstep(.0,.6,rd.y));
    float s=max(dot(rd,uSol),0.);
    col+=uSolCor*(pow(s,900.)*14.+pow(s,24.)*.25+pow(s,6.)*.08);
    if(rd.y<0.) col=h;
    o=vec4(saida(col),1.);
  }`;
  const VS_BRILHO = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=2) in vec3 aC; layout(location=3) in float aE;
  uniform mat4 uVP; out vec3 vC; out float vE; void main(){ vC=aC; vE=aE; gl_Position=uVP*vec4(aP,1.); }`;
  const FS_BRILHO = `#version 300 es
  precision mediump float; in vec3 vC; in float vE; out vec4 o; uniform float uPulso;
  void main(){ o=vec4(vC*(.75+.25*uPulso), vE*(.55+.45*uPulso)); }`;

  function programa(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nome = gl.getActiveUniform(p, i).name; u[nome] = gl.getUniformLocation(p, nome); }
    return { p, u };
  }

  /* ---------- mundo ---------- */
  const ESC = 0.3; // 1 unidade da planta = 0,3 m

  function montarMundo(cfg) {
    const rnd = window.Impera.prng((cfg.planta?.seed || 7) * 31 + (cfg.tipo === 'cristo' ? 5 : cfg.tipo === 'chale' ? 9 : 0));
    const g = new Geo();
    const tipo = cfg.tipo;
    const planta = cfg.planta ? window.Impera.gerarPlanta(cfg.planta) : null;
    const meiaW = planta ? (planta.W * ESC) / 2 : 0, meiaH = planta ? (planta.H * ESC) / 2 : 0;
    const P = (x, y) => [(x - 500) * ESC, (y - 320) * ESC]; // planta -> mundo (x,z)

    const alturaTopo = tipo === 'cristo' ? 95 : 0;
    const chalesPos = [];
    if (tipo === 'chale') for (let k = 0; k < 9; k++) { const a = -0.9 + k * 0.23; chalesPos.push([Math.cos(a) * 110 - 20, Math.sin(a) * 90 + 10]); }
    const chaleProximo = (x, z) => chalesPos.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 16);

    // relevo
    function altura(x, z) {
      const r = Math.hypot(x * 0.85, z * 1.15);
      let h = 70 * smooth(170, 700, r) + 40 * smooth(500, 1300, r);
      h += 16 * Math.sin(x * 0.0105 + 0.7) * Math.cos(z * 0.0088 - 0.4) * smooth(120, 400, r);
      h += 22 * (fbm(x * 0.004 + 10, z * 0.004 - 3) - 0.5) * smooth(100, 380, r);
      h += 2.5 * (fbm(x * 0.03, z * 0.03) - 0.5);
      if (tipo === 'cristo') h += 95 * Math.exp(-(x * x + z * z) / (2 * 75 * 75)) - 20 * smooth(60, 260, r);
      if (tipo === 'chale') h += 0.22 * Math.max(0, -z + 40);
      if (planta) {
        const dx = Math.max(0, Math.abs(x) - meiaW - 14), dz = Math.max(0, Math.abs(z) - meiaH - 14);
        const m = 1 - smooth(0, 70, Math.hypot(dx, dz));
        h = lerp(h, 0, m);
      }
      if (tipo === 'cristo') { const d = Math.hypot(x, z); h = lerp(h, alturaTopo, 1 - smooth(22, 34, d)); }
      return h;
    }

    const N = 170, TAM = 1700, passo = TAM / N;
    const H = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H.push(altura(-TAM / 2 + i * passo, -TAM / 2 + j * passo));
    const hAt = (i, j) => H[j * (N + 1) + i];
    const corTerreno = (x, z, y, ny) => {
      const f = fbm(x * 0.006 + 40, z * 0.006 + 40);
      let c = lerp3(C.grama, C.pasto, smooth(0.45, 0.75, fbm(x * 0.01 - 9, z * 0.01)));
      if (ny < 0.9) c = lerp3(c, C.terra, smooth(0.9, 0.75, ny) * 0.5);
      const mata = mataEm(x, z);
      if (mata > 0) c = lerp3(c, C.mata, mata);
      return varia(c, () => hash(x * 0.37, z * 0.71), 0.1 + 0 * f + 0 * y);
    };
    function mataEm(x, z) {
      if (planta && Math.abs(x) < meiaW + 30 && Math.abs(z) < meiaH + 30) return 0;
      if (tipo === 'cristo' && Math.hypot(x, z) < 40) return 0;
      const n = fbm(x * 0.0075 + 3, z * 0.0075 - 7);
      let lim = tipo === 'chale' ? 0.38 : 0.52;
      return smooth(lim, lim + 0.06, n);
    }
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const pts = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => {
          const x = -TAM / 2 + a * passo, z = -TAM / 2 + b * passo, y = hAt(a, b);
          const nx = hAt(Math.max(a - 1, 0), b) - hAt(Math.min(a + 1, N), b), nz = hAt(a, Math.max(b - 1, 0)) - hAt(a, Math.min(b + 1, N));
          const n = V.norm([nx, 2 * passo, nz]);
          return { p: [x, y, z], n, c: corTerreno(x, z, y, n[1]) };
        });
        const [a, b, c, d] = pts;
        for (const t of [[a, d, c], [a, c, b]]) for (const q of t) g.v(q.p, q.n, q.c);
      }
    }
    // cordilheira distante
    for (let k = 0; k < 96; k++) {
      const a0 = (k / 96) * Math.PI * 2, a1 = ((k + 1) / 96) * Math.PI * 2, R = 1500;
      const hh = (a) => 140 + 120 * fbm(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + 5);
      const p0 = [Math.cos(a0) * R, -20, Math.sin(a0) * R], p1 = [Math.cos(a1) * R, -20, Math.sin(a1) * R];
      const t0 = [Math.cos(a0) * (R + 60), hh(a0), Math.sin(a0) * (R + 60)], t1 = [Math.cos(a1) * (R + 60), hh(a1), Math.sin(a1) * (R + 60)];
      g.quad(p0, t0, t1, p1, C.mata);
    }

    // árvores espalhadas pela mata
    const alt = (x, z) => altura(x, z);
    const nArv = tipo === 'chale' ? 4200 : 3400;
    for (let k = 0; k < nArv * 4; k++) {
      const x = (rnd() - 0.5) * 1300, z = (rnd() - 0.5) * 1300;
      const m = mataEm(x, z);
      if (m < 0.5 || rnd() > m) continue;
      if (tipo === 'chale' && chaleProximo(x, z)) continue;
      g.arvore(x, alt(x, z) - 0.5, z, 1.4 + rnd() * 1.3, rnd);
    }
    // árvores isoladas no pasto
    for (let k = 0; k < 260; k++) {
      const x = (rnd() - 0.5) * 900, z = (rnd() - 0.5) * 900;
      if (mataEm(x, z) > 0) continue;
      if (planta && Math.abs(x) < meiaW + 20 && Math.abs(z) < meiaH + 20) continue;
      if (tipo === 'cristo' && Math.hypot(x, z) < 45) continue;
      if (tipo === 'chale' && chaleProximo(x, z)) continue;
      g.arvore(x, alt(x, z) - 0.4, z, 1.2 + rnd() * 1.2, rnd);
    }

    let foco = { alvo: [0, 0, 0], raio: 250, alturaCam: 105 };
    const lotesMundo = {};

    /* --- loteamento --- */
    if (planta) {
      const y0 = 0.05;
      const [gx0, gz0] = P(planta.pad - 14, planta.pad - 14), [gx1, gz1] = P(planta.W - planta.pad + 14, planta.H - planta.pad + 14);
      g.caixa(gx0, -0.5, gz0, gx1, y0, gz1, C.asfalto);
      // canteiro central da avenida com palmeiras imperiais
      if (planta.linhas > 1) {
        const [, zc] = P(0, planta.pad + planta.ch + planta.rua / 2);
        g.caixa(gx0 + 4, y0, zc - 1.2, gx1 - 4, y0 + 0.25, zc + 1.2, C.grama, C.grama);
        for (let x = gx0 + 10; x < gx1 - 6; x += 16) g.palmeira(x, y0 + 0.25, zc, 1.3);
      }
      for (const q of planta.quadras) {
        const [x0, z0] = P(q.x, q.y), [x1, z1] = P(q.x + q.w, q.y + q.h);
        g.caixa(x0 - 2.4, y0, z0 - 2.4, x1 + 2.4, y0 + 0.22, z1 + 2.4, C.meioFio, C.calcada);
        // árvores de calçada
        for (let x = x0 + 3; x < x1 - 2; x += 13) { g.arvore(x, y0 + 0.2, z0 - 1.4, 0.75, rnd); g.arvore(x + 6, y0 + 0.2, z1 + 1.4, 0.75, rnd); }
        for (const l of q.lotes) {
          const [lx0, lz0] = P(l.x, l.y), [lx1, lz1] = P(l.x + l.w, l.y + l.h);
          const yl = y0 + 0.22, ins = 0.35;
          const cor = varia(l.status === 'disp' ? C.loteDisp : l.status === 'res' ? C.loteRes : C.loteVend, rnd, 0.1);
          g.caixa(lx0 + ins, yl, lz0 + ins, lx1 - ins, yl + 0.18, lz1 - ins, cor, cor);
          lotesMundo[l.id] = { x0: lx0 + ins, z0: lz0 + ins, x1: lx1 - ins, z1: lz1 - ins, y: yl + 0.18, frente: l.frente };
          if (l.status === 'vend') casa(g, lx0, lz0, lx1, lz1, yl + 0.18, l.frente === 'cima' ? -1 : 1, l.casa, rnd);
          else if (l.status === 'res') {
            // estacas de demarcação
            for (const [sx, sz] of [[lx0 + 0.8, lz0 + 0.8], [lx1 - 0.8, lz0 + 0.8], [lx0 + 0.8, lz1 - 0.8], [lx1 - 0.8, lz1 - 0.8]]) g.caixa(sx - 0.08, yl, sz - 0.08, sx + 0.08, yl + 1.1, sz + 0.08, C.ouro);
          }
        }
      }
      for (const e of planta.especiais) {
        const [x0, z0] = P(e.x, e.y), [x1, z1] = P(e.x + e.w, e.y + e.h);
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
        g.caixa(x0 - 2.4, y0, z0 - 2.4, x1 + 2.4, y0 + 0.22, z1 + 2.4, C.meioFio, C.calcada);
        g.caixa(x0, y0 + 0.22, z0, x1, y0 + 0.4, z1, C.grama, varia(C.grama, rnd));
        if (e.tipo === 'verde') {
          for (let k = 0; k < 70; k++) g.arvore(x0 + 4 + rnd() * (w - 8), y0 + 0.4, z0 + 4 + rnd() * (d - 8), 1.1 + rnd() * 1.1, rnd);
          // caminho em curva
          for (let k = 0; k < 24; k++) { const t = k / 23, px = lerp(x0 + 3, x1 - 3, t), pz = cz + Math.sin(t * 5) * d * 0.25; g.caixa(px - 1.4, y0 + 0.4, pz - 1.1, px + 1.4, y0 + 0.48, pz + 1.1, C.areia); }
        } else if (e.tipo === 'lago') {
          g.caixa(x0, y0 + 0.4, z0, x1, y0 + 0.42, z1, C.grama);
          const seg = 48, rx = w * 0.44, rz = d * 0.4;
          const borda = (a, k) => { const n = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5); return [cx + Math.cos(a) * rx * n * k, z0 + d / 2 + Math.sin(a) * rz * n * k]; };
          for (let s = 0; s < seg; s++) {
            const a0 = (s / seg) * Math.PI * 2, a1 = ((s + 1) / seg) * Math.PI * 2;
            const [ax, az] = borda(a0, 1.08), [bx, bz] = borda(a1, 1.08), [cx0, cz0] = borda(a0, 1), [cx1, cz1] = borda(a1, 1);
            g.quad([ax, y0 + 0.44, az], [bx, y0 + 0.44, bz], [cx1, y0 + 0.44, cz1], [cx0, y0 + 0.44, cz0], C.areia);
            g.tri([cx, y0 + 0.46, cz], [cx1, y0 + 0.46, cz1], [cx0, y0 + 0.46, cz0], C.agua, 2);
          }
          // deck
          g.caixa(cx - 2, y0 + 0.5, z0 + d / 2 + rz * 0.6, cx + 2, y0 + 0.9, z0 + d / 2 + rz * 1.25, C.madeira);
          for (let k = 0; k < 30; k++) { const a = rnd() * Math.PI * 2; const [tx, tz] = borda(a, 1.25 + rnd() * 0.25); g.arvore(tx, y0 + 0.4, tz, 0.9 + rnd() * 0.8, rnd); }
        } else if (e.tipo === 'lazer') {
          g.caixa(x0 + w * 0.12, y0 + 0.4, z0 + d * 0.2, x0 + w * 0.5, y0 + 0.5, z0 + d * 0.55, C.pedra);
          g.caixa(x0 + w * 0.15, y0 + 0.5, z0 + d * 0.24, x0 + w * 0.47, y0 + 0.52, z0 + d * 0.51, C.piscina, C.piscina, 2);
          g.caixa(x0 + w * 0.58, y0 + 0.4, z0 + d * 0.15, x0 + w * 0.88, y0 + 0.5, z0 + d * 0.8, C.quadra);
          g.caixa(x0 + w * 0.12, y0 + 0.4, z0 + d * 0.66, x0 + w * 0.42, y0 + 3.6, z0 + d * 0.86, C.parede[0], C.parede[0]);
          g.caixa(x0 + w * 0.1, y0 + 3.6, z0 + d * 0.63, x0 + w * 0.44, y0 + 4.0, z0 + d * 0.89, C.madeira);
          for (let k = 0; k < 14; k++) g.arvore(x0 + 3 + rnd() * (w - 6), y0 + 0.4, z0 + d * 0.92 + rnd() * 2, 0.9, rnd);
        }
      }
      if (planta.portaria) {
        const [px, pz] = P(planta.portaria.x - 6, planta.portaria.y);
        g.caixa(px - 6, y0, pz - 4, px + 2, y0 + 3.4, pz + 4, C.parede[2]);
        g.caixa(px - 7, y0 + 3.4, pz - 5, px + 3, y0 + 3.8, pz + 5, C.telhado[1]);
        // muro do condomínio
        const m = 0.25, hM = 2.4;
        g.caixa(gx0 - 1, 0, gz0 - 1, gx1 + 1, hM, gz0 - 1 + m, C.parede[3]);
        g.caixa(gx0 - 1, 0, gz1 + 1 - m, gx1 + 1, hM, gz1 + 1, C.parede[3]);
        g.caixa(gx1 + 1 - m, 0, gz0 - 1, gx1 + 1, hM, gz1 + 1, C.parede[3]);
        g.caixa(gx0 - 1, 0, gz0 - 1, gx0 - 1 + m, hM, pz - 6, C.parede[3]);
        g.caixa(gx0 - 1, 0, pz + 6, gx0 - 1 + m, hM, gz1 + 1, C.parede[3]);
      }
      foco = { alvo: [0, 0, 0], raio: Math.max(meiaW, meiaH) * 1.9, alturaCam: 72 };
    }

    /* --- chalés --- */
    if (tipo === 'chale') {
      // estrada de cascalho
      for (let k = 0; k < 60; k++) {
        const a = -1.05 + k * 0.038, x = Math.cos(a) * 95 - 20, z = Math.sin(a) * 77 + 10;
        g.caixa(x - 2.2, alt(x, z) - 0.2, z - 2.2, x + 2.2, alt(x, z) + 0.15, z + 2.2, C.areia);
      }
      for (const [cx, cz] of chalesPos) {
        const y = alt(cx, cz);
        const ang = Math.atan2(-cz + 10, -cx - 20); // frente voltada para o vale
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const L = (u, v, h) => [cx + u * ca - v * sa, y + h, cz + u * sa + v * ca];
        g.caixa(cx - 7, y - 2, cz - 7, cx + 7, y + 0.6, cz + 7, C.madeira);
        const w = 4.2, comp = 6, h = 8.5;
        // telhado em A (duas águas até o chão)
        g.quad(L(-comp, -w, 0.6), L(comp, -w, 0.6), L(comp, 0, h), L(-comp, 0, h), C.telhado[1]);
        g.quad(L(comp, w, 0.6), L(-comp, w, 0.6), L(-comp, 0, h), L(comp, 0, h), C.telhado[1]);
        // fachada de vidro iluminada e fundo
        g.tri(L(comp, -w, 0.6), L(comp, w, 0.6), L(comp, 0, h), lin('#f2c98a'), 0.9);
        g.tri(L(-comp, w, 0.6), L(-comp, -w, 0.6), L(-comp, 0, h), C.madeira);
        // deck
        g.caixa(Math.min(L(comp, -w, 0)[0], L(comp + 3, w, 0)[0]), y + 0.1, Math.min(L(comp, -w, 0)[2], L(comp + 3, w, 0)[2]), Math.max(L(comp, -w, 0)[0], L(comp + 3, w, 0)[0]), y + 0.7, Math.max(L(comp, -w, 0)[2], L(comp + 3, w, 0)[2]), C.madeira);
      }
      const mx = chalesPos.reduce((a, c) => a + c[0], 0) / chalesPos.length, mz = chalesPos.reduce((a, c) => a + c[1], 0) / chalesPos.length;
      foco = { alvo: [mx, alt(mx, mz) + 4, mz], raio: 150, alturaCam: 62 };
    }

    /* --- Cristo Redentor --- */
    if (tipo === 'cristo') {
      const y = alturaTopo;
      g.caixa(-24, y - 1, -24, 24, y + 0.3, 24, C.pedra, lin('#d8d2c4'));
      // estátua estilizada
      const br = lin('#ebe8e1');
      g.caixa(-3.5, y + 0.3, -3.5, 3.5, y + 7, 3.5, lin('#cfcac0'));
      g.caixa(-2.3, y + 7, -1.6, 2.3, y + 23, 1.6, br);
      g.caixa(-1.9, y + 23, -1.4, 1.9, y + 25.5, 1.4, br);
      g.caixa(-11, y + 21.2, -1.1, 11, y + 23.4, 1.1, br);
      g.copa(0, y + 27, 0, 1.4, 1.7, br);
      // pavilhões e mirante
      for (let k = 0; k < 5; k++) {
        const a = k * 1.25 + 0.4, r = 17, x = Math.cos(a) * r, z = Math.sin(a) * r;
        g.caixa(x - 3, y + 0.3, z - 2.5, x + 3, y + 3.4, z + 2.5, C.parede[k % 4]);
        g.caixa(x - 3.6, y + 3.4, z - 3.1, x + 3.6, y + 3.8, z + 3.1, C.madeira);
      }
      // cidade no vale (Muriaé)
      for (let k = 0; k < 1400; k++) {
        const x = 260 + rnd() * 700, z = (rnd() - 0.5) * 900;
        const hy = alt(x, z);
        if (mataEm(x, z) > 0.3 || hy > 40) continue;
        const s = 6 + rnd() * 8, hh = 3 + rnd() * (rnd() < 0.1 ? 22 : 6);
        g.caixa(x, hy - 1, z, x + s, hy + hh, z + s * (0.7 + rnd() * 0.6), C.parede[k % 4], C.telhado[k % 4]);
      }
      foco = { alvo: [0, y + 14, 0], raio: 150, alturaCam: 55 };
    }

    return { dados: g.dados, foco, lotesMundo, planta, alturaEm: altura };
  }
  const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  // casa térrea ou sobrado num lote vendido
  function casa(g, x0, z0, x1, z1, y, frente, sorteio, rnd) {
    const w = x1 - x0, d = z1 - z0;
    const cx = (x0 + x1) / 2;
    const larg = w * (0.62 + 0.12 * ((sorteio * 7) % 1)), prof = Math.min(13, d * 0.42);
    const recuo = 5 + (sorteio * 3) % 2;
    const zA = frente < 0 ? z0 + recuo : z1 - recuo - prof, zB = zA + prof;
    const sobrado = sorteio > 0.55, hh = sobrado ? 6.2 : 3.3;
    const parede = C.parede[Math.floor(sorteio * 13) % 4], tel = C.telhado[Math.floor(sorteio * 29) % 4];
    g.caixa(cx - larg / 2, y, zA, cx + larg / 2, y + hh, zB, parede, parede);
    // janelas (faixa escura na fachada)
    const zf = frente < 0 ? zA - 0.02 : zB + 0.02;
    for (const yy of sobrado ? [1.2, 4.1] : [1.2]) g.quad([cx - larg * 0.35, y + yy, zf], [cx + larg * 0.35, y + yy, zf], [cx + larg * 0.35, y + yy + 1.2, zf], [cx - larg * 0.35, y + yy + 1.2, zf].map((v) => v), C.vidro, 0);
    if (sorteio * 100 % 2 < 1) {
      // telhado de quatro águas
      const t = [cx, y + hh + 2.6, (zA + zB) / 2], a = [cx - larg / 2 - 0.6, y + hh, zA - 0.6], b = [cx + larg / 2 + 0.6, y + hh, zA - 0.6], c = [cx + larg / 2 + 0.6, y + hh, zB + 0.6], dd = [cx - larg / 2 - 0.6, y + hh, zB + 0.6];
      const t1 = [cx - larg * 0.12, t[1], t[2]], t2 = [cx + larg * 0.12, t[1], t[2]];
      g.quad(a, t1, t2, b, tel); g.quad(c, t2, t1, dd, tel); g.tri(b, t2, c, tel); g.tri(dd, t1, a, tel);
    } else {
      g.caixa(cx - larg / 2 - 0.5, y + hh, zA - 0.5, cx + larg / 2 + 0.5, y + hh + 0.45, zB + 0.5, lin('#5a5652'));
    }
    // árvore no quintal
    g.arvore(cx + (rnd() - 0.5) * w * 0.5, y, frente < 0 ? z1 - 4 : z0 + 4, 0.8, rnd);
  }

  /* ---------- casa simulada no lote escolhido (em fases de obra) ---------- */
  function montarCasa(L, tipo) {
    const w = L.x1 - L.x0, D = L.z1 - L.z0, fz = L.frente === 'cima' ? -1 : 1, zf = fz < 0 ? L.z0 : L.z1;
    const Z = (v) => zf - fz * v;
    const cx = (u0, u1, v0, v1, h0, h1, g, cor, topo = cor, e = 0) => {
      const za = Z(v0), zb = Z(v1);
      g.caixa(L.x0 + u0, L.y + h0, Math.min(za, zb), L.x0 + u1, L.y + h1, Math.max(za, zb), cor, topo, e);
    };
    const face = (u0, u1, v, h0, h1, g, cor, e) => {
      const z = Z(v) + fz * 0.03;
      const a = [L.x0 + u0, L.y + h0, z], b = [L.x0 + u1, L.y + h0, z], c = [L.x0 + u1, L.y + h1, z], d = [L.x0 + u0, L.y + h1, z];
      if (fz < 0) g.quad(a, b, c, d, cor, e); else g.quad(b, a, d, c, cor, e);
    };
    const rnd = window.Impera.prng(Math.round(L.x0 * 13 + L.z0 * 7));
    const r = 4.5, sob = tipo === 'sobrado', prof = sob ? 10 : 12;
    const terra = new Geo(), base = new Geo(), paredes = new Geo(), telhado = new Geo(), jardim = new Geo();
    const branco = lin('#f4f0e8'), pedra = lin('#8f8a82'), madeira = lin('#6b4a30'), brilho = lin('#f2c98a'), cinza = lin('#4c4844');
    cx(0.1, w - 0.1, 0.1, D - 0.1, -0.02, 0.06, terra, lin('#8a6a48'));
    cx(0.7, w - 0.7, r - 0.3, r + prof + 0.3, 0, 0.35, base, lin('#cfc9bd'));
    if (!sob) {
      cx(0.9, w * 0.68, r + 0.4, r + prof, 0.35, 3.5, paredes, branco);
      cx(w * 0.68, w - 0.9, r + 2, r + 8, 0.35, 3.0, paredes, pedra);
      face(1.5, w * 0.62, r + 0.4, 0.6, 3.0, paredes, brilho, 0.55);
      face(w * 0.7, w - 1.2, r + 2, 0.35, 2.6, paredes, madeira, 0);
      const hh = 3.5, a = [L.x0 + 0.3, L.y + hh, Z(r - 0.2)], b = [L.x0 + w * 0.68 + 0.6, L.y + hh, Z(r - 0.2)], c = [L.x0 + w * 0.68 + 0.6, L.y + hh, Z(r + prof + 0.6)], d = [L.x0 + 0.3, L.y + hh, Z(r + prof + 0.6)];
      const mx = L.x0 + (0.3 + w * 0.68 + 0.6) / 2, t1 = [mx, L.y + hh + 2.3, Z(r + prof * 0.35)], t2 = [mx, L.y + hh + 2.3, Z(r + prof * 0.7)];
      const tel = lin('#8a4b34');
      const tri = (p, q, s2) => (fz < 0 ? telhado.tri(p, q, s2, tel) : telhado.tri(p, s2, q, tel));
      tri(a, t1, b); tri(b, t1, t2); tri(b, t2, c); tri(c, t2, d); tri(d, t2, t1); tri(d, t1, a);
      cx(w * 0.66, w - 0.6, r + 1.7, r + 8.3, 3.0, 3.25, telhado, cinza);
    } else {
      cx(0.9, w - 0.9, r, r + prof, 0.35, 3.3, paredes, branco);
      cx(0.9, w * 0.72, r + 1.6, r + prof, 3.5, 6.4, paredes, lin('#e8dccb'));
      face(1.4, w * 0.55, r, 0.6, 3.0, paredes, brilho, 0.55);
      face(w * 0.6, w - 1.2, r, 0.35, 3.0, paredes, madeira, 0);
      face(1.4, w * 0.66, r + 1.6, 3.9, 5.9, paredes, brilho, 0.45);
      cx(0.6, w - 0.6, r - 0.4, r + prof + 0.3, 3.3, 3.5, telhado, cinza);
      cx(0.5, w * 0.72 + 0.4, r + 1.1, r + prof + 0.4, 6.4, 6.75, telhado, cinza);
    }
    cx(0.2, w - 0.2, 0.2, r - 0.4, 0.06, 0.14, jardim, lin('#6f9a4a'));
    cx(w * 0.7, w * 0.86, 0.15, r - 0.3, 0.14, 0.2, jardim, lin('#d8d2c4'));
    cx(0.3, w - 0.3, r + prof + 0.8, D - 0.3, 0.06, 0.14, jardim, lin('#6f9a4a'));
    if (sob) cx(w * 0.22, w * 0.78, r + prof + 2, r + prof + 6, 0.14, 0.22, jardim, C.piscina, C.piscina, 2);
    for (const [u, v, s] of [[w * 0.22, r * 0.5, 0.7], [w * 0.5, D - 4, 0.9], [w * 0.15, D - 9, 0.75]]) jardim.arvore(L.x0 + u, L.y + 0.1, Z(v), s, rnd);
    return [
      { g: terra, a: 0, b: 0.35, modo: 'esc' },
      { g: base, a: 0.25, b: 0.7, modo: 'esc' },
      { g: paredes, a: 0.6, b: 1.9, modo: 'esc' },
      { g: telhado, a: 1.8, b: 2.5, modo: 'cai' },
      { g: jardim, a: 2.4, b: 3.1, modo: 'esc' },
    ];
  }
  const quique = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };

  /* ---------- motor ---------- */
  function iniciar(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const pMesh = programa(gl, VS, FS), pSombra = programa(gl, VS_SOMBRA, FS_SOMBRA), pCeu = programa(gl, VS_CEU, FS_CEU), pBrilho = programa(gl, VS_BRILHO, FS_BRILHO);
    const vao = gl.createVertexArray(), vbo = gl.createBuffer();
    const vaoB = gl.createVertexArray(), vboB = gl.createBuffer();
    const vaoC = gl.createVertexArray(), vboC = gl.createBuffer();
    for (const [va, vb] of [[vao, vbo], [vaoB, vboB], [vaoC, vboC]]) {
      gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      const st = 40;
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, st, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, st, 24);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, st, 36);
    }
    gl.bindVertexArray(null);
    const vaoVazio = gl.createVertexArray();

    // mapa de sombras
    const SM = 2048;
    const texSM = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texSM);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texSM, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const sol = V.norm([0.78, 0.2, -0.55]);
    const luz = { sol, solCor: [3.1, 2.15, 1.25], ceu: [0.2, 0.27, 0.4], chao: [0.12, 0.1, 0.07], nevA: [0.74, 0.64, 0.6], nevB: [1.6, 0.95, 0.5], nev: 0.00042 };

    let n = 0, mundo = null, LVP = null;
    const cam = { ang: 0.6, alvo: [0, 0, 0], raio: 250, alt: 105 };
    const desejado = { alvo: [0, 0, 0], raio: 250, alt: 105 };
    let lote = null, ultimoT = 0, loteAtual = null, obra = null, tipoCasa = 'terrea';
    function construir() {
      if (!loteAtual || !mundo || loteAtual.status === 'vend' || !mundo.lotesMundo[loteAtual.id]) { obra = null; return; }
      const fases = montarCasa(mundo.lotesMundo[loteAtual.id], tipoCasa);
      let total = 0; const partes = fases.map((f) => { const d = f.g.dados; const o = { ...f, ini: total / 10, n: d.length / 10, d }; total += d.length; return o; });
      const tudo = new Float32Array(total); let off = 0;
      for (const f of partes) { tudo.set(f.d, off); off += f.d.length; delete f.d; delete f.g; }
      gl.bindBuffer(gl.ARRAY_BUFFER, vboC); gl.bufferData(gl.ARRAY_BUFFER, tudo, gl.DYNAMIC_DRAW);
      obra = { fases: partes, t0: null, baseY: mundo.lotesMundo[loteAtual.id].y };
    }
    function casa(tipo) { tipoCasa = tipo; construir(); }

    function carregar(cfg) {
      mundo = montarMundo(cfg);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, mundo.dados, gl.STATIC_DRAW);
      n = mundo.dados.length / 10;
      // sombras (a cena é estática: calculadas uma vez)
      const c = mundo.foco.alvo, R = 430;
      const olho = V.add(c, V.mul(sol, 800));
      LVP = M.mul(M.ortho(R, 10, 1700), M.look(olho, c, [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, SM, SM);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.5, 8);
      gl.useProgram(pSombra.p); gl.uniformMatrix4fv(pSombra.u.uLVP, false, LVP);
      gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, n);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      Object.assign(desejado, { alvo: [...mundo.foco.alvo], raio: mundo.foco.raio, alt: mundo.foco.alturaCam });
      Object.assign(cam, { alvo: [...mundo.foco.alvo], raio: mundo.foco.raio, alt: mundo.foco.alturaCam });
      focar(null);
      return mundo.planta;
    }

    function focar(l) {
      lote = l && mundo?.lotesMundo[l.id] ? mundo.lotesMundo[l.id] : null;
      loteAtual = lote ? l : null;
      construir();
      if (lote) {
        const cx = (lote.x0 + lote.x1) / 2, cz = (lote.z0 + lote.z1) / 2;
        Object.assign(desejado, { alvo: [cx, lote.y, cz], raio: 62, alt: 38 });
        const g = new Geo();
        const y = lote.y + 0.05;
        g.quad([lote.x0, y, lote.z0], [lote.x0, y, lote.z1], [lote.x1, y, lote.z1], [lote.x1, y, lote.z0], [1, 0.78, 0.4], 0.42);
        // feixe de luz
        const h = 26;
        const pts = [[lote.x0, lote.z0], [lote.x1, lote.z0], [lote.x1, lote.z1], [lote.x0, lote.z1]];
        for (let i = 0; i < 4; i++) {
          const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % 4];
          g.v([ax, y, az], [0, 1, 0], [1, 0.8, 0.45], 0.16); g.v([bx, y, bz], [0, 1, 0], [1, 0.8, 0.45], 0.16); g.v([bx, y + h, bz], [0, 1, 0], [1, 0.8, 0.45], 0);
          g.v([ax, y, az], [0, 1, 0], [1, 0.8, 0.45], 0.16); g.v([bx, y + h, bz], [0, 1, 0], [1, 0.8, 0.45], 0); g.v([ax, y + h, az], [0, 1, 0], [1, 0.8, 0.45], 0);
        }
        // marcador dourado
        const my = y + 11, r = 1.8, top = [cx, my + r * 1.6, cz], bot = [cx, my - r * 1.6, cz];
        const ring = [[cx + r, my, cz], [cx, my, cz + r], [cx - r, my, cz], [cx, my, cz - r]];
        for (let i = 0; i < 4; i++) { g.tri(top, ring[(i + 1) % 4], ring[i], [1, 0.82, 0.48], 0.95); g.tri(bot, ring[i], ring[(i + 1) % 4], [0.85, 0.6, 0.3], 0.95); }
        gl.bindBuffer(gl.ARRAY_BUFFER, vboB); gl.bufferData(gl.ARRAY_BUFFER, g.dados, gl.DYNAMIC_DRAW);
        lote.n = g.dados.length / 10;
      } else if (mundo) {
        Object.assign(desejado, { alvo: [...mundo.foco.alvo], raio: mundo.foco.raio, alt: mundo.foco.alturaCam });
      }
    }

    function tamanho() {
      const dpr = Math.min(window.devicePixelRatio || 1, canvas.dataset.dpr ? Number(canvas.dataset.dpr) : 1.5);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }

    function desenhar(olho, alvo, w, h, pulso, tObra = 99) {
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const proj = M.persp((42 * Math.PI) / 180, w / h, 1.5, 4200);
      const VP = M.mul(proj, M.look(olho, alvo, [0, 1, 0]));
      const comum = (u) => {
        gl.uniform3fv(u.uSol, luz.sol); gl.uniform3fv(u.uSolCor, luz.solCor); gl.uniform3fv(u.uCam, olho);
        gl.uniform3fv(u.uCeu, luz.ceu); gl.uniform3fv(u.uChao, luz.chao); gl.uniform3fv(u.uNevA, luz.nevA); gl.uniform3fv(u.uNevB, luz.nevB); gl.uniform1f(u.uNev, luz.nev);
      };
      // céu
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(pCeu.p); comum(pCeu.u); gl.uniformMatrix4fv(pCeu.u.uIVP, false, M.inv(VP));
      gl.bindVertexArray(vaoVazio); gl.drawArrays(gl.TRIANGLES, 0, 3);
      // cena
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(pMesh.p); comum(pMesh.u);
      gl.uniformMatrix4fv(pMesh.u.uVP, false, VP); gl.uniformMatrix4fv(pMesh.u.uLVP, false, LVP);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texSM); gl.uniform1i(pMesh.u.uSM, 0);
      gl.uniform1f(pMesh.u.uEsc, 1); gl.uniform1f(pMesh.u.uBaseY, 0); gl.uniform1f(pMesh.u.uDesl, 0);
      gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, n);
      // casa em obra
      if (obra) {
        gl.bindVertexArray(vaoC);
        gl.uniform1f(pMesh.u.uBaseY, obra.baseY);
        for (const f of obra.fases) {
          const p = Math.min(1, Math.max(0, (tObra - f.a) / (f.b - f.a)));
          if (p <= 0) continue;
          gl.uniform1f(pMesh.u.uEsc, f.modo === 'esc' ? 1 - Math.pow(1 - p, 3) : 1);
          gl.uniform1f(pMesh.u.uDesl, f.modo === 'cai' ? (1 - quique(p)) * 9 : 0);
          gl.drawArrays(gl.TRIANGLES, f.ini, f.n);
        }
        gl.uniform1f(pMesh.u.uEsc, 1); gl.uniform1f(pMesh.u.uBaseY, 0); gl.uniform1f(pMesh.u.uDesl, 0);
      }
      // destaque do lote
      if (lote && lote.n) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
        gl.useProgram(pBrilho.p); gl.uniformMatrix4fv(pBrilho.u.uVP, false, VP); gl.uniform1f(pBrilho.u.uPulso, pulso);
        gl.bindVertexArray(vaoB); gl.drawArrays(gl.TRIANGLES, 0, lote.n);
        gl.depthMask(true); gl.disable(gl.BLEND);
      }
      gl.bindVertexArray(null);
    }

    // zoom do usuário (Ctrl + rolagem): multiplica a distância da câmera
    let zoomUsuario = 1, zoomAtual = 1;
    const zoom = (fator) => { zoomUsuario = Math.min(2.2, Math.max(0.3, zoomUsuario * fator)); return zoomUsuario; };

    // t em segundos; a órbita completa leva 60 s e volta ao enquadramento inicial
    function quadro(t, extra = {}) {
      if (!mundo) return;
      tamanho();
      const dt = Math.min(0.1, Math.max(0, t - ultimoT)); ultimoT = t;
      const k = extra.instantaneo ? 1 : 1 - Math.exp(-dt * 1.6);
      cam.alvo = cam.alvo.map((v, i) => lerp(v, desejado.alvo[i], k));
      cam.raio = lerp(cam.raio, desejado.raio, k); cam.alt = lerp(cam.alt, desejado.alt, k);
      const ang = 0.6 + (t / 60) * Math.PI * 2;
      // telas estreitas (celular em pé) precisam de mais distância para mostrar o entorno
      const f = Math.pow(Math.max(1, 1.45 / (canvas.width / canvas.height)), 0.85);
      zoomAtual = lerp(zoomAtual, zoomUsuario, extra.instantaneo ? 1 : 1 - Math.exp(-dt * 6));
      const z = f * zoomAtual;
      const olho = [cam.alvo[0] + Math.cos(ang) * cam.raio * z, cam.alvo[1] + cam.alt * z, cam.alvo[2] + Math.sin(ang) * cam.raio * z];
      const alvo = [cam.alvo[0], cam.alvo[1] + (lote ? 2 : 6), cam.alvo[2]];
      if (obra && obra.t0 === null) obra.t0 = t;
      desenhar(olho, alvo, canvas.width, canvas.height, 0.5 + 0.5 * Math.sin(t * 3), obra ? t - obra.t0 : 99);
    }

    // vistas para a galeria
    function capturar(vista, w = 960, h = 640) {
      if (!mundo) return null;
      const f = mundo.foco, a = f.alvo;
      const vistas = {
        aerea: [[a[0] - f.raio * 0.9, a[1] + f.alturaCam * 1.25, a[2] + f.raio * 0.7], [a[0], a[1] - 10, a[2]]],
        rua: mundo.planta
          ? [[a[0] - 70, a[1] + 9, a[2] + 4], [a[0] + 40, a[1] + 3, a[2] - 2]]
          : [[a[0] + f.raio * 0.45, a[1] + 14, a[2] + f.raio * 0.3], [a[0], a[1] + 8, a[2]]],
        alto: [[a[0] + 1, a[1] + f.raio * 1.6, a[2] + f.raio * 0.35], [a[0], a[1], a[2]]],
        por: [[a[0] - f.raio * 1.2, a[1] + f.alturaCam * 0.55, a[2] + f.raio * 0.9], [a[0] + 300, a[1] + 15, a[2] - 220]],
      };
      const [olho, alvo] = vistas[vista] || vistas.aerea;
      const ow = canvas.width, oh = canvas.height;
      canvas.width = w; canvas.height = h;
      desenhar(olho, alvo, w, h, 0);
      const url = canvas.toDataURL('image/jpeg', 0.86);
      canvas.width = ow; canvas.height = oh;
      return url;
    }

    return { carregar, focar, casa, quadro, capturar, tamanho, gl, zoom, estado: () => ({ obra: !!obra, t0: obra?.t0, lote: loteAtual?.id }) };
  }

  window.Cena3D = { iniciar };
})();
