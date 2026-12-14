// Gera as páginas estáticas do site a partir de src/dados.mjs.
// Uso: node build.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { gerarModelosCasa } from './src/casa3d.mjs';
import { readFileSync } from 'node:fs';
const LOGO = JSON.parse(readFileSync(new URL('./src/logo-partes.json', import.meta.url), 'utf8'));
import { empresa, empreendimentos, areasDeInteresse, GOOGLE_MAPS_CHAVE, MURIAE } from './src/dados.mjs';

// Enquanto for demonstração, o site pede ao Google para não indexar. Para a versão oficial: OFICIAL=1 node build.mjs
const DEMO = process.env.OFICIAL !== '1';
// versão dos arquivos: força o navegador a baixar CSS e JS novos a cada publicação
const V = Date.now().toString(36);
const TAXA_MENSAL = 0.009; // taxa de exemplo do simulador (0,9% a.m.) — confirmar com a Impera

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wa = (msg) => `https://wa.me/${empresa.whatsapp}?text=${encodeURIComponent(msg)}`;
const rv = (p, campo) => (p.revisar?.includes(campo) ? ' data-revisar' : '');
const end = empresa.endereco;
const enderecoLinha = `${end.rua}, ${end.bairro}, ${end.cidade}-${end.uf}, CEP ${end.cep}`;
const fmtFone = (n) => `(${n.slice(2, 4)}) ${n.slice(4, 9)}-${n.slice(9)}`;
const MSG_GERAL = 'Olá! Vim pelo site da Impera e gostaria de falar com um consultor.';

// ícones de linha
const sv = (d, cls = 'ico ico-l') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  casa: sv('<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>'),
  folha: sv('<path d="M5 19C5 11 11 5 19 5c0 8-6 14-14 14Z"/><path d="M5 19 13 11"/>'),
  onda: sv('<path d="M3 9c3-2.5 6 2.5 9 0s6-2.5 9 0"/><path d="M3 15c3-2.5 6 2.5 9 0s6-2.5 9 0"/>'),
  chale: sv('<path d="M3 20 12 4l9 16"/><path d="M8 20l4-7 4 7"/><path d="M2 20h20"/>'),
  cristo: sv('<path d="M12 3v10"/><path d="M8 6.5h8"/><path d="M3 21c2.5-5 5.5-8 9-8s6.5 3 9 8"/>'),
  geral: sv('<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'),
  planta: sv('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2Z"/><path d="M9 4v14M15 6v14"/>'),
  calc: sv('<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>'),
  pin: sv('<path d="M12 21s-7-6.4-7-12a7 7 0 0 1 14 0c0 5.6-7 12-7 12Z"/><circle cx="12" cy="9" r="2.5"/>'),
  galeria: sv('<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>'),
  lote: sv('<path d="M4 7h16v12H4z"/><path d="M4 11h16M12 7v12"/><path d="M12 3v4"/>'),
  cal: sv('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
  exp: sv('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  ant: sv('<path d="M15 6l-6 6 6 6"/>'),
  prox: sv('<path d="m9 6 6 6-6 6"/>'),
  play: sv('<path d="M8 5v14l11-7Z" fill="currentColor"/>', 'ico ico-l ico-play'),
  pausa: sv('<path d="M8 5v14M16 5v14" stroke-width="2.4"/>', 'ico ico-l ico-pausa'),
  baixo: sv('<path d="m6 9 6 6 6-6"/>'),
  seta: sv('<path d="M4 12h16m-6-6 6 6-6 6"/>', 'ico ico-l ico-seta'),
  ok: sv('<path d="m5 12 4.5 4.5L19 7"/>'),
  mapa: sv('<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  wa: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M7.4 19.6A8.7 8.7 0 1 0 4.9 16.9L3.5 20.8Z"/><path fill="currentColor" d="M9.3 7.3c.3 0 .4.1.6.5l.9 2.1c.1.2.1.4 0 .6l-.6.8c-.2.2-.2.4 0 .7.5.9 1.2 1.6 2 2.2.3.2.6.4.9.5.2.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l2.1 1c.3.1.4.3.4.5 0 .9-.6 1.8-1.5 2.1-.7.2-1.4.2-2.6-.3-2.6-1-4.6-3.3-5.4-5.2-.4-1-.4-2 .1-2.8.3-.6.6-1 1-1.2.2-.2.4-.3.5-.3z"/></svg>',
};

function config(ativo, raiz, real) {
  return JSON.stringify({
    mapa: real ? { chave: GOOGLE_MAPS_CHAVE, cidade: MURIAE } : null,
    whatsapp: empresa.whatsapp,
    taxaMensal: TAXA_MENSAL,
    ativo: ativo.slug,
    raiz,
    empreendimentos: empreendimentos.map((p) => ({
      slug: p.slug, coord: p.coord, altitude: p.altitude, de: p.de, em: p.em, nome: p.nome, curto: p.curto, tipo: p.tipo, status: p.status, local: p.local, cena: p.cena,
      planta: p.planta, valorRef: p.valorRef, distancias: p.distancias, imagem: p.imagem, resumo: p.resumo,
      diferenciais: p.diferenciais, revisar: p.revisar,
    })),
  });
}

function rodape(raiz) {
  return `<footer class="rodape">
  <div class="rodape-in">
    <div class="rodape-marca">
      <p class="marca"><span class="marca-nome">IMPERA</span><span class="marca-sub">Incorporações</span></p>
      <p>Credibilidade para construir. Parceria para crescer. Oportunidade para transformar.</p>
    </div>
    <div>
      <p class="rodape-tit">Empreendimentos</p>
      <ul class="rodape-lista">${empreendimentos.map((p) => `<li><a href="${raiz}empreendimentos/${p.slug}/">${esc(p.curto)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <p class="rodape-tit">Atendimento</p>
      <ul class="rodape-lista">
        <li><a href="https://wa.me/${empresa.whatsapp}" target="_blank" rel="noopener">${fmtFone(empresa.whatsapp)}</a></li>
        <li><a href="https://wa.me/${empresa.whatsappAlt}" target="_blank" rel="noopener">${fmtFone(empresa.whatsappAlt)}</a></li>
        <li><a href="https://www.instagram.com/${empresa.instagram}" target="_blank" rel="noopener">@${empresa.instagram}</a></li>
        <li>${esc(enderecoLinha)}</li>
      </ul>
    </div>
  </div>
  <div class="rodape-base">
    <p>© <span data-ano>2026</span> Impera Incorporações. ${empresa.creci}. Responsável técnico: ${empresa.responsavel.nome}, ${empresa.responsavel.creci}. As vistas 3D, plantas e valores exibidos são representações ilustrativas.</p>
  </div>
</footer>
<a class="wa-flutuante" href="${wa(MSG_GERAL)}" target="_blank" rel="noopener" aria-label="Conversar no WhatsApp">${I.wa}</a>`;
}

/* ---------- Showroom (primeira tela) ---------- */
function showroom(p, raiz, h1, real = false) {
  const temPlanta = !!p.planta;
  return `<div id="palco" class="palco intro" data-ativo="${p.slug}">
  <div id="cena" class="cena" aria-hidden="true">
    <div class="cena-fundo" style="background-image:url('${esc(p.imagem)}')"></div>
    <canvas id="cena3d" class="cena-canvas"></canvas>
    <div class="cena-sol"></div><div class="cena-vinheta"></div><div class="cena-veu"></div>
  </div>

  <div class="sr-topo">
    <a class="marca sr-marca glass" href="${raiz}" aria-label="Impera Incorporações, página inicial"><span class="marca-nome">IMPERA</span><span class="marca-sub">Incorporações</span></a>
    <nav class="abas glass" aria-label="Empreendimentos">
      <span class="abas-ind" aria-hidden="true"></span>
      ${empreendimentos
        .map((o) => `<a class="aba${o.slug === p.slug ? ' ativa' : ''}" href="${raiz}empreendimentos/${o.slug}/" data-aba="${o.slug}"${o.slug === p.slug ? ' aria-current="page"' : ''}>${I[o.icone]}<span>${esc(o.curto.replace('Complexo ', ''))}</span></a>`)
        .join('\n      ')}
    </nav>
    <button type="button" class="seletor glass" aria-haspopup="dialog" aria-expanded="false" aria-controls="seletor-lista"><span class="seletor-rot">Empreendimento</span><strong data-t="curtoSel">${esc(p.curto.replace('Complexo ', ''))}</strong>${I.baixo}</button>
    <a class="btn-vidro glass sr-wa" href="${wa(MSG_GERAL)}" target="_blank" rel="noopener" aria-label="Falar com um consultor no WhatsApp">${I.wa}<span>Falar com um consultor</span></a>
  </div>

  <div class="seletor-lista" id="seletor-lista" role="dialog" aria-label="Escolha o empreendimento" hidden>
    <div class="sl-cab"><p>Empreendimentos</p><button type="button" class="btn-redondo" data-fechar-seletor aria-label="Fechar">×</button></div>
    ${empreendimentos
      .map((o) => `<button type="button" class="sl-item${o.slug === p.slug ? ' ativo' : ''}" data-aba="${o.slug}"><span class="sl-foto" style="background-image:url('${esc(o.imagem)}')"></span><span class="sl-txt"><strong>${esc(o.curto)}</strong><span>${esc(o.tipo)}, ${esc(o.status.toLowerCase())}</span></span>${I.prox}</button>`)
      .join('\n    ')}
  </div>

  <nav class="trilho glass" aria-label="Controles do showroom">
    <button type="button" class="trilho-btn" data-acao="geral" aria-label="Ver o empreendimento inteiro">${I.geral}<span class="dica glass">Visão geral</span></button>
    <button type="button" class="trilho-btn" data-acao="planta" aria-label="Planta em tela cheia">${I.planta}<span class="dica glass">Planta em tela cheia</span></button>
    <span class="trilho-sep" aria-hidden="true"></span>
    ${[
      ['calc', 'Simulação', 'sim', true],
      ['pin', 'Localização', 'local', false],
      ['galeria', 'Galeria', 'galeria', false],
    ]
      .map(([ic, nome, alvo, on]) => `<button type="button" class="trilho-btn trilho-chave${on ? ' ativo' : ''}" data-chave="${alvo}" aria-pressed="${on}" aria-label="${nome}">${I[ic]}<span class="dica glass" data-dica-on="Ocultar ${nome.toLowerCase()}" data-dica-off="Mostrar ${nome.toLowerCase()}">${on ? 'Ocultar' : 'Mostrar'} ${nome.toLowerCase()}</span></button>`)
      .join('\n    ')}
  </nav>

  <div class="sr-ui">
    <section class="janela glass oculta-local oculta-galeria" aria-labelledby="sr-h1">
      <h1 id="sr-h1" class="vh">${esc(h1)}</h1>
      <div class="col-esq">
        <div class="card c-aerea" data-card="aerea" data-vista="${real ? 'real' : 'maquete'}" role="button" tabindex="0" aria-label="Ampliar a vista aérea">
          <canvas class="aerea-canvas"></canvas>
          ${real ? '<div class="mapa-real" aria-label="Mapa de satélite do Google com o empreendimento"></div>' : ''}
          <div class="aerea-grad"></div>
          <div class="aerea-topo">
            <span class="chip glass chip-vivo"><i class="ponto"></i><span data-chip-vista>${real ? 'Mapa real' : 'Vista aérea 3D'}</span></span>
            <span class="selo-ilustr" data-selo-vista>${real ? 'Imagens do Google · localização a confirmar' : 'Representação ilustrativa'}</span>
            <span class="aerea-acoes">
              ${real ? '<button type="button" class="chip glass chip-ruas" data-ruas aria-pressed="false">Ruas</button><span class="modo-vista glass" role="group" aria-label="Tipo de vista"><button type="button" class="ativo" data-modo="real" aria-pressed="true">Mapa real</button><button type="button" data-modo="maquete" aria-pressed="false">Maquete 3D</button></span>' : ''}
              <span class="casa-tipo glass" role="group" aria-label="Casa simulada no lote"><button type="button" class="ativo" data-casa="terrea" aria-pressed="true">Térrea</button><button type="button" data-casa="sobrado" aria-pressed="false">Sobrado</button></span>
            </span>
          </div>
          ${real ? `<div class="obra-status glass" data-obra hidden><span data-obra-etapa>Preparando o terreno</span><i class="obra-barra"><i data-obra-fill></i></i></div>` : ''}
          <div class="aerea-nome">
            <strong data-t="curto" class="rola">${esc(p.curto)}</strong>
            <span class="aerea-status rola" data-t="status">${esc(p.tipo)}</span>
          </div>
          <div class="c-lote glass recolhido" data-card="lote">
            <div class="lote-corpo">
              <button type="button" class="btn-sem lote-fechar" data-lote-fechar aria-label="Recolher o cartão do lote">${I.prox}</button>
              <div class="lote-txt"><strong class="rola" data-lote-tit>Escolha um lote</strong><span class="rola" data-lote-sub>na planta ao lado</span></div>
              <button type="button" class="btn-sem lote-sim" data-lote-sim aria-label="Simular a parcela deste lote">${I.calc}</button>
              <a class="btn-redondo btn-wa-lote" data-lote-wa href="${wa(MSG_GERAL)}" target="_blank" rel="noopener" aria-label="Falar sobre este lote no WhatsApp">${I.wa}</a>
            </div>
            <button type="button" class="lote-abrir" data-lote-abrir aria-expanded="false" aria-label="Ver lote">${I.lote}</button>
          </div>
        </div>
        <div class="card c-sim" data-card="sim">
          <span class="sim-ico" title="Simulação ilustrativa com taxa de exemplo de 0,9% ao mês">${I.calc}</span>
          <div class="sim-bloco sim-entrada" role="group" aria-label="Entrada">
            <span class="sim-rot">Entrada</span>
            <span class="chips">${[10, 20, 30].map((v) => `<button type="button" class="chip-ent${v === 20 ? ' ativo' : ''}" data-entrada="${v}">${v}%</button>`).join('')}</span>
          </div>
          <div class="sim-bloco sim-prazo">
            <span class="sim-rot">Prazo <b data-prazo>60</b> meses</span>
            <div class="prazo-trilho" role="slider" tabindex="0" aria-label="Prazo em meses" aria-valuemin="12" aria-valuemax="120" aria-valuenow="60" aria-valuetext="60 meses"><div class="prazo-fill"></div><span class="prazo-pega"></span></div>
          </div>
          <div class="sim-bloco sim-res" aria-live="polite">
            <span class="sim-rot">Parcela estimada</span>
            <p class="sim-parcela"><span data-sim="n">60×</span> <strong data-sim="parcela">R$ 0</strong></p>
            <span class="sim-linha" data-revisar>Lote <b data-sim="valor">R$ 0</b> · total <b data-sim="total">R$ 0</b> · ilustrativa</span>
          </div>
          <a class="btn-sim" data-sim="wa" href="#" target="_blank" rel="noopener">${I.wa}<span>Enviar</span></a>
        </div>
      </div>
      <div class="col-dir">
        <div class="card c-planta" data-card="planta" role="region" aria-labelledby="tit-planta">
          <div class="card-cab">
            <h2 id="tit-planta" class="card-tit rola" data-t="tituloPlanta">${temPlanta ? `Planta ${p.de} ${esc(p.curto)}` : esc(p.curto)}</h2>
            <ul class="legenda" aria-label="Legenda"></ul>
            <button type="button" class="btn-redondo btn-girar" data-acao="ampliar-planta" aria-label="Ampliar a planta">${I.exp}</button>
            <button type="button" class="btn-redondo modal-fechar" data-fechar-planta aria-label="Fechar a planta">×</button>
          </div>
          <div class="planta-area">
            <div class="planta-svg"></div>
            <div class="apresenta" hidden>
              <div class="apresenta-foto"><img alt="" loading="lazy"></div>
              <div class="apresenta-txt">
                <p class="apresenta-status"></p>
                <p class="apresenta-resumo"></p>
                <ul class="apresenta-dif"></ul>
                <a class="btn btn-ouro btn-p apresenta-cta" target="_blank" rel="noopener" href="#">${I.wa}Receber o material completo</a>
              </div>
            </div>
          </div>
          <div class="zoom-ctrl"><button type="button" class="btn-redondo" data-zoom="-1" aria-label="Diminuir a planta">−</button><button type="button" class="btn-redondo" data-zoom="1" aria-label="Aumentar a planta">+</button></div>
          <div class="modal-lote" aria-live="polite">
            <p class="ml-tit" data-ml-tit>Toque em um lote verde</p>
            <p class="ml-sub" data-ml-sub>Os lotes disponíveis estão em verde.</p>
            <div class="ml-acoes">
              <button type="button" class="btn btn-ouro btn-p" data-ml="mapa">Ver no mapa</button>
              <button type="button" class="btn btn-contorno btn-p" data-ml="sim">Simular</button>
              <a class="btn btn-contorno btn-p" data-ml="wa" target="_blank" rel="noopener" href="${wa(MSG_GERAL)}">${I.wa}Quero</a>
            </div>
          </div>
        </div>
        <div class="card c-local" data-card="local">
          <svg class="local-mapa" viewBox="0 0 240 110" aria-hidden="true">
            <g class="ruas"><path d="M-10 78 C 40 70, 80 40, 130 46 S 210 70, 250 30"/><path d="M60 -10 C 70 30, 90 70, 84 120"/><path d="M150 -10 C 140 30, 170 60, 160 120"/><path d="M-10 30 C 50 26, 120 20, 250 12" class="fina"/><path d="M0 100 C 60 96, 160 104, 250 92" class="fina"/></g>
            <g class="pino"><circle cx="124" cy="46" r="14" class="pulso"/><circle cx="124" cy="46" r="5"/></g>
          </svg>
          <div class="local-corpo">
            <div class="local-cab"><h2 class="card-tit-p">Localização</h2><span class="rola" data-t="local">${esc(p.local)}</span></div>
            <ul class="distancias"${rv(p, 'distancias')}>${p.distancias.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('')}</ul>
            <a class="link-ouro local-link" data-mapa target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(`${p.nome} ${p.local}`)}">Abrir no mapa ${I.mapa}</a>
          </div>
        </div>
        <div class="card c-galeria" data-card="galeria">
          <button type="button" class="gal-foto" aria-label="Ver imagem ampliada"><img alt="" data-gal-img><span class="gal-cortina"></span></button>
          <div class="gal-info">
            <div class="gal-topo"><span class="chip glass">${I.galeria}Galeria</span><span class="gal-cont" data-gal-cont>1 / 4</span></div>
            <div><p class="gal-leg rola" data-gal-leg>Vista aérea</p><p class="gal-tipo rola" data-gal-tipo>Representação ilustrativa</p></div>
            <div class="gal-barra"><span></span></div>
            <div class="gal-ctrl">
              <button type="button" class="btn-sem" data-gal="ant" aria-label="Imagem anterior">${I.ant}</button>
              <button type="button" class="btn-redondo btn-marfim" data-gal="play" aria-label="Pausar a apresentação">${I.pausa}${I.play}</button>
              <button type="button" class="btn-sem" data-gal="prox" aria-label="Próxima imagem">${I.prox}</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>

  <nav class="nav-app glass" aria-label="Navegação do showroom">
    <button type="button" data-nav="mapa">${I.pin}<span>Mapa</span></button>
    <button type="button" data-nav="sim">${I.calc}<span>Simular</span></button>
    <button type="button" class="nav-lote" data-nav="lote">${I.lote}<span data-escolher-txt>${temPlanta ? 'Escolher lote' : 'Material'}</span></button>
    <button type="button" data-nav="galeria">${I.galeria}<span>Galeria</span></button>
    <a href="${wa(MSG_GERAL)}" target="_blank" rel="noopener" data-nav-wa>${I.wa}<span>Contato</span></a>
  </nav>

  <div class="aviso glass" role="status" aria-live="polite"><span class="aviso-ok">${I.ok}</span><span data-aviso></span></div>
  <a class="sr-descer" href="#conteudo">Conheça a Impera ${I.prox}</a>
  <div class="visor" hidden><button type="button" class="btn-redondo visor-fechar" aria-label="Fechar">×</button><img alt=""></div>
</div>`;
}

function contato(origem) {
  return `<section class="secao contato" id="contato" aria-labelledby="contato-tit">
  <div class="contato-in">
    <div class="contato-txt">
      <h2 id="contato-tit" class="tit-2">Vamos conversar sobre o seu próximo endereço.</h2>
      <p class="lead">Conte o que você procura. A mensagem chega pronta no WhatsApp da Impera e um consultor responde pessoalmente.</p>
      <dl class="contato-dados">
        <div><dt>Escritório</dt><dd>${esc(enderecoLinha)}</dd></div>
        <div><dt>WhatsApp</dt><dd><a href="https://wa.me/${empresa.whatsapp}" target="_blank" rel="noopener">${fmtFone(empresa.whatsapp)}</a><br><a href="https://wa.me/${empresa.whatsappAlt}" target="_blank" rel="noopener">${fmtFone(empresa.whatsappAlt)}</a></dd></div>
        <div><dt>Instagram</dt><dd><a href="https://www.instagram.com/${empresa.instagram}" target="_blank" rel="noopener">@${empresa.instagram}</a></dd></div>
      </dl>
    </div>
    <form class="form" data-wa-form data-origem="${esc(origem)}" novalidate>
      <label class="campo"><span class="campo-rot">Seu nome</span><input name="nome" autocomplete="name" required></label>
      <label class="campo"><span class="campo-rot">O que você procura</span>
        <select name="interesse">${areasDeInteresse.map((a) => `<option>${a}</option>`).join('')}</select>
      </label>
      <label class="campo"><span class="campo-rot">Mensagem <span class="opcional">opcional</span></span><textarea name="mensagem" rows="3"></textarea></label>
      <p class="form-erro" role="alert" hidden>Escreva seu nome para o consultor saber com quem está falando.</p>
      <button class="btn btn-ouro" type="submit">${I.wa}Enviar pelo WhatsApp</button>
    </form>
  </div>
  <div class="mapa">
    <iframe title="Mapa: escritório da Impera em Muriaé" loading="lazy" referrerpolicy="no-referrer-when-downgrade"
      src="https://www.google.com/maps?q=${encodeURIComponent(`${end.rua}, ${end.cidade} - ${end.uf}`)}&output=embed"></iframe>
  </div>
</section>`;
}

// Abertura: logo vetorizada (arco, colunas, nome) com a foto do fundador como marca d'água.
// Ao rolar, a abertura se desfaz e revela o showroom.
function abertura() {
  const s = 0.9, tx = 644 - 218.25 * s, ty = -289.8;
  const letras = Object.entries(LOGO.letras).map(([c, d], i) => `<g class="ab-l" style="--i:${i}">${d}</g>`).join('');
  const sub = LOGO.sub.map((d, i) => `<path class="ab-s" style="--i:${i}" d="${d}"/>`).join('');
  const subLuz = LOGO.sub.map((d) => `<path d="${d}"/>`).join('');
  return `
<section class="abertura" id="abertura" aria-label="Impera Incorporações">
  <div class="ab-palco">
    <div class="ab-foto" style="--foto:url('${empresa.fotoResponsavel}')" role="img" aria-label="${esc(empresa.responsavel.nome)}, fundador da Impera"></div>
    <div class="ab-vinheta"></div>
    <div class="ab-centro">
      <div class="ab-marca">
      <svg class="ab-logo" viewBox="330 -276 630 548" role="img" aria-label="Impera Incorporações">
        <defs>
          <linearGradient id="ab-brilho" gradientUnits="userSpaceOnUse" x1="330" y1="0" x2="960" y2="0" gradientTransform="translate(-760 0)">
            <stop offset="0" stop-color="#b3a477" stop-opacity="0"/><stop offset=".42" stop-color="#f6e7bd" stop-opacity="0"/><stop offset=".5" stop-color="#fff4d6" stop-opacity=".95"/><stop offset=".58" stop-color="#f6e7bd" stop-opacity="0"/><stop offset="1" stop-color="#b3a477" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <g class="ab-icone" transform="translate(${tx.toFixed(2)} ${ty}) scale(${s})">
          <path class="ab-arco ab-arco-ext" d="${LOGO.arcoExt}" pathLength="1"/>
          <path class="ab-arco ab-arco-int" d="${LOGO.arcoInt}" pathLength="1"/>
          <path class="ab-arco-luz" d="${LOGO.arcoExt}" pathLength="1"/>
          <path class="ab-arco-luz ab-arco-luz-int" d="${LOGO.arcoInt}" pathLength="1"/>
          <path class="ab-col ab-col-e" d="${LOGO.colE}"/><path class="ab-col ab-col-d" d="${LOGO.colD}"/><path class="ab-col ab-col-c" d="${LOGO.colC}"/>
        </g>
        <g class="ab-nome">${letras}</g>
        <g class="ab-reg">${LOGO.reg}</g>
        <g class="ab-sub">${sub}</g>
        <g class="ab-luz" fill="url(#ab-brilho)" aria-hidden="true">
          <g transform="translate(${tx.toFixed(2)} ${ty}) scale(${s})"><path d="${LOGO.colE}"/><path d="${LOGO.colD}"/><path d="${LOGO.colC}"/></g>
          ${Object.values(LOGO.letras).join('')}${subLuz}
        </g>
      </svg>
      </div>
      <p class="ab-frase">Credibilidade para construir. Parceria para crescer.</p>
    </div>
    <p class="ab-assina"><strong>${esc(empresa.responsavel.nome)}</strong><span>Fundador · ${esc(empresa.responsavel.creci)}</span></p>
    <button type="button" class="ab-rolar" data-ab-entrar><span>Role para entrar</span><i aria-hidden="true"></i></button>
  </div>
</section>`;
}

function pagina({ raiz, ativo, titulo, descricao, caminho, h1, corpo, jsonld, real = false }) {
  const url = empresa.site + '/' + caminho;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<script>/* modo de gravação (?gravar): permite capturar o canvas do mapa 3D em vídeo */(()=>{if(!/[?&]gravar(&|$)/.test(location.search))return;window.__canvases=[];const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){if(/webgl/.test(t)){o=Object.assign({},o,{preserveDrawingBuffer:true});window.__canvases.push(this)}return g.call(this,t,o)};const a=Element.prototype.attachShadow;Element.prototype.attachShadow=function(o){return a.call(this,Object.assign({},o,{mode:'open'}))}})()</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
${DEMO ? '<meta name="robots" content="noindex, nofollow">\n' : ''}<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(ativo.imagem)}">
<meta name="theme-color" content="#0f1a16">
<link rel="icon" href="${raiz}assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${raiz}assets/fonts/Cardo-Regular.woff" as="font" type="font/woff" crossorigin>
<link rel="preload" href="${raiz}assets/fonts/DMSans.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="${raiz}assets/css/estilo.css?v=${V}">
<link rel="stylesheet" href="${raiz}assets/css/showroom.css?v=${V}">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
</head>
<body class="pg-showroom${real ? ' pg-mapa' : ''}">
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
${caminho === '' || caminho === 'mapa/' ? abertura() : ''}
<header class="topo">
  <div class="topo-in">
    <a class="marca" href="${raiz}" aria-label="Impera Incorporações, página inicial"><span class="marca-nome">IMPERA</span><span class="marca-sub">Incorporações</span></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
    <nav id="menu" class="menu" aria-label="Principal">
      <a href="#palco">Showroom</a>
      <a href="${raiz}#sobre">A Impera</a>
      <a href="#contato">Contato</a>
      <a class="btn btn-contorno btn-p" href="${wa(MSG_GERAL)}" target="_blank" rel="noopener">${I.wa}WhatsApp</a>
    </nav>
  </div>
</header>
${showroom(ativo, raiz, h1, real)}
<main id="conteudo">
${corpo}
</main>
${rodape(raiz)}
<script type="application/json" id="impera-config">${config(ativo, raiz, real)}</script>
<script src="${raiz}assets/js/planta.js?v=${V}" defer></script>
<script src="${raiz}assets/js/cena3d.js?v=${V}" defer></script>
${caminho === '' || caminho === 'mapa/' ? `<script src="${raiz}assets/js/abertura.js?v=${V}" defer></script>
` : ''}<script src="${raiz}assets/js/site.js?v=${V}" defer></script>
<script src="${raiz}assets/js/showroom.js?v=${V}" defer></script>
</body>
</html>
`;
}

// ---------- Página inicial ----------
function home(real = false) {
  const ativo = empreendimentos[0];
  const raiz = real ? '../' : '';
  const corpo = `
<section class="secao manifesto" id="sobre" aria-labelledby="manifesto-tit">
  <div class="manifesto-in">
    <h2 id="manifesto-tit" class="tit-manifesto">Mais do que fazer negócios, conectamos pessoas, projetos e oportunidades.</h2>
    <p class="lead">A Impera une visão de mercado, planejamento e credibilidade para tirar do papel empreendimentos que valorizam Muriaé e a Zona da Mata. Cada projeto é estruturado com cuidado, documentação em dia e atendimento próximo.</p>
    <ul class="pilares">
      <li><h3>Credibilidade</h3><p>para construir.</p></li>
      <li><h3>Parceria</h3><p>para crescer.</p></li>
      <li><h3>Oportunidade</h3><p>para transformar.</p></li>
    </ul>
  </div>
</section>

<section class="secao perfis-secao" aria-labelledby="perfis-tit">
  <div class="secao-cab"><h2 id="perfis-tit" class="tit-2">Como podemos ajudar</h2></div>
  <div class="perfis">
    <a class="perfil" href="${wa('Olá! Quero comprar um lote. Podem me mostrar as opções?')}" target="_blank" rel="noopener">
      <h3 class="perfil-tit">Quero comprar</h3>
      <p>Lotes e imóveis que cabem no seu plano, com planta, documentação e parcelamento direto com a incorporadora.</p>
      <span class="link-ouro">Ver opções ${I.seta}</span>
    </a>
    <a class="perfil" href="${wa('Olá! Tenho uma área e gostaria de avaliar um empreendimento em parceria.')}" target="_blank" rel="noopener">
      <h3 class="perfil-tit">Tenho uma área</h3>
      <p>Avaliamos a terra, estruturamos o projeto e cuidamos da comercialização. Você entra com a área, nós com o negócio.</p>
      <span class="link-ouro">Avaliar minha área ${I.seta}</span>
    </a>
    <a class="perfil" href="${wa('Olá! Tenho interesse em oportunidades de investimento imobiliário.')}" target="_blank" rel="noopener">
      <h3 class="perfil-tit">Quero investir</h3>
      <p>Lançamentos, áreas comerciais e postos de combustível com potencial de valorização na região.</p>
      <span class="link-ouro">Conhecer oportunidades ${I.seta}</span>
    </a>
  </div>
</section>

<section class="secao responsavel" aria-labelledby="resp-tit">
  <div class="resp-in">
    <div class="resp-foto"><img src="${empresa.fotoResponsavel}" alt="${empresa.responsavel.nome}" loading="lazy"></div>
    <div class="resp-txt">
      <h2 id="resp-tit" class="tit-2">Atendimento direto com quem estrutura o negócio.</h2>
      <p class="lead">Na Impera você conversa com quem conhece cada área, cada projeto e cada contrato, com a segurança de uma imobiliária registrada no CRECI.</p>
      <p class="resp-nome">${empresa.responsavel.nome}</p>
      <p class="resp-cargo">Responsável técnico, ${empresa.responsavel.creci}</p>
    </div>
  </div>
</section>

${contato('site')}`;

  return pagina({
    raiz,
    real,
    ativo,
    titulo: real ? 'Impera Incorporações | Empreendimentos no mapa real de Muriaé, MG' : 'Impera Incorporações | Loteamentos e empreendimentos em Muriaé, MG',
    descricao: 'Loteamentos, condomínios e áreas de investimento em Muriaé e região. Sobrevoe os empreendimentos em 3D, escolha o lote na planta e simule a parcela.',
    caminho: real ? 'mapa/' : '',
    h1: 'Impera Incorporações: loteamentos e empreendimentos em Muriaé, MG',
    corpo,
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'RealEstateAgent',
      name: empresa.nome,
      url: empresa.site,
      telephone: '+' + empresa.whatsapp,
      address: { '@type': 'PostalAddress', streetAddress: end.rua, addressLocality: end.cidade, addressRegion: end.uf, postalCode: end.cep, addressCountry: 'BR' },
      sameAs: ['https://www.instagram.com/' + empresa.instagram],
    },
  });
}

// ---------- Página de empreendimento ----------
function emp(p) {
  const raiz = '../../';
  const outros = empreendimentos.filter((o) => o.slug !== p.slug);
  const corpo = `
<section class="secao emp-info" id="sobre-emp" aria-labelledby="emp-tit">
  <div class="secao-cab">
    <p class="projeto-status"${rv(p, 'status')}>${esc(p.status)}</p>
    <h2 id="emp-tit" class="tit-2">${esc(p.nome)}</h2>
  </div>
  <dl class="fatos"${rv(p, 'fatos')}>
    ${p.fatos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n    ')}
  </dl>
  <div class="emp-desc">
    <div${rv(p, 'descricao')}>
      <h3 class="tit-2">${esc(p.resumo)}</h3>
      ${p.descricao.map((d) => `<p>${esc(d)}</p>`).join('\n      ')}
    </div>
    <div>
      <h3 class="tit-3">Diferenciais</h3>
      <ul class="dif"${rv(p, 'diferenciais')}>${p.diferenciais.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
    </div>
  </div>
</section>

<section class="secao outros-secao" aria-labelledby="outros-tit">
  <div class="secao-cab"><h2 id="outros-tit" class="tit-2">Outros empreendimentos</h2></div>
  <div class="outros">
    ${outros.map((o) => `<a class="outro" href="${raiz}empreendimentos/${o.slug}/"><div class="foto" data-nome="${esc(o.curto)}"><img src="${o.imagem}" alt="" loading="lazy"></div><span class="outro-nome">${esc(o.curto)}</span><span class="outro-tipo">${esc(o.tipo)}</span></a>`).join('\n    ')}
  </div>
</section>

${contato(p.nome)}`;

  return pagina({
    raiz,
    ativo: p,
    titulo: `${p.nome} | ${p.tipo} em ${p.local} | Impera Incorporações`,
    descricao: `${p.resumo} Sobrevoe em 3D, veja a planta, simule a parcela e fale com a Impera pelo WhatsApp.`,
    caminho: `empreendimentos/${p.slug}/`,
    h1: `${p.nome}: ${p.tipo.toLowerCase()} em ${p.local}`,
    corpo,
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'Place',
      name: p.nome,
      description: p.resumo,
      image: p.imagem,
      address: { '@type': 'PostalAddress', addressLocality: end.cidade, addressRegion: end.uf, addressCountry: 'BR' },
    },
  });
}

// ---------- Saída ----------
mkdirSync('assets/modelos', { recursive: true });
for (const [nome, buf] of Object.entries(gerarModelosCasa())) writeFileSync(`assets/modelos/${nome}.glb`, buf);
writeFileSync('index.html', home());
mkdirSync('mapa', { recursive: true });
writeFileSync('mapa/index.html', home(true));
for (const p of empreendimentos) {
  mkdirSync(`empreendimentos/${p.slug}`, { recursive: true });
  writeFileSync(`empreendimentos/${p.slug}/index.html`, emp(p));
}
const urls = ['', ...empreendimentos.map((p) => `empreendimentos/${p.slug}/`)];
writeFileSync(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${empresa.site}/${u}</loc></url>`).join('\n')}\n</urlset>\n`
);
writeFileSync('robots.txt', DEMO ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${empresa.site}/sitemap.xml\n`);
console.log(`Gerado: index.html + ${empreendimentos.length} páginas de empreendimento`);
