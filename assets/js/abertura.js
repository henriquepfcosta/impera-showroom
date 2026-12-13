/* Abertura: a logo se desenha (arco, colunas subindo, nome) sobre a foto do fundador.
   Ao rolar, a abertura se desfaz e revela o showroom. Aparece em toda visita. */
(() => {
  const ab = document.getElementById('abertura');
  if (!ab) return;
  const palcoAb = ab.querySelector('.ab-palco');
  const corpo = document.body;
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const apresentacao = /[?&]apresentacao\b/.test(location.search);

  // sempre começa na abertura (o navegador não restaura a rolagem anterior)
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) window.scrollTo(0, 0);
  corpo.classList.add('em-abertura');

  let entrou = false;
  const avisarEntrada = () => {
    if (entrou) return;
    entrou = true;
    window.dispatchEvent(new CustomEvent('impera:entrou'));
  };
  window.ImperaAbertura = { entrou: () => entrou };

  // progresso da rolagem: 0 = abertura inteira, 1 = showroom à vista
  let pedido = 0;
  function atualizar() {
    pedido = 0;
    const p = Math.min(1, Math.max(0, window.scrollY / (ab.offsetHeight * 0.92)));
    palcoAb.style.setProperty('--p', p.toFixed(4));
    const fim = p >= 0.999;
    palcoAb.classList.toggle('fim', fim);
    corpo.classList.toggle('em-abertura', !fim);
    if (p > 0.45) avisarEntrada();
  }
  // topo do showroom: é onde a rolagem "trava" um instante antes de seguir para o resto da página
  const palco = document.querySelector('.palco');
  const topoPalco = () => Math.round((palco ? palco.getBoundingClientRect().top + window.scrollY : ab.offsetHeight));

  // trava: por um instante, ignora rolagem para baixo (inclusive a inércia do touchpad),
  // para o visitante assentar no showroom antes de continuar a página
  let trava = 0, travaIni = 0;
  const travado = () => performance.now() < trava;
  const raiz = document.documentElement;
  function soltarQuandoPassar() {
    if (travado()) setTimeout(soltarQuandoPassar, 80);
    else raiz.classList.remove('travado');
  }
  function travar(ms) {
    const t = performance.now(); travaIni = t; trava = t + ms;
    if (!raiz.classList.contains('travado')) { raiz.classList.add('travado'); setTimeout(soltarQuandoPassar, 80); }
  }
  function estender() { const t = performance.now(); if (t - travaIni < 2600) trava = Math.max(trava, t + 260); }
  window.addEventListener('wheel', (e) => {
    if (travado() && e.deltaY > 0) { e.preventDefault(); estender(); }
  }, { passive: false });
  let toqueY = 0;
  window.addEventListener('touchstart', (e) => { toqueY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (travado() && e.touches[0].clientY < toqueY) { e.preventDefault(); estender(); }
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (travado() && ['PageDown', 'ArrowDown', ' ', 'End'].includes(e.key) && !e.target.closest?.('input, textarea, select')) e.preventDefault();
  });

  // links internos (#contato, pular para o conteúdo) passam direto, sem trava
  let livre = 0;
  document.addEventListener('click', (e) => { if (e.target.closest?.('a[href*="#"]')) livre = performance.now() + 1500; }, true);

  // se a rolagem parar no meio da transição, completa o movimento na direção em que o visitante ia
  let ultimoY = window.scrollY, direcao = 1, parada = 0, auto = false;
  function assentar() {
    const y = window.scrollY, alvo = topoPalco();
    if (auto || y <= 2 || y >= alvo - 2 || performance.now() < livre) return;
    auto = true;
    if (direcao > 0) travar(1500);
    window.scrollTo({ top: direcao > 0 ? alvo : 0, behavior: reduzir ? 'auto' : 'smooth' });
    setTimeout(() => { auto = false; }, 900);
  }
  window.addEventListener('scroll', () => {
    if (!pedido) pedido = requestAnimationFrame(atualizar);
    const y = window.scrollY, alvo = topoPalco();
    if (y !== ultimoY) direcao = y > ultimoY ? 1 : -1;
    // passou direto do topo do showroom vindo da abertura: volta para o topo e segura
    if (direcao > 0 && ultimoY < alvo - 2 && y > alvo + 2 && performance.now() > livre) {
      travar(1100);
      window.scrollTo({ top: alvo, behavior: 'auto' });
      ultimoY = alvo;
      return;
    }
    ultimoY = y;
    clearTimeout(parada);
    parada = setTimeout(assentar, 160);
  }, { passive: true });
  window.addEventListener('resize', atualizar);
  atualizar();
  if (location.hash) avisarEntrada();

  const entrar = () => { travar(1500); window.scrollTo({ top: topoPalco(), behavior: reduzir ? 'auto' : 'smooth' }); };
  ab.querySelector('[data-ab-entrar]').addEventListener('click', entrar);

  // brilho dourado que atravessa a logo depois que ela se forma, e de novo de tempos em tempos
  const grad = document.getElementById('ab-brilho');
  function brilhar() {
    if (!grad || reduzir || palcoAb.classList.contains('fim')) return;
    const t0 = performance.now(), dur = 1700;
    const passo = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      grad.setAttribute('gradientTransform', `translate(${(-760 + e * 1520).toFixed(1)} 0)`);
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  // começa a animação no próximo quadro (para a transição partir do estado inicial)
  requestAnimationFrame(() => requestAnimationFrame(() => palcoAb.classList.add('rodar')));
  if (!reduzir) {
    setTimeout(brilhar, 4700);
    setInterval(brilhar, 8000);
    // depois que a logo se forma, entra o movimento contínuo (ondas, luz no arco, letras)
    setTimeout(() => palcoAb.classList.add('viva'), 4500);
    poeira();
  }

  // poeira dourada subindo devagar ao fundo
  function poeira() {
    const cv = ab.querySelector('.ab-po');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, ps = [];
    const novo = (y) => ({ x: Math.random() * w, y: y ?? h + Math.random() * 40, r: (0.6 + Math.random() * 1.6) * dpr, v: (6 + Math.random() * 16) * dpr, f: Math.random() * Math.PI * 2, a: 0.25 + Math.random() * 0.55 });
    function medir() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.width = Math.round(cv.clientWidth * dpr); h = cv.height = Math.round(cv.clientHeight * dpr);
      const n = Math.round(Math.min(70, (cv.clientWidth * cv.clientHeight) / 22000));
      ps = Array.from({ length: n }, () => novo(Math.random() * h));
    }
    medir();
    window.addEventListener('resize', medir);
    let antes = performance.now();
    function quadro(t) {
      const dt = Math.min(0.05, (t - antes) / 1000); antes = t;
      if (!palcoAb.classList.contains('fim') && !document.hidden) {
        ctx.clearRect(0, 0, w, h);
        for (const p of ps) {
          p.y -= p.v * dt; p.f += dt * 0.9;
          const x = p.x + Math.sin(p.f) * 14 * dpr;
          if (p.y < -10) Object.assign(p, novo());
          const brilho = p.a * (0.55 + 0.45 * Math.sin(p.f * 2.3));
          ctx.beginPath();
          ctx.fillStyle = `rgba(232, 205, 140, ${brilho.toFixed(3)})`;
          ctx.shadowColor = 'rgba(255, 220, 150, .8)'; ctx.shadowBlur = 6 * dpr;
          ctx.arc(x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
      }
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
  }

  // modo apresentação: depois que a logo se forma, desce sozinho para o showroom
  if (apresentacao) setTimeout(entrar, reduzir ? 800 : 5200);
})();
