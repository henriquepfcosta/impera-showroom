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
  // se a rolagem parar no meio da transição, completa o movimento na direção em que o visitante ia
  let ultimoY = window.scrollY, direcao = 1, parada = 0, auto = false;
  function assentar() {
    const y = window.scrollY, h = ab.offsetHeight;
    if (auto || y <= 2 || y >= h - 2 || y > h) return;
    auto = true;
    window.scrollTo({ top: direcao > 0 ? h : 0, behavior: reduzir ? 'auto' : 'smooth' });
    setTimeout(() => { auto = false; }, 900);
  }
  window.addEventListener('scroll', () => {
    if (!pedido) pedido = requestAnimationFrame(atualizar);
    const y = window.scrollY;
    if (y !== ultimoY) direcao = y > ultimoY ? 1 : -1;
    ultimoY = y;
    clearTimeout(parada);
    parada = setTimeout(assentar, 180);
  }, { passive: true });
  window.addEventListener('resize', atualizar);
  atualizar();
  if (location.hash) avisarEntrada();

  const entrar = () => window.scrollTo({ top: ab.offsetHeight, behavior: reduzir ? 'auto' : 'smooth' });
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
    setTimeout(brilhar, 3300);
    setInterval(brilhar, 8000);
  }

  // modo apresentação: depois que a logo se forma, desce sozinho para o showroom
  if (apresentacao) setTimeout(entrar, reduzir ? 800 : 5200);
})();
