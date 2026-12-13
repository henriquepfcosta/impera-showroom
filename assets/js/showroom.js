/* Impera — showroom espacial: abas, cena 3D, planta, lote, simulação, prazo, galeria, aviso e abertura. */
(() => {
  const cfg = JSON.parse(document.getElementById('impera-config').textContent);
  const palco = document.getElementById('palco');
  if (!palco) return;
  const $ = (s, r = palco) => r.querySelector(s);
  const $$ = (s, r = palco) => [...r.querySelectorAll(s)];
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const celular = matchMedia('(max-width: 900px)');
  const modoRec = /[?&]rec\b/.test(location.search);
  const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const wa = (msg) => `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(msg)}`;
  const emps = cfg.empreendimentos;
  let atual = emps.find((e) => e.slug === cfg.ativo) || emps[0];
  const janela = $('.janela');
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}, pai) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (pai) pai.appendChild(n); return n; };
  const EASE_OUT = 'cubic-bezier(.16,1,.3,1)', EASE = 'cubic-bezier(.65,0,.35,1)';

  $$('.card', janela).forEach((c, i) => c.style.setProperty('--i', i));
  $$('.trilho-btn').forEach((b, i) => b.style.setProperty('--i', i));

  /* ---------- aviso ---------- */
  const aviso = $('.aviso'), avisoTxt = $('[data-aviso]');
  let tAviso;
  function avisar(txt) {
    avisoTxt.textContent = txt;
    aviso.classList.add('visivel');
    clearTimeout(tAviso);
    tAviso = setTimeout(() => aviso.classList.remove('visivel'), 2400);
  }

  /* ---------- texto que rola ---------- */
  function rolar(el, txt, atraso = 0) {
    if (!el || el.textContent === txt) return;
    if (reduzir) { el.textContent = txt; return; }
    const saida = el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], { duration: 240, delay: atraso, easing: EASE, fill: 'forwards' });
    saida.onfinish = () => {
      el.textContent = txt;
      saida.cancel();
      el.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: EASE_OUT });
    };
  }

  /* ---------- números animados ---------- */
  function animarNumero(el, para, fmt) {
    const de = el._v ?? 0;
    el._v = para;
    if (reduzir || de === para) { el.textContent = fmt(para); return; }
    const t0 = performance.now();
    cancelAnimationFrame(el._raf);
    const passo = (agora) => {
      const k = Math.min(1, (agora - t0) / 700), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(de + (para - de) * e);
      if (k < 1) el._raf = requestAnimationFrame(passo);
    };
    el._raf = requestAnimationFrame(passo);
  }

  /* ---------- cena 3D ---------- */
  const canvas = document.getElementById('cena3d');
  let motor = null;
  if (celular.matches) canvas.dataset.dpr = '1';
  try { motor = window.Cena3D && window.Cena3D.iniciar(canvas); } catch (e) { console.warn('3D indisponível', e); }
  if (!motor) {
    // sem WebGL: usa o vídeo gravado do sobrevoo no fundo e na vista aérea
    palco.classList.add('sem3d'); canvas.style.display = 'none';
    const video = (cls) => Object.assign(document.createElement('video'), { src: `${cfg.raiz}assets/video/sobrevoo-3d.mp4`, muted: true, loop: true, autoplay: true, playsInline: true, className: cls });
    canvas.after(video('cena-canvas'));
    document.querySelector('.aerea-canvas').after(video('aerea-canvas'));
  }
  const fundo = $('.cena-fundo');
  let planta = null;
  function carregarCena() {
    const c = { tipo: atual.cena, planta: atual.planta };
    planta = motor ? motor.carregar(c) : atual.planta ? window.Impera.gerarPlanta(atual.planta) : null;
    fundo.style.backgroundImage = `url('${atual.imagem}')`;
  }
  carregarCena();

  // vista aérea: cópia ampliada do sobrevoo
  const aerea = $('.aerea-canvas'), actx = aerea.getContext('2d');
  const cAerea = $('.c-aerea');
  function copiarAerea() {
    if (!motor || cAerea.dataset.vista === 'real') return;
    const r = aerea.getBoundingClientRect();
    const w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height));
    if (aerea.width !== w || aerea.height !== h) { aerea.width = w; aerea.height = h; }
    const exp = janela.classList.contains('exp-aerea');
    const zoom = exp ? 1.05 : 1.35;
    const cw = canvas.width, ch = canvas.height;
    let sw = cw / zoom, sh = sw * (h / w);
    if (sh > ch / zoom) { sh = ch / zoom; sw = sh * (w / h); }
    const fx = loteSel ? 0.5 : 0.6, fy = loteSel ? 0.5 : 0.45;
    const sx = Math.min(cw - sw, Math.max(0, cw * fx - sw / 2)), sy = Math.min(ch - sh, Math.max(0, ch * fy - sh / 2));
    actx.filter = 'contrast(1.08) saturate(1.05)';
    actx.drawImage(canvas, sx, sy, sw, sh, 0, 0, w, h);
  }

  /* ---------- parallax ---------- */
  const cena = document.getElementById('cena'), ui = $('.sr-ui');
  const alvoM = { x: 0, y: 0 }, m = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    alvoM.x = (e.clientX / innerWidth) * 2 - 1;
    alvoM.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  function parallax() {
    if (celular.matches || reduzir) { cena.style.transform = ''; ui.style.transform = ''; return; }
    m.x += (alvoM.x - m.x) * 0.05; m.y += (alvoM.y - m.y) * 0.05;
    cena.style.transform = `scale(1.04) translate(${m.x * 18}px, ${m.y * 12}px)`;
    ui.style.transform = `rotateY(${m.x * 4}deg) rotateX(${-m.y * 3}deg) translate(${m.x * -14}px, ${m.y * -10}px)`;
  }

  /* ---------- laço principal ---------- */
  let visivel = true;
  const topo = document.querySelector('.topo');
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    palco.classList.toggle('fora', !visivel);
    document.body.classList.toggle('palco-visivel', e.intersectionRatio > 0.12);
    topo?.classList.toggle('visivel', e.intersectionRatio < 0.12);
  }, { threshold: [0, 0.12, 0.5] }).observe(palco);
  const t0 = performance.now();
  function renderEm(t) { motor?.quadro(t); copiarAerea(); }
  function laco(agora) {
    requestAnimationFrame(laco);
    if (!visivel || document.hidden || modoRec) return;
    renderEm((agora - t0) / 1000);
    parallax();
  }
  requestAnimationFrame(laco);
  // gravação: o relógio da página é avançado de fora
  window.ImperaShowroom = { motor: () => motor, quadro: (t) => renderEm(t), selecionar: (i) => { const l = planta?.lotes.filter((x) => x.status === 'disp')[i]; if (l) selecionarLote(l); } };

  // relógio do sobrevoo
  const relogio = $('[data-relogio]');
  const tick = () => { if (relogio) relogio.textContent = new Date().toLocaleTimeString('pt-BR', { hour12: false }); };
  tick(); setInterval(tick, 1000);

  /* ---------- planta 2D ---------- */
  const STATUS = { disp: ['Disponível', 'is-disp'], res: ['Reservado', 'is-res'], vend: ['Vendido', 'is-vend'] };
  const boxSvg = $('.planta-svg'), apresenta = $('.apresenta'), legenda = $('.c-planta .legenda');
  let loteSel = null, rectSel = null;
  function renderPlanta() {
    boxSvg.innerHTML = '';
    loteSel = null; rectSel = null;
    if (!planta) {
      boxSvg.hidden = true; apresenta.hidden = false; legenda.innerHTML = '';
      $('img', apresenta).src = atual.imagem;
      $('img', apresenta).alt = atual.nome;
      $('.apresenta-status', apresenta).textContent = `${atual.status}. ${atual.tipo} em ${atual.local}.`;
      $('.apresenta-resumo', apresenta).textContent = atual.resumo;
      $('.apresenta-dif', apresenta).innerHTML = atual.diferenciais.slice(0, 3).map((d) => `<li>${d}</li>`).join('');
      $('.apresenta-cta', apresenta).href = wa(`Olá! Quero receber o material completo ${atual.de} ${atual.nome}.`);
      return;
    }
    boxSvg.hidden = false; apresenta.hidden = true;
    const P = planta;
    const svgRaiz = svgEl("svg", { viewBox: `-6 0 ${P.H + 84} ${P.W}`, class: 'planta-mapa carregando', role: 'group', 'aria-label': `Planta ${atual.de} ${atual.nome}`, preserveAspectRatio: 'xMidYMid meet' });
    // a planta é desenhada deitada e girada 90°, para caber em pé na coluna e na tela do celular
    const svg = svgEl('g', { transform: `translate(${P.H} 0) rotate(90)` }, svgRaiz);
    const rnd = window.Impera.prng(P.seed + 1);
    const fundoC = svgEl('g', { class: 'curvas', 'aria-hidden': 'true' }, svg);
    for (let k = 0; k < 9; k++) {
      const y = 30 + k * 72 + rnd() * 20, a = 18 + rnd() * 26;
      svgEl('path', { d: `M-40 ${y} C 220 ${y - a}, 380 ${y + a}, 560 ${y} S 900 ${y - a}, 1060 ${y + a * 0.4}` }, fundoC);
    }
    svgEl('rect', { x: P.pad - 14, y: P.pad - 14, width: P.W - 2 * P.pad + 28, height: P.H - 2 * P.pad + 28, rx: 10, class: 'gleba' }, svg);
    if (P.linhas > 1) svgEl('text', { x: P.W / 2, y: P.pad + P.ch + P.rua / 2 + 5, class: 'rua-nome', 'text-anchor': 'middle' }, svg).textContent = 'Avenida principal';
    for (const e of P.especiais) {
      const g = svgEl('g', { class: `esp esp-${e.tipo}`, 'aria-hidden': 'true' }, svg);
      if (e.tipo === 'lago') {
        const cx = e.x + e.w / 2, cy = e.y + e.h / 2, w = e.w, h = e.h;
        svgEl('path', { class: 'lago', d: `M${cx - w * 0.42} ${cy} C ${cx - w * 0.4} ${cy - h * 0.48}, ${cx + w * 0.1} ${cy - h * 0.46}, ${cx + w * 0.4} ${cy - h * 0.2} S ${cx + w * 0.3} ${cy + h * 0.46}, ${cx - w * 0.05} ${cy + h * 0.4} S ${cx - w * 0.44} ${cy + h * 0.3}, ${cx - w * 0.42} ${cy} Z` }, g);
      } else {
        svgEl('rect', { x: e.x, y: e.y, width: e.w, height: e.h, rx: 8, class: e.tipo === 'verde' ? 'verde' : 'lazer' }, g);
        if (e.tipo === 'verde') for (let i = 0; i < 24; i++) svgEl('circle', { cx: e.x + 14 + rnd() * (e.w - 28), cy: e.y + 14 + rnd() * (e.h - 28), r: 5 + rnd() * 7, class: 'arvore' }, g);
        else {
          svgEl('rect', { x: e.x + e.w * 0.15, y: e.y + e.h * 0.24, width: e.w * 0.32, height: e.h * 0.27, rx: 6, class: 'piscina' }, g);
          svgEl('rect', { x: e.x + e.w * 0.58, y: e.y + e.h * 0.15, width: e.w * 0.3, height: e.h * 0.65, rx: 2, class: 'quadra-esporte' }, g);
        }
      }
      svgEl('text', { x: e.x + e.w / 2, y: e.y + e.h - 16, class: 'esp-nome', 'text-anchor': 'middle' }, g).textContent = { verde: 'Área verde', lago: 'Lago', lazer: 'Lazer' }[e.tipo];
    }
    let idx = 0;
    for (const q of P.quadras) {
      const g = svgEl('g', { class: 'quadra' }, svg);
      svgEl('text', { x: q.x + 2, y: q.linha === 0 ? q.y - 10 : q.y + q.h + 22, class: 'quadra-nome' }, g).textContent = `Quadra ${q.letra}`;
      for (const l of q.lotes) {
        const r = svgEl('rect', { x: l.x, y: l.y, width: l.w, height: l.h, class: `lote ${STATUS[l.status][1]}` }, g);
        r.style.setProperty('--d', `${idx++ * 8}ms`);
        r.setAttribute('aria-label', `Quadra ${l.quadra}, lote ${l.num}, ${l.area} metros quadrados, ${STATUS[l.status][0].toLowerCase()}`);
        if (l.status !== 'vend') { r.setAttribute('tabindex', '0'); r.setAttribute('role', 'button'); }
        if (l.w > 26) svgEl('text', { x: l.x + l.w / 2, y: l.y + l.h / 2 + 5, class: 'lote-num', 'text-anchor': 'middle', 'aria-hidden': 'true' }, g).textContent = l.num;
        r._lote = l; l._rect = r;
      }
      svgEl('rect', { x: q.x, y: q.y, width: q.w, height: q.h, class: 'quadra-borda' }, g);
    }
    if (P.portaria) {
      svgEl('rect', { x: P.portaria.x - 30, y: P.portaria.y - 13, width: 84, height: 26, rx: 4, class: 'portaria' }, svg);
      svgEl('text', { x: P.portaria.x + 12, y: P.portaria.y + 4.5, class: 'esp-nome claro', 'text-anchor': 'middle' }, svg).textContent = 'Portaria';
    }
    svg.querySelectorAll('text:not(.rua-nome)').forEach((t) => t.setAttribute('transform', `rotate(-90 ${t.getAttribute('x')} ${t.getAttribute('y')})`));
    boxSvg.appendChild(svgRaiz);
    legenda.innerHTML = Object.entries(STATUS).map(([k, [rot, cls]]) => `<li><span class="amostra ${cls}"></span>${rot} <b>${P.contagem[k]}</b></li>`).join('');
    if (reduzir) svgRaiz.classList.remove('carregando');
    else setTimeout(() => requestAnimationFrame(() => svgRaiz.classList.remove('carregando')), 60);
    svgRaiz.addEventListener('click', (e) => e.target._lote && selecionarLote(e.target._lote));
    svgRaiz.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target._lote) { e.preventDefault(); selecionarLote(e.target._lote); } });
  }

  /* ---------- lote selecionado ---------- */
  const loteTit = $('[data-lote-tit]'), loteSub = $('[data-lote-sub]'), loteWa = $('[data-lote-wa]');
  const mlTit = $('[data-ml-tit]'), mlSub = $('[data-ml-sub]'), modalLote = $('.modal-lote');
  const cLote = $('.c-lote'), loteAbrir = $('[data-lote-abrir]'), navWa = $('[data-nav-wa]');
  const statusEl = $('[data-t="status"]');
  const textoStatus = () => (planta ? `${atual.status} · ${planta.contagem.disp} lotes disponíveis` : `${atual.tipo} · ${atual.status.toLowerCase()}`);
  function abrirLote(abrir) {
    cLote.classList.toggle('recolhido', !abrir);
    loteAbrir.setAttribute('aria-expanded', String(abrir));
    loteAbrir.setAttribute('aria-label', abrir ? 'Cartão do lote aberto' : 'Ver lote');
  }
  loteAbrir.addEventListener('click', (e) => {
    e.stopPropagation();
    if (celular.matches && !loteSel && planta) { abrirPlanta(); return; }
    abrirLote(cLote.classList.contains('recolhido'));
  });
  $('[data-lote-fechar]').addEventListener('click', (e) => { e.stopPropagation(); abrirLote(false); });
  $('[data-lote-sim]').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!celular.matches && janela.classList.contains('oculta-sim')) ligarCartao('sim', true);
    $('.c-sim').animate([{ boxShadow: '0 0 0 0 rgba(226,197,139,0)' }, { boxShadow: '0 0 0 3px rgba(226,197,139,.85)' }, { boxShadow: '0 0 0 0 rgba(226,197,139,0)' }], { duration: 1100 });
    if (celular.matches) $('.c-sim').scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'center' });
  });
  let msgLote = '';
  function pilulaPadrao() {
    palco.classList.remove('com-lote'); cAerea.classList.remove('com-casa');
    mapaReal?.limpar();
    modalLote.classList.remove('com-lote');
    mlTit.textContent = 'Toque em um lote verde'; mlSub.textContent = 'Os lotes disponíveis estão em verde.';
    msgLote = '';
    $$('[data-escolher-txt]').forEach((el) => (el.textContent = planta ? 'Escolher lote' : 'Material'));
    rolar(statusEl, textoStatus(), 90);
    abrirLote(false);
    if (planta) {
      rolar(loteTit, 'Escolha um lote'); rolar(loteSub, celular.matches ? 'toque em Escolher meu lote' : 'na planta ao lado', 60);
      loteWa.href = wa(`Olá! Quero saber dos lotes disponíveis ${atual.em} ${atual.nome}.`);
    } else {
      rolar(loteTit, atual.curto); rolar(loteSub, atual.status, 60);
      loteWa.href = wa(`Olá! Tenho interesse ${atual.em} ${atual.nome}. Pode me enviar mais informações?`);
    }
    navWa.href = loteWa.href;
  }
  const tipoCasa = () => $('.casa-tipo button.ativo')?.dataset.casa || 'terrea';
  function selecionarLote(l, opc = {}) {
    if (rectSel) rectSel.classList.remove('sel');
    loteSel = l; rectSel = l._rect; rectSel?.classList.add('sel');
    const irAoMapa = opc.focar !== false;
    if (irAoMapa) motor?.focar(l);
    const titulo = `Quadra ${l.quadra}, lote ${l.num}`;
    rolar(loteTit, titulo);
    mlTit.textContent = titulo;
    modalLote.classList.add('com-lote');
    if (l.status === 'vend') {
      rolar(loteSub, 'Vendido. Veja os disponíveis em verde', 60);
      mlSub.textContent = 'Este lote já foi vendido. Os disponíveis estão em verde.';
      modalLote.classList.remove('com-lote');
      loteWa.href = wa(`Olá! Vi que o lote ${l.num} da quadra ${l.quadra} ${atual.de} ${atual.nome} foi vendido. Tem algum parecido disponível?`);
      cAerea.classList.remove('com-casa');
      abrirLote(true);
      if (irAoMapa) avisar(`${titulo} já foi vendido`);
      return;
    }
    const sub = `${l.area} m², ${brl(l.preco)}${l.status === 'res' ? ', reservado' : ''}`;
    rolar(loteSub, sub, 60);
    mlSub.textContent = sub;
    msgLote = l.status === 'res'
      ? `Olá! O lote ${l.num} da quadra ${l.quadra} ${atual.de} ${atual.nome} está reservado. Pode me avisar se ele voltar a ficar disponível?`
      : `Olá! Tenho interesse no lote ${l.num} da quadra ${l.quadra} ${atual.de} ${atual.nome} (${l.area} m², ${brl(l.preco)}). Ele ainda está disponível?`;
    loteWa.href = wa(msgLote);
    $('[data-ml="wa"]').href = loteWa.href;
    navWa.href = loteWa.href;
    palco.classList.add('com-lote');
    cAerea.classList.add('com-casa');
    abrirLote(false);
    if (irAoMapa) {
      // o cartão se recolhe e a atenção vai para o mapa
      if (document.body.classList.contains('planta-aberta')) fecharPlanta();
      if (janela.classList.contains('exp-planta')) expandir(null);
      if (celular.matches) irAoPalco();
      if (mapaReal && cAerea.dataset.vista === 'real') mapaReal.lote(l, tipoCasa());
      cAerea.animate([{ boxShadow: '0 0 0 0 rgba(226,197,139,0)' }, { boxShadow: '0 0 0 3px rgba(226,197,139,.9)' }, { boxShadow: '0 0 0 0 rgba(226,197,139,0)' }], { duration: 1400, easing: 'ease-out' });
    }
    sim.valor = l.preco; sim.ref = `lote ${l.num} da quadra ${l.quadra} ${atual.de} ${atual.nome}`;
    calcular();
    if (!celular.matches && janela.classList.contains('oculta-sim')) ligarCartao('sim', true);
    if (irAoMapa) avisar(mapaReal && cAerea.dataset.vista === 'real' ? `${titulo}: simulando a obra no terreno` : `${titulo}: simulando a construção`);
  }
  loteWa.addEventListener('click', () => {
    const o = document.createElement('span'); o.className = 'onda';
    loteWa.appendChild(o); setTimeout(() => o.remove(), 900);
  });

  /* tipo de casa simulada */
  $$('.casa-tipo button').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    $$('.casa-tipo button').forEach((x) => { const on = x === b; x.classList.toggle('ativo', on); x.setAttribute('aria-pressed', String(on)); });
    motor?.casa(b.dataset.casa);
    if (mapaReal && cAerea.dataset.vista === 'real' && loteSel && loteSel.status !== 'vend') mapaReal.lote(loteSel, b.dataset.casa);
    avisar(b.dataset.casa === 'sobrado' ? 'Construindo um sobrado' : 'Construindo uma casa térrea');
  }));

  /* ---------- simulação ---------- */
  const sim = { valor: atual.valorRef, entrada: 20, prazo: 60, ref: '' };
  const S = (k) => $(`[data-sim="${k}"]`);
  function calcular() {
    const i = cfg.taxaMensal, n = sim.prazo, ent = sim.valor * sim.entrada / 100, fin = sim.valor - ent;
    const parcela = fin > 0 ? (fin * i) / (1 - Math.pow(1 + i, -n)) : 0;
    S('n').textContent = `${n}×`;
    animarNumero(S('parcela'), parcela, (v) => brl(v));
    animarNumero(S('valor'), sim.valor, (v) => brl(v));
    animarNumero(S('total'), ent + parcela * n, (v) => brl(v));
    const ref = sim.ref || `${atual.de === 'da' ? 'a' : 'o'} ${atual.nome}`;
    S('wa').href = wa(`Olá! Fiz uma simulação no site para ${ref.startsWith('lote') ? 'o ' + ref : ref}: valor de ${brl(sim.valor)}, entrada de ${sim.entrada}% (${brl(ent)}) e ${n} parcelas de ${brl(parcela)}. Pode me passar as condições reais?`);
  }
  $$('.chip-ent').forEach((b) => b.addEventListener('click', () => {
    $$('.chip-ent').forEach((x) => x.classList.toggle('ativo', x === b));
    sim.entrada = Number(b.dataset.entrada); calcular();
  }));

  /* ---------- prazo ---------- */
  const trilhoP = $('.prazo-trilho'), prazoTxt = $('[data-prazo]');
  function definirPrazo(n, avisarFim = false) {
    n = Math.max(12, Math.min(120, Math.round(n / 12) * 12));
    const mudou = n !== sim.prazo;
    sim.prazo = n;
    trilhoP.style.setProperty('--v', `${((n - 12) / 108) * 100}%`);
    trilhoP.setAttribute('aria-valuenow', n); trilhoP.setAttribute('aria-valuetext', `${n} meses`);
    prazoTxt.textContent = n;
    trilhoP.classList.toggle('alto', n >= 72);
    if (mudou) calcular();
    if (avisarFim) avisar(`Prazo de ${n} meses`);
  }
  const prazoDe = (e) => { const r = trilhoP.getBoundingClientRect(); return 12 + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 108; };
  trilhoP.addEventListener('pointerdown', (e) => { trilhoP.setPointerCapture(e.pointerId); trilhoP.classList.add('arrastando'); definirPrazo(prazoDe(e)); });
  trilhoP.addEventListener('pointermove', (e) => { if (trilhoP.hasPointerCapture(e.pointerId)) definirPrazo(prazoDe(e)); });
  trilhoP.addEventListener('pointerup', () => { trilhoP.classList.remove('arrastando'); avisar(`Prazo de ${sim.prazo} meses`); });
  trilhoP.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 12, ArrowUp: 12, ArrowLeft: -12, ArrowDown: -12 }[e.key];
    if (d) { e.preventDefault(); definirPrazo(sim.prazo + d, true); }
  });

  /* ---------- localização ---------- */
  function renderLocal() {
    $('.distancias').innerHTML = atual.distancias.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('');
    $('[data-mapa]').href = `https://www.google.com/maps/search/${encodeURIComponent(`${atual.nome} ${atual.local}`)}`;
  }

  /* ---------- galeria ---------- */
  const gal = { itens: [], i: 0, pausada: false, t: 0, raf: 0 };
  const cGal = $('.c-galeria'), galImg = $('[data-gal-img]'), galLeg = $('[data-gal-leg]'), galTipo = $('[data-gal-tipo]'), galCont = $('[data-gal-cont]'), galBarra = $('.gal-barra span'), cortinaG = $('.gal-cortina');
  const VISTAS = {
    loteamento: [['aerea', 'Vista aérea'], ['rua', 'Vista da avenida'], ['alto', 'Vista de cima'], ['por', 'Fim de tarde']],
    chale: [['aerea', 'Chalés na mata'], ['rua', 'Entre os chalés'], ['alto', 'Vista de cima'], ['por', 'Fim de tarde']],
    cristo: [['aerea', 'O mirante'], ['rua', 'Na praça do Cristo'], ['alto', 'Vista de cima'], ['por', 'Muriaé ao fundo']],
  };
  function montarGaleria() {
    const vistas = VISTAS[atual.cena] || VISTAS.loteamento;
    gal.itens = [];
    if (motor) for (const [v, leg] of vistas) { const src = motor.capturar(v); if (src) gal.itens.push({ src, leg, tipo: 'Representação ilustrativa em 3D' }); }
    gal.itens.push({ src: atual.imagem, leg: 'Material do empreendimento', tipo: 'Imagem da Impera' });
    gal.i = 0; mostrarGaleria(false);
  }
  function mostrarGaleria(animar = true) {
    const it = gal.itens[gal.i];
    galCont.textContent = `${gal.i + 1} / ${gal.itens.length}`;
    rolar(galLeg, it.leg); rolar(galTipo, it.tipo, 60);
    gal.t = performance.now();
    if (!animar || reduzir) { galImg.src = it.src; return; }
    cortinaG.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 320, easing: EASE, fill: 'forwards' }).onfinish = () => {
      galImg.src = it.src;
      cortinaG.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)' }], { duration: 520, easing: EASE_OUT, fill: 'forwards' });
    };
  }
  const passoGal = (d) => { gal.i = (gal.i + d + gal.itens.length) % gal.itens.length; mostrarGaleria(); };
  cGal.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gal]');
    if (!b) return;
    if (b.dataset.gal === 'ant') passoGal(-1);
    else if (b.dataset.gal === 'prox') passoGal(1);
    else {
      gal.pausada = !gal.pausada; cGal.classList.toggle('pausada', gal.pausada);
      b.setAttribute('aria-label', gal.pausada ? 'Continuar a apresentação' : 'Pausar a apresentação');
      gal.t = performance.now() - (gal.pausada ? 0 : 0);
    }
  });
  let galHover = false;
  cGal.addEventListener('pointerenter', () => (galHover = true));
  cGal.addEventListener('pointerleave', () => { galHover = false; gal.t = performance.now() - parseFloat(galBarra.style.width || 0) * 60; });
  (function cicloGal(agora) {
    requestAnimationFrame(cicloGal);
    if (!gal.itens.length) return;
    if (gal.pausada || galHover || reduzir) { gal.t = agora - parseFloat(galBarra.style.width || 0) * 60; return; }
    const k = (agora - gal.t) / 6000;
    galBarra.style.width = `${Math.min(100, k * 100)}%`;
    if (k >= 1) passoGal(1);
  })(performance.now());
  const visor = $('.visor');
  $('.gal-foto').addEventListener('click', () => { $('img', visor).src = galImg.src; visor.hidden = false; $('.visor-fechar', visor).focus(); });
  visor.addEventListener('click', (e) => { if (e.target === visor || e.target.closest('.visor-fechar')) visor.hidden = true; });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    visor.hidden = true;
    if (!lista.hidden) { fecharSeletor(); return; }
    if (document.body.classList.contains('planta-aberta')) fecharPlanta();
    else expandir(null);
  });

  /* ---------- ampliar (computador) ---------- */
  const vt = (fn) => (document.startViewTransition && !reduzir ? document.startViewTransition(fn) : fn());
  function expandir(qual) {
    const atualExp = janela.classList.contains('exp-aerea') ? 'aerea' : janela.classList.contains('exp-planta') ? 'planta' : null;
    const novo = qual === atualExp ? null : qual;
    if (novo === atualExp) return;
    vt(() => {
      janela.classList.toggle('exp-aerea', novo === 'aerea');
      janela.classList.toggle('exp-planta', novo === 'planta');
      cAerea.setAttribute('aria-label', novo === 'aerea' ? 'Recolher a vista aérea' : 'Ampliar a vista aérea');
      $('[data-acao="planta"]').classList.toggle('ativo', novo === 'planta');
    });
  }
  cAerea.addEventListener('click', (e) => { if (celular.matches || e.target.closest('.c-lote, .casa-tipo, .modo-vista, .mapa-real')) return; expandir('aerea'); });
  // Ctrl + rolagem aproxima ou afasta a maquete 3D (no mapa real o próprio mapa trata)
  let dicaZoom = false;
  cAerea.addEventListener('wheel', (e) => {
    if (cAerea.dataset.vista === 'real') return;
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); motor?.zoom?.(Math.exp(e.deltaY * 0.0018)); return; }
    if (!dicaZoom && !celular.matches) { dicaZoom = true; avisar('Use Ctrl + rolagem para aproximar a maquete'); }
  }, { passive: false });
  cAerea.addEventListener('keydown', (e) => { if (e.target === cAerea && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); expandir('aerea'); } });
  $('[data-acao="ampliar-planta"]').addEventListener('click', () => expandir('planta'));

  /* ---------- menu lateral: ações e cartões liga/desliga ---------- */
  function ligarCartao(nome, ligar) {
    const b = $(`[data-chave="${nome}"]`), dica = $('.dica', b);
    vt(() => {
      janela.classList.toggle(`oculta-${nome}`, !ligar);
      b.classList.toggle('ativo', ligar); b.setAttribute('aria-pressed', String(ligar));
      dica.textContent = ligar ? dica.dataset.dicaOn : dica.dataset.dicaOff;
    });
  }
  $$('[data-chave]').forEach((b) => b.addEventListener('click', () => ligarCartao(b.dataset.chave, !b.classList.contains('ativo'))));
  $('[data-acao="geral"]').addEventListener('click', () => {
    if (rectSel) rectSel.classList.remove('sel');
    loteSel = null; rectSel = null;
    motor?.focar(null); pilulaPadrao(); expandir(null);
    sim.valor = atual.valorRef; sim.ref = ''; calcular();
    avisar(`Visão geral ${atual.de} ${atual.nome}`);
  });
  $('[data-acao="planta"]').addEventListener('click', () => expandir('planta'));

  /* ---------- celular: planta em tela cheia ---------- */
  const ZOOMS = ['100%', '140%', '190%', '250%'];
  let zoomI = 0;
  function abrirPlanta() {
    if (!planta) { window.open(wa(`Olá! Quero receber o material completo ${atual.de} ${atual.nome}.`), '_blank', 'noopener'); return; }
    if (!celular.matches) { expandir('planta'); return; }
    document.body.classList.add('planta-aberta');
    $('.c-planta').style.setProperty('--zoom', ZOOMS[zoomI]);
    $('[data-fechar-planta]').focus();
  }
  function fecharPlanta() { document.body.classList.remove('planta-aberta'); }
  // navegação de aplicativo (celular)
  const irPara = (el) => el.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
  $$('[data-nav]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.nav;
    if (k === 'mapa') irAoPalco();
    else if (k === 'sim') irPara($('.c-sim'));
    else if (k === 'galeria') irPara($('.c-galeria'));
    else if (k === 'lote') abrirPlanta();
  }));
  $('[data-fechar-planta]').addEventListener('click', fecharPlanta);
  // seletor de empreendimento (celular)
  const seletor = $('.seletor'), lista = $('.seletor-lista');
  const fecharSeletor = () => { lista.hidden = true; seletor.setAttribute('aria-expanded', 'false'); };
  seletor.addEventListener('click', () => { lista.hidden = false; seletor.setAttribute('aria-expanded', 'true'); $('.sl-item.ativo', lista)?.focus(); });
  $('[data-fechar-seletor]').addEventListener('click', fecharSeletor);
  lista.addEventListener('click', (e) => { const it = e.target.closest('.sl-item'); if (!it) return; fecharSeletor(); trocar(it.dataset.aba); irAoPalco(); });
  $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
    zoomI = Math.max(0, Math.min(ZOOMS.length - 1, zoomI + Number(b.dataset.zoom)));
    $('.c-planta').style.setProperty('--zoom', ZOOMS[zoomI]);
  }));
  $('[data-ml="mapa"]').addEventListener('click', () => {
    fecharPlanta();
    irAoPalco();
    if (loteSel) { motor?.focar(loteSel); if (mapaReal && cAerea.dataset.vista === 'real') mapaReal.lote(loteSel, tipoCasa()); }
  });
  $('[data-ml="sim"]').addEventListener('click', () => {
    fecharPlanta();
    if (loteSel) motor?.focar(loteSel);
    $('.c-sim').scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'center' });
  });

  /* ---------- mapa real do Google (página /mapa/) ---------- */
  var mapaReal = null;
  if (cfg.mapa) {
    const caixa = $('.mapa-real');
    const chipV = $('[data-chip-vista]'), seloV = $('[data-selo-vista]');
    const definirVista = (v) => {
      cAerea.dataset.vista = v;
      $$('.modo-vista button').forEach((b) => { const on = b.dataset.modo === v; b.classList.toggle('ativo', on); b.setAttribute('aria-pressed', String(on)); });
      chipV.textContent = v === 'real' ? 'Mapa real' : 'Maquete 3D';
      seloV.textContent = v === 'real' ? 'Imagens do Google · localização a confirmar' : 'Representação ilustrativa';
      if (v === 'maquete' && loteSel) motor?.focar(loteSel);
      if (v === 'real' && loteSel && loteSel.status !== 'vend' && mapaReal) mapaReal.lote(loteSel, tipoCasa());
    };
    $$('.modo-vista button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); definirVista(b.dataset.modo); }));
    // carregador oficial do Google Maps (importação dinâmica de bibliotecas)
    ((g) => { let h, a, k; const p = 'The Google Maps JavaScript API', c = 'google', l = 'importLibrary', q = '__ib__', m = document; let b = window; b = b[c] || (b[c] = {}); const d = b.maps || (b.maps = {}), r = new Set(), e = new URLSearchParams(); const u = () => h || (h = new Promise((f, n) => { a = m.createElement('script'); e.set('libraries', [...r] + ''); for (k in g) e.set(k.replace(/[A-Z]/g, (t) => '_' + t[0].toLowerCase()), g[k]); e.set('callback', c + '.maps.' + q); a.src = `https://maps.${c}apis.com/maps/api/js?` + e; d[q] = f; a.onerror = () => (h = n(Error(p + ' could not load.'))); m.head.append(a); })); d[l] ? console.warn(p + ' only loads once.') : (d[l] = (f, ...n) => r.add(f) && u().then(() => d[l](f, ...n))); })({ key: cfg.mapa.chave, v: 'weekly', language: 'pt-BR', region: 'BR' });
    const falhou = () => { definirVista('maquete'); $('.modo-vista').hidden = true; avisar('Não foi possível carregar o mapa real agora. Mostrando a maquete.'); };
    window.gm_authFailure = falhou;
    const alvo = (emp) => (emp.coord ? { lat: emp.coord[0], lng: emp.coord[1] } : { lat: cfg.mapa.cidade[0], lng: cfg.mapa.cidade[1] });
    let mapa = null, tipo = null, marcador = null, ultimo = null, camToken = 0;
    const camera = (emp, perto) => ({ center: { ...alvo(emp), altitude: emp.altitude || 215 }, range: emp.coord ? (perto ? 380 : 1150) : 6500, tilt: perto ? 62 : 58, heading: perto ? 35 : 20 });
    function girar(emp, perto) {
      if (tipo !== '3d' || reduzir) return;
      const tok = ++camToken;
      mapa.addEventListener('gmp-animationend', () => {
        if (ultimo !== emp.slug || tok !== camToken) return;
        mapa.flyCameraAround({ camera: camera(emp, perto), durationMillis: 90000, repeatCount: 1 });
      }, { once: true });
    }
    // o usuário assume a câmera: para a órbita automática e trata Ctrl + rolagem como zoom
    function controleUsuario(host) {
      const parar = () => { camToken++; try { mapa.stopCameraAnimation?.(); } catch (e) {} };
      ['pointerdown', 'touchstart'].forEach((ev) => host.addEventListener(ev, parar, { capture: true, passive: true }));
      host.addEventListener('wheel', (e) => {
        if (!(e.ctrlKey || e.metaKey) || tipo !== '3d') return;
        e.preventDefault(); e.stopPropagation(); parar();
        const r = mapa.range || 1000;
        mapa.range = Math.min(20000, Math.max(25, r * Math.exp(e.deltaY * 0.0022)));
      }, { capture: true, passive: false });
    }
    function marcar(emp, Marker3DElement) {
      if (marcador) marcador.remove();
      if (!emp.coord) return;
      try {
        marcador = new Marker3DElement({ position: { ...alvo(emp), altitude: 70 }, altitudeMode: 'RELATIVE_TO_GROUND', extruded: true, label: emp.curto });
        mapa.append(marcador);
      } catch (e) { marcador = null; }
    }
    let M3D = null;
    function ir(emp, perto = false) {
      ultimo = emp.slug;
      if (!mapa) return;
      if (tipo === '3d') {
        mapa.flyCameraTo({ endCamera: camera(emp, perto), durationMillis: perto ? 2500 : 4500 });
        girar(emp, perto);
        marcar(emp, M3D);
      } else {
        const c = alvo(emp);
        mapa.panTo(c); mapa.setZoom(emp.coord ? (perto ? 18 : 16) : 13);
        if (marcador) marcador.setMap(null);
        if (emp.coord) marcador = new google.maps.Marker({ position: c, map: mapa, title: emp.nome });
      }
      if (!emp.coord && !perto) avisar(`${emp.curto}: localização a confirmar com a Impera`);
    }
    async function iniciar() {
      try {
        const { Map3DElement, Marker3DElement, Model3DElement, Polygon3DElement } = await google.maps.importLibrary('maps3d');
        M3D = Marker3DElement; M3E = Model3DElement; P3E = Polygon3DElement;
        const cidade = { lat: cfg.mapa.cidade[0], lng: cfg.mapa.cidade[1], altitude: 0 };
        mapa = new Map3DElement({ center: { ...cidade, altitude: 215 }, range: 9000, tilt: 45, heading: 0, mode: 'SATELLITE', defaultUIHidden: true });
        caixa.append(mapa);
        tipo = '3d';
        controleUsuario(mapa);
        setTimeout(() => ir(atual), reduzir ? 0 : 1200);
      } catch (e3d) {
        try {
          const { Map } = await google.maps.importLibrary('maps');
          mapa = new Map(caixa, { center: alvo(atual), zoom: 14, mapTypeId: 'satellite', tilt: 45, disableDefaultUI: true, zoomControl: true, gestureHandling: 'cooperative' });
          tipo = '2d';
          setTimeout(() => ir(atual), 800);
        } catch (e2d) { falhou(); }
      }
    }
    const bRuas = $('[data-ruas]');
    bRuas?.addEventListener('click', (e) => {
      e.stopPropagation();
      const on = bRuas.getAttribute('aria-pressed') !== 'true';
      bRuas.setAttribute('aria-pressed', String(on));
      if (!mapa) return;
      if (tipo === '3d') mapa.mode = on ? 'HYBRID' : 'SATELLITE';
      else mapa.setMapTypeId(on ? 'hybrid' : 'satellite');
    });
    /* ---- simulação de obra sobre o mapa real ----
       Posição do lote: a planta é ilustrativa, então o lote é posicionado em torno da
       coordenada do empreendimento, na escala da área dos lotes (a confirmar com a planta oficial). */
    const OBRA = { base: { heading: 0, tilt: 270, roll: 0 }, frenteNorte: 180, vetor: true, range: 78, tilt: 60, ajusteChao: 12 };
    window.ImperaObra = OBRA;
    const urlModelo = (n) => new URL(`${cfg.raiz}assets/modelos/${n}.glb`, location.href).href;
    const statusObra = $('[data-obra]'), etapaObra = $('[data-obra-etapa]'), fillObra = $('[data-obra-fill]');
    let obraEls = [], obraContorno = null, obraRaf = 0, obraId = 0, M3E = null, P3E = null, contorno2d = null;
    function geoDoLote(l) {
      const P = planta, base = alvo(atual), rumo = ((atual.rumo || 0) * Math.PI) / 180;
      const s = Math.sqrt(atual.planta.areaBase / (l.w * l.h));
      const paraGeo = (px, py) => {
        let x = (px - P.W / 2) * s, y = (py - P.H / 2) * s; // x leste, y sul (metros)
        [x, y] = [x * Math.cos(rumo) - y * Math.sin(rumo), x * Math.sin(rumo) + y * Math.cos(rumo)];
        return { lat: base.lat - y / 111320, lng: base.lng + x / (111320 * Math.cos((base.lat * Math.PI) / 180)) };
      };
      const centro = paraGeo(l.x + l.w / 2, l.y + l.h / 2);
      const cantos = [[l.x, l.y], [l.x + l.w, l.y], [l.x + l.w, l.y + l.h], [l.x, l.y + l.h]].map(([a, b]) => paraGeo(a, b));
      const k = Math.min((l.w * s) / 9, (l.h * s) / 30);
      const heading = (l.frente === 'cima' ? OBRA.frenteNorte : OBRA.frenteNorte + 180) + (atual.rumo || 0);
      return { centro, cantos, k, heading };
    }
    function limparObra() {
      obraId++;
      cancelAnimationFrame(obraRaf);
      obraEls.forEach((e) => e.remove()); obraEls = [];
      obraContorno?.remove(); obraContorno = null;
      contorno2d?.setMap(null); contorno2d = null;
      if (statusObra) statusObra.hidden = true;
    }
    const suave = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
    function escalar(el, k, sy) {
      const y = Math.max(0.001, k * sy);
      if (OBRA.vetor) { try { el.scale = { x: k, y, z: k }; return; } catch (e) { OBRA.vetor = false; } }
      el.scale = Math.max(0.001, k * Math.min(1, sy * 1.0));
    }
    // altitude do chão no lote (para a câmera mirar a casa e não o subsolo)
    const cacheAlt = {};
    async function altitudeChao(p) {
      const k = `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`;
      if (k in cacheAlt) return cacheAlt[k];
      const reserva = (atual.altitude || 215) + 30;
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1800);
        const r = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${p.lat}&longitude=${p.lng}`, { signal: ctl.signal });
        clearTimeout(t);
        const v = (await r.json()).elevation?.[0];
        return (cacheAlt[k] = Number.isFinite(v) ? v : reserva);
      } catch (e) { return reserva; }
    }
    async function construir(l, tipoCasa) {
      limparObra();
      if (!mapa || tipo !== '3d' || !M3E || !planta) return;
      const id = obraId, g = geoDoLote(l);
      ultimo = 'obra';
      const chao = await altitudeChao(g.centro);
      if (id !== obraId) return;
      const cam = { center: { ...g.centro, altitude: chao + OBRA.ajusteChao }, range: OBRA.range, tilt: OBRA.tilt, heading: 30 };
      const ori = { heading: OBRA.base.heading + g.heading, tilt: OBRA.base.tilt, roll: OBRA.base.roll };
      if (marcador) { marcador.remove(); marcador = null; }
      try {
        obraContorno = new P3E({ outerCoordinates: [...g.cantos, g.cantos[0]], altitudeMode: 'CLAMP_TO_GROUND', fillColor: 'rgba(226,197,139,0.18)', strokeColor: '#e2c58b', strokeWidth: 4, drawsOccludedSegments: true });
        mapa.append(obraContorno);
      } catch (e) { obraContorno = null; }
      try {
        marcador = new M3D({ position: { ...g.centro, altitude: 16 }, altitudeMode: 'RELATIVE_TO_GROUND', extruded: true, label: `Lote ${l.num} · Quadra ${l.quadra}` });
        mapa.append(marcador);
      } catch (e) { marcador = null; }
      const etapas = [
        { n: 'tapume', rot: 'Isolando o terreno', ini: 0, dur: 900, modo: 'subir', sai: 10200 },
        { n: 'terreno', rot: 'Terraplanagem', ini: 700, dur: 900, modo: 'subir' },
        { n: 'fundacao', rot: 'Fundação', ini: 1500, dur: 1100, modo: 'subir' },
        { n: `${tipoCasa}-paredes`, rot: 'Levantando as paredes', ini: 2600, dur: 3000, modo: 'subir' },
        { n: `${tipoCasa}-cobertura`, rot: 'Laje e cobertura', ini: 5600, dur: 1500, modo: 'pousar' },
        { n: `${tipoCasa}-esquadrias`, rot: 'Esquadrias e acabamento', ini: 7100, dur: 1200, modo: 'subir' },
        { n: 'acabamento', rot: 'Paisagismo', ini: 8300, dur: 1300, modo: 'subir' },
      ];
      const FIM = 11000;
      etapas.forEach((e) => {
        const el = new M3E({ src: urlModelo(e.n), position: { ...g.centro, altitude: 0 }, altitudeMode: 'RELATIVE_TO_GROUND', orientation: ori, scale: 0.001 });
        e.el = el; mapa.append(el); obraEls.push(el);
      });
      mapa.flyCameraTo({ endCamera: cam, durationMillis: reduzir ? 0 : 2600 });
      const tok = ++camToken;
      setTimeout(() => mapa.addEventListener('gmp-animationend', () => {
        if (id !== obraId || tok !== camToken || reduzir) return;
        mapa.flyCameraAround({ camera: cam, durationMillis: 70000, repeatCount: 1 });
      }, { once: true }), 400);
      if (statusObra) { statusObra.hidden = false; statusObra.classList.remove('fim'); }
      const t0 = performance.now() + (reduzir ? -FIM : 2200);
      const passo = (agora) => {
        if (id !== obraId) return;
        const t = agora - t0;
        let rot = etapas[0].rot;
        for (const e of etapas) {
          const f = suave((t - e.ini) / e.dur);
          if (t >= e.ini) rot = e.rot;
          if (e.modo === 'pousar') {
            escalar(e.el, g.k, f > 0 ? 1 : 0);
            e.el.position = { ...g.centro, altitude: (1 - f) * 9 };
          } else escalar(e.el, g.k, f);
          if (e.sai && t > e.sai) { const s2 = 1 - suave((t - e.sai) / 700); escalar(e.el, g.k, s2); }
        }
        const pct = Math.max(0, Math.min(1, t / 9600));
        if (etapaObra) etapaObra.textContent = t < 0 ? 'Preparando o terreno' : pct >= 1 ? 'Casa pronta · representação ilustrativa' : `${rot} · ${Math.round(pct * 100)}%`;
        if (fillObra) fillObra.style.width = `${pct * 100}%`;
        if (t < FIM) obraRaf = requestAnimationFrame(passo);
        else {
          const tap = etapas[0].el; tap.remove(); obraEls = obraEls.filter((x) => x !== tap);
          setTimeout(() => { if (id === obraId) statusObra?.classList.add('fim'); }, 2500);
        }
      };
      obraRaf = requestAnimationFrame(passo);
    }
    function irLote(l, tipoCasa) {
      if (!mapa) return;
      if (tipo === '3d') { construir(l, tipoCasa); return; }
      limparObra();
      const g = geoDoLote(l);
      mapa.panTo(g.centro); mapa.setZoom(19);
      contorno2d = new google.maps.Polygon({ paths: g.cantos, strokeColor: '#e2c58b', strokeWeight: 3, fillColor: '#e2c58b', fillOpacity: 0.2, map: mapa });
    }
    iniciar();
    mapaReal = { definirVista, ir: (emp) => { limparObra(); ir(emp); }, perto: () => ir(atual, true), lote: irLote, limpar: limparObra };
  }

  /* ---------- abas ---------- */
  const abas = $$('.aba'), ind = $('.abas-ind');
  function moverInd() {
    const a = $('.aba.ativa');
    if (!a) return;
    ind.style.left = `${a.offsetLeft}px`; ind.style.width = `${a.offsetWidth}px`;
    if (celular.matches) a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduzir ? 'auto' : 'smooth' });
  }
  addEventListener('resize', moverInd);
  document.fonts?.ready.then(moverInd);
  abas.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); trocar(a.dataset.aba); }));

  function trocar(slug) {
    if (slug === atual.slug) return;
    atual = emps.find((e) => e.slug === slug);
    abas.forEach((a) => { const on = a.dataset.aba === slug; a.classList.toggle('ativa', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    moverInd();
    janela.classList.remove('exp-aerea', 'exp-planta'); fecharPlanta();
    mapaReal?.ir(atual);
    // cortina na vista aérea
    const cort = document.createElement('div'); cort.className = 'cortina'; cAerea.appendChild(cort);
    const fim = () => {
      carregarCena(); renderPlanta(); pilulaPadrao(); renderLocal();
      sim.valor = atual.valorRef; sim.ref = ''; calcular();
      renderEm((performance.now() - t0) / 1000);
      setTimeout(montarGaleria, 450);
      if (reduzir) { cort.remove(); return; }
      cort.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)' }], { duration: 560, easing: EASE_OUT, fill: 'forwards' }).onfinish = () => cort.remove();
    };
    if (reduzir) fim();
    else cort.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 380, easing: EASE, fill: 'forwards' }).onfinish = fim;
    // títulos e mergulho
    rolar($('[data-t="curto"]'), atual.curto, 0);
    rolar($('[data-t="curtoSel"]'), atual.curto.replace('Complexo ', ''), 0);
    $$('.sl-item').forEach((it) => it.classList.toggle('ativo', it.dataset.aba === atual.slug));
    rolar($('[data-t="tituloPlanta"]'), atual.planta ? `Planta ${atual.de} ${atual.curto}` : atual.curto, 140);
    rolar($('[data-t="local"]'), atual.local, 210);
    janela.classList.remove('mergulho'); void janela.offsetWidth; janela.classList.add('mergulho');
    setTimeout(() => janela.classList.remove('mergulho'), 1000);
    const pl = atual.planta ? window.Impera.gerarPlanta(atual.planta) : null;
    avisar(pl ? `${atual.curto}: ${pl.contagem.disp} lotes disponíveis` : `${atual.curto}: ${atual.status.toLowerCase()}`);
  }

  /* ---------- abertura: o showroom só faz a entrada quando o visitante chega até ele ---------- */
  function irAoPalco() { window.scrollTo({ top: palco.getBoundingClientRect().top + window.scrollY, behavior: reduzir ? 'auto' : 'smooth' }); }
  const temAbertura = !!document.getElementById('abertura');
  const quandoEntrar = (fn) => {
    if (!temAbertura || window.ImperaAbertura?.entrou()) fn();
    else window.addEventListener('impera:entrou', fn, { once: true });
  };

  /* ---------- modo apresentação (?apresentacao): escolhe um lote sozinho ---------- */
  if (/[?&]apresentacao\b/.test(location.search)) {
    const escolher = () => { const l = planta?.lotes.filter((x) => x.status === 'disp')[5]; if (l) selecionarLote(l); };
    quandoEntrar(() => setTimeout(escolher, mapaReal ? 4500 : 3600));
  }

  /* ---------- início ---------- */
  renderPlanta(); pilulaPadrao(); renderLocal(); definirPrazo(60); moverInd();
  renderEm(0);
  setTimeout(montarGaleria, modoRec ? 0 : 900);
  sim.valor = atual.valorRef;
  S('parcela')._v = 0; S('valor')._v = 0; S('total')._v = 0;
  if (reduzir || modoRec) { palco.classList.remove('intro'); calcular(); }
  else {
    quandoEntrar(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      palco.classList.add('abrindo'); palco.classList.remove('intro');
      setTimeout(calcular, 1400);
      setTimeout(() => palco.classList.remove('abrindo'), 2800);
    })));
  }
})();
