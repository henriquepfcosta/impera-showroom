/* Impera Incorporações — interações do site (sem dependências) */
(() => {
  const cfg = JSON.parse(document.getElementById('impera-config').textContent);
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const wa = (msg) => `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(msg)}`;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, pai) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (pai) pai.appendChild(n);
    return n;
  };

  /* ---------- Modo revisão (?revisar) e ano ---------- */
  if (/[?&]revisar/.test(location.search)) {
    document.documentElement.classList.add('revisar');
    const aviso = document.createElement('div');
    aviso.className = 'aviso-revisar';
    aviso.textContent = 'Modo revisão: os itens destacados são exemplos e precisam ser confirmados com a Impera.';
    document.body.prepend(aviso);
  }
  document.querySelectorAll('[data-ano]').forEach((n) => (n.textContent = new Date().getFullYear()));

  /* ---------- Cabeçalho fica sólido ao rolar ---------- */
  const topo = document.querySelector('.topo');
  const marcarTopo = () => topo.classList.toggle('rolado', scrollY > 40);
  addEventListener('scroll', marcarTopo, { passive: true });
  marcarTopo();

  /* ---------- Hero: fotos dos empreendimentos se alternam ---------- */
  const fotos = [...document.querySelectorAll('.hero-foto')];
  const itens = [...document.querySelectorAll('.hero-indice a')];
  if (fotos.length > 1 && !reduzir) {
    const DUR = 7000;
    let i = 0;
    const ir = (n) => {
      fotos[i].classList.remove('ativa');
      itens[i]?.removeAttribute('aria-current');
      i = n;
      fotos[i].classList.add('ativa');
      itens[i]?.setAttribute('aria-current', 'true');
    };
    let timer = setInterval(() => ir((i + 1) % fotos.length), DUR);
    itens.forEach((a, n) =>
      a.addEventListener('mouseenter', () => {
        if (n === i) return;
        clearInterval(timer);
        ir(n);
        timer = setInterval(() => ir((i + 1) % fotos.length), DUR);
      })
    );
  }

  /* ---------- Menu no celular ---------- */
  const btnMenu = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  if (btnMenu) {
    btnMenu.addEventListener('click', () => {
      const aberto = btnMenu.getAttribute('aria-expanded') === 'true';
      btnMenu.setAttribute('aria-expanded', String(!aberto));
      btnMenu.textContent = aberto ? 'Menu' : 'Fechar';
      menu.classList.toggle('aberto', !aberto);
    });
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a') && menu.classList.contains('aberto')) btnMenu.click();
    });
  }

  /* ---------- Fotos que não carregarem ---------- */
  const semFoto = (img) => img.closest('.foto, .resp-foto')?.classList.add('sem-foto');
  document.addEventListener('error', (e) => e.target.tagName === 'IMG' && semFoto(e.target), true);
  document.querySelectorAll('img').forEach((img) => img.complete && img.naturalWidth === 0 && semFoto(img));

  /* ---------- Simulador ---------- */
  const simuladores = [...document.querySelectorAll('[data-simulador]')].map((form) => {
    const f = form.elements;
    const o = (k) => form.querySelector(`[data-o="${k}"]`);
    const digitos = () => Number(String(f.valor.value).replace(/\D/g, '')) || 0;
    function calcular() {
      const valor = digitos();
      const pct = Number(f.entrada.value) / 100;
      const n = Number(f.prazo.value);
      const i = cfg.taxaMensal;
      const entrada = valor * pct;
      const fin = valor - entrada;
      const parcela = fin > 0 ? (fin * i) / (1 - Math.pow(1 + i, -n)) : 0;
      f.entradaTxt.value = `${f.entrada.value}% (${brl(entrada)})`;
      f.prazoTxt.value = `${n} meses`;
      o('n').textContent = `${n} parcelas de`;
      o('parcela').textContent = brl(parcela);
      o('entrada').textContent = brl(entrada);
      o('total').textContent = brl(entrada + parcela * n);
      const nome = form.dataset.nome;
      o('wa').href = wa(
        `Olá! Fiz uma simulação no site${nome ? ` para ${nome}` : ''}: valor de ${brl(valor)}, entrada de ${f.entrada.value}% (${brl(entrada)}) e ${n} parcelas de ${brl(parcela)}. Pode me passar as condições reais?`
      );
    }
    f.valor.addEventListener('input', () => {
      const v = digitos();
      f.valor.value = v ? v.toLocaleString('pt-BR') : '';
      calcular();
    });
    form.addEventListener('input', calcular);
    form.addEventListener('submit', (e) => e.preventDefault());
    calcular();
    return {
      form,
      definir(valor, nome) {
        f.valor.value = valor.toLocaleString('pt-BR');
        form.dataset.nome = nome;
        calcular();
      },
    };
  });

  /* ---------- Formulário de contato -> WhatsApp ---------- */
  document.querySelectorAll('[data-wa-form]').forEach((form) => {
    const erro = form.querySelector('.form-erro');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = form.elements.nome.value.trim();
      if (!nome) {
        erro.hidden = false;
        form.elements.nome.focus();
        return;
      }
      erro.hidden = true;
      const origem = form.dataset.origem;
      const extra = form.elements.mensagem.value.trim();
      const msg = `Olá! Meu nome é ${nome}. Tenho interesse em: ${form.elements.interesse.value}${origem && origem !== 'site' ? ` (${origem})` : ''}.${extra ? ` ${extra}` : ''}`;
      window.open(wa(msg), '_blank', 'noopener');
    });
  });

  /* ---------- Planta interativa ---------- */
  const STATUS = {
    disp: { rotulo: 'Disponível', classe: 'is-disp' },
    res: { rotulo: 'Reservado', classe: 'is-res' },
    vend: { rotulo: 'Vendido', classe: 'is-vend' },
  };
  function prng(seed) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  document.querySelectorAll('[data-planta]').forEach((box) => {
    const p = cfg.plantas[box.dataset.planta];
    if (!p) return;
    const rnd = prng(p.seed);
    const W = 1000, H = 640, pad = 44, rua = 36;
    const cw = (W - 2 * pad - (p.colunas - 1) * rua) / p.colunas;
    const ch = (H - 2 * pad - (p.linhas - 1) * rua) / p.linhas;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'planta-mapa carregando', role: 'group', 'aria-label': `Planta de ${p.nome}` });
    // curvas de nível ao fundo
    const fundo = el('g', { class: 'curvas', 'aria-hidden': 'true' }, svg);
    for (let k = 0; k < 9; k++) {
      const y = 30 + k * 72 + rnd() * 20;
      const a = 18 + rnd() * 26;
      el('path', { d: `M-40 ${y} C 220 ${y - a}, 380 ${y + a}, 560 ${y} S 900 ${y - a}, 1060 ${y + a * 0.4}` }, fundo);
    }
    const g = el('g', { transform: `rotate(-3 ${W / 2} ${H / 2}) translate(${W * 0.025} ${H * 0.025}) scale(0.95)` }, svg);
    el('rect', { x: pad - 14, y: pad - 14, width: W - 2 * pad + 28, height: H - 2 * pad + 28, rx: 10, class: 'gleba' }, g);

    if (p.linhas > 1) {
      const t = el('text', { x: W / 2, y: pad + ch + rua / 2 + 4, class: 'rua-nome', 'text-anchor': 'middle' }, g);
      t.textContent = 'Avenida principal';
    }

    const lotes = [];
    let q = 0;
    for (let r = 0; r < p.linhas; r++) {
      for (let c = 0; c < p.colunas; c++) {
        const x = pad + c * (cw + rua), y = pad + r * (ch + rua);
        const esp = p.especiais?.[`${c},${r}`];
        if (esp) {
          desenharEspecial(g, esp, x, y, cw, ch, rnd);
          continue;
        }
        const letra = String.fromCharCode(65 + q++);
        const quadra = el('g', { class: 'quadra' }, g);
        // nomes das quadras ficam fora da avenida central: em cima na primeira linha, embaixo nas demais
        const lbl = el('text', { x: x + 2, y: r === 0 ? y - 9 : y + ch + 20, class: 'quadra-nome' }, quadra);
        lbl.textContent = `Quadra ${letra}`;
        const porLinha = p.lotes / 2, lw = cw / porLinha, lh = ch / 2;
        for (let k = 0; k < 2; k++) {
          for (let i = 0; i < porLinha; i++) {
            const num = k * porLinha + i + 1;
            const esquina = i === 0 || i === porLinha - 1;
            const area = Math.round((p.areaBase * (esquina ? 1.18 : 1) * (1 + (rnd() - 0.5) * 0.12)) / 5) * 5;
            const preco = Math.round((area * p.precoM2 * (esquina ? 1.06 : 1)) / 500) * 500;
            const s = rnd();
            const status = s < 0.55 ? 'disp' : s < 0.7 ? 'res' : 'vend';
            const lote = { quadra: letra, num, area, preco, status, esquina };
            const rect = el('rect', { x: x + i * lw, y: y + k * lh, width: lw, height: lh, class: `lote ${STATUS[status].classe}` }, quadra);
            rect.style.setProperty('--d', `${lotes.length * 9}ms`);
            rect.setAttribute('aria-label', `Quadra ${letra}, lote ${num}, ${area} metros quadrados, ${STATUS[status].rotulo.toLowerCase()}`);
            if (status !== 'vend') {
              rect.setAttribute('tabindex', '0');
              rect.setAttribute('role', 'button');
            }
            if (lw > 26) {
              const t = el('text', { x: x + i * lw + lw / 2, y: y + k * lh + lh / 2 + 5, class: 'lote-num', 'text-anchor': 'middle', 'aria-hidden': 'true' }, quadra);
              t.textContent = num;
            }
            lote.rect = rect;
            rect._lote = lote;
            lotes.push(lote);
          }
        }
        el('rect', { x, y, width: cw, height: ch, class: 'quadra-borda' }, quadra);
      }
    }
    if (p.portaria) {
      // portaria na entrada da avenida principal
      const py = p.linhas > 1 ? pad + ch + rua / 2 : H - pad + 12;
      el('rect', { x: pad - 30, y: py - 13, width: 84, height: 26, rx: 4, class: 'portaria' }, g);
      const t = el('text', { x: pad + 12, y: py + 4.5, class: 'esp-nome claro', 'text-anchor': 'middle' }, g);
      t.textContent = 'Portaria';
    }

    box.querySelector('.planta-svg').appendChild(svg);

    // legenda
    const cont = { disp: 0, res: 0, vend: 0 };
    lotes.forEach((l) => cont[l.status]++);
    box.querySelector('.legenda').innerHTML = Object.entries(STATUS)
      .map(([k, s]) => `<li><span class="amostra ${s.classe}"></span>${s.rotulo} <b>${cont[k]}</b></li>`)
      .join('');

    // entrada: os lotes ganham cor em sequência
    if (reduzir) svg.classList.remove('carregando');
    else
      new IntersectionObserver((ents, obs) => {
        if (!ents[0].isIntersecting) return;
        obs.disconnect();
        requestAnimationFrame(() => svg.classList.remove('carregando'));
        setTimeout(() => lotes.forEach((l) => l.rect.style.removeProperty('--d')), lotes.length * 9 + 600);
      }, { threshold: 0.3 }).observe(svg);

    // seleção
    const painel = box.querySelector('.planta-painel');
    let atual = null;
    function selecionar(lote) {
      if (atual) atual.rect.classList.remove('sel');
      atual = lote;
      lote.rect.classList.add('sel');
      const nomeLote = `${p.nome}, quadra ${lote.quadra}, lote ${lote.num}`;
      if (lote.status === 'vend') {
        painel.innerHTML = `<p class="painel-tit">Quadra ${lote.quadra}, lote ${lote.num}</p><p class="planta-dica">Este lote já foi vendido. Os disponíveis estão em verde.</p>`;
        return;
      }
      const frente = Math.round(Math.sqrt(lote.area / 2.1) * 2) / 2;
      const reservado = lote.status === 'res';
      painel.innerHTML = `
        <div class="painel-lote">
          <p class="painel-tit">Quadra ${lote.quadra}, lote ${lote.num}${reservado ? ' <span class="selo selo-res">Reservado</span>' : lote.esquina ? ' <span class="selo">Esquina</span>' : ''}</p>
          <dl class="painel-dados">
            <div><dt>Área</dt><dd>${lote.area} m²</dd></div>
            <div><dt>Frente</dt><dd>${frente.toLocaleString('pt-BR')} m</dd></div>
            <div><dt>Valor</dt><dd>${brl(lote.preco)}</dd></div>
          </dl>
          <div class="painel-acoes">
            <a class="btn btn-ouro btn-p" target="_blank" rel="noopener" href="${wa(
              reservado
                ? `Olá! O lote ${lote.num} da quadra ${lote.quadra} do ${p.nome} está reservado. Pode me avisar se ele voltar a ficar disponível?`
                : `Olá! Tenho interesse no lote ${lote.num} da quadra ${lote.quadra} do ${p.nome} (${lote.area} m², ${brl(lote.preco)}). Ele ainda está disponível?`
            )}">${reservado ? 'Avisar se liberar' : 'Quero este lote'}</a>
            ${simuladores.length ? '<button type="button" class="btn btn-contorno btn-p" data-simular>Simular parcela</button>' : ''}
          </div>
        </div>`;
      painel.querySelector('[data-simular]')?.addEventListener('click', () => {
        const sim = simuladores[0];
        sim.definir(lote.preco, nomeLote);
        sim.form.closest('section').scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth' });
      });
    }
    svg.addEventListener('click', (e) => e.target._lote && selecionar(e.target._lote));
    svg.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target._lote) {
        e.preventDefault();
        selecionar(e.target._lote);
      }
    });
  });

  function desenharEspecial(g, tipo, x, y, w, h, rnd) {
    const grupo = el('g', { class: `esp esp-${tipo}`, 'aria-hidden': 'true' }, g);
    const nome = { verde: 'Área verde', lago: 'Lago', lazer: 'Lazer' }[tipo];
    if (tipo === 'lago') {
      const cx = x + w / 2, cy = y + h / 2;
      el('path', {
        d: `M${cx - w * 0.42} ${cy} C ${cx - w * 0.4} ${cy - h * 0.48}, ${cx + w * 0.1} ${cy - h * 0.46}, ${cx + w * 0.4} ${cy - h * 0.2}
            S ${cx + w * 0.3} ${cy + h * 0.46}, ${cx - w * 0.05} ${cy + h * 0.4} S ${cx - w * 0.44} ${cy + h * 0.3}, ${cx - w * 0.42} ${cy} Z`,
        class: 'lago',
      }, grupo);
    } else {
      el('rect', { x, y, width: w, height: h, rx: 8, class: tipo === 'verde' ? 'verde' : 'lazer' }, grupo);
      if (tipo === 'verde') {
        for (let i = 0; i < 26; i++) {
          el('circle', { cx: x + 14 + rnd() * (w - 28), cy: y + 14 + rnd() * (h - 28), r: 5 + rnd() * 7, class: 'arvore' }, grupo);
        }
      } else {
        el('rect', { x: x + w * 0.18, y: y + h * 0.22, width: w * 0.34, height: h * 0.3, rx: 6, class: 'piscina' }, grupo);
        el('rect', { x: x + w * 0.58, y: y + h * 0.18, width: w * 0.26, height: h * 0.6, rx: 2, class: 'quadra-esporte' }, grupo);
      }
    }
    const t = el('text', { x: x + w / 2, y: y + h - 16, class: 'esp-nome', 'text-anchor': 'middle' }, grupo);
    t.textContent = nome;
  }
})();
