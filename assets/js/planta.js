/* Gera a planta de um loteamento (quadras, lotes e áreas especiais) de forma determinística.
   Usada pela planta 2D (SVG) e pela cena 3D, para que as duas mostrem exatamente os mesmos lotes.
   Unidades: a planta mede 1000 × 640. */
(() => {
  function prng(seed) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gerarPlanta(p) {
    const rnd = prng(p.seed);
    const W = 1000, H = 640, pad = 44, rua = 36;
    const cw = (W - 2 * pad - (p.colunas - 1) * rua) / p.colunas;
    const ch = (H - 2 * pad - (p.linhas - 1) * rua) / p.linhas;
    const quadras = [], especiais = [], lotes = [];
    let q = 0;
    for (let r = 0; r < p.linhas; r++) {
      for (let c = 0; c < p.colunas; c++) {
        const x = pad + c * (cw + rua), y = pad + r * (ch + rua);
        const esp = p.especiais?.[`${c},${r}`];
        if (esp) {
          especiais.push({ tipo: esp, x, y, w: cw, h: ch });
          continue;
        }
        const letra = String.fromCharCode(65 + q++);
        const quadra = { letra, x, y, w: cw, h: ch, linha: r, lotes: [] };
        const porLinha = p.lotes / 2, lw = cw / porLinha, lh = ch / 2;
        for (let k = 0; k < 2; k++) {
          for (let i = 0; i < porLinha; i++) {
            const num = k * porLinha + i + 1;
            const esquina = i === 0 || i === porLinha - 1;
            const area = Math.round((p.areaBase * (esquina ? 1.18 : 1) * (1 + (rnd() - 0.5) * 0.12)) / 5) * 5;
            const preco = Math.round((area * p.precoM2 * (esquina ? 1.06 : 1)) / 500) * 500;
            const s = rnd();
            const status = s < 0.55 ? 'disp' : s < 0.7 ? 'res' : 'vend';
            const lote = {
              id: `${letra}${num}`, quadra: letra, num, area, preco, status, esquina,
              x: x + i * lw, y: y + k * lh, w: lw, h: lh,
              frente: k === 0 ? 'cima' : 'baixo',
              casa: rnd(), // sorteio usado pela cena 3D para variar as casas
            };
            quadra.lotes.push(lote);
            lotes.push(lote);
          }
        }
        quadras.push(quadra);
      }
    }
    const portaria = p.portaria ? { x: pad, y: p.linhas > 1 ? pad + ch + rua / 2 : H - pad } : null;
    const contagem = { disp: 0, res: 0, vend: 0 };
    lotes.forEach((l) => contagem[l.status]++);
    return { W, H, pad, rua, cw, ch, linhas: p.linhas, colunas: p.colunas, quadras, especiais, lotes, portaria, contagem, seed: p.seed };
  }

  window.Impera = Object.assign(window.Impera || {}, { gerarPlanta, prng });
})();
