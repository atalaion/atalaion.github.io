'use strict';

/* ---- Dia e noite: de noite, até alguém escolher ---- */
{
  const botao = document.querySelector('.tema');
  const raiz = document.documentElement;
  const marcar = () => { botao.dataset.agora = noite() ? 'noite' : 'dia'; };
  botao.hidden = false;
  marcar();
  botao.addEventListener('click', () => {
    raiz.dataset.tema = noite() ? 'dia' : 'noite';
    try { localStorage.setItem('tema', raiz.dataset.tema); } catch { /* vale só para esta visita */ }
    marcar(); redesenhar();
  });
}

/* ---- Língua: sugere a do browser, sem nunca mudar de página sozinho ---- */
{
  const menu = document.querySelector('.escolha-lingua'), menus = document.querySelectorAll('.linguas');
  const links = [...menu.querySelectorAll('a')];
  const aqui = document.documentElement.lang.slice(0, 2);
  const melhor = (navigator.languages || [navigator.language]).map((l) => l.slice(0, 2)).find((l) => links.some((a) => a.lang === l));
  let vista;
  try { vista = localStorage.getItem('lingua'); } catch { /* sem memória */ }
  if (!vista && melhor && melhor !== aqui) {
    const de = links.find((a) => a.lang === melhor), p = document.querySelector('.sugestao'), a = document.createElement('a');
    a.href = de.href; a.lang = a.hreflang = melhor; a.textContent = de.dataset.esta;
    p.append(a); p.hidden = false;
  }
  addEventListener('click', (e) => {
    const a = e.target.closest?.('.escolha-lingua a, .sugestao a');
    if (a) {
      try { localStorage.setItem('lingua', a.lang); } catch { /* sem memória */ }
      a.hash = location.hash;
    }
    menus.forEach((m) => { if (!m.contains(e.target) || e.target.closest('.indice a')) m.open = false; });
  });
  menus.forEach((m) => m.addEventListener('keydown', (e) => { if (e.key === 'Escape') { m.open = false; m.querySelector('summary').focus(); } }));
}

/* ---- Que ataque vem aí? As mesmas contas do /tempos ---- */
{
  const form = document.getElementById('calculo'), tabela = document.getElementById('tempos'), fim = document.getElementById('veredicto');
  const lingua = document.documentElement.lang;
  const relogio = new Intl.DateTimeFormat(lingua, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const comDia = new Intl.DateTimeFormat(lingua, { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const lista = new Intl.ListFormat(lingua, { type: 'disjunction' });
  const duracao = (s) => [s / 3600, s / 60 % 60, s % 60].map((n, i) => String(Math.floor(n)).padStart(i ? 2 : 1, '0')).join(':');
  const ponto = (t) => { const m = t.match(/^\D*(\d{1,3})\s*[|/, ]\s*(\d{1,3})\D*$/); return m && [Number(m[1]), Number(m[2])]; };
  const tempo = (t) => { const m = t.trim().match(/^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/); return m && m[1] * 3600 + m[2] * 60 + Number(m[3] || 0); };
  const contar = () => {
    const de = ponto(form.de.value), para = ponto(form.para.value), falta = tempo(form.chega.value), v = Number(form.velocidade.value);
    const certo = de && para && falta && v > 0;
    tabela.hidden = !certo;
    if (!certo) { fim.textContent = T.mal; return; }
    const campos = Math.hypot(de[0] - para[0], de[1] - para[1]), agora = Date.now(), possiveis = [];
    for (const linha of tabela.tBodies[0].rows) {
      const viagem = Math.round(campos * linha.dataset.minutos * 60 / v), saiu = viagem >= falta;
      const hora = new Date(agora + (falta - viagem) * 1000);
      linha.classList.toggle('fora', !saiu);
      linha.cells[1].textContent = duracao(viagem);
      linha.cells[2].textContent = saiu ? (hora.toDateString() === new Date(agora).toDateString() ? relogio : comDia).format(hora) : T.ainda;
      if (saiu) possiveis.push(...linha.cells[0].textContent.split(', '));
    }
    fim.textContent = possiveis.length ? T.pode.replace('{0}', lista.format(possiveis)) : T.nenhuma;
  };
  form.hidden = false;
  form.addEventListener('input', contar);
  form.addEventListener('submit', (e) => e.preventDefault());
  contar();
  setInterval(() => { if (!document.hidden) contar(); }, 60_000);
}

/* ---- Um comando de cada vez. Sem JavaScript, aparecem todos seguidos. ---- */
{
  const grupo = document.querySelector('.escolhas');
  const separadores = [...grupo.children];
  // A gota de vidro atrás do comando escolhido escorre de um para o outro.
  const gota = (s) => { for (const [k, v] of Object.entries({ x: s.offsetLeft, y: s.offsetTop, l: s.offsetWidth, a: s.offsetHeight })) grupo.style.setProperty(`--${k}`, `${v}px`); };
  new ResizeObserver(() => gota(grupo.querySelector('[aria-selected=true]'))).observe(grupo);
  const escolher = (s) => { gota(s); separadores.forEach((o) => {
    o.setAttribute('aria-selected', o === s);
    o.tabIndex = o === s ? 0 : -1;
    document.getElementById(o.getAttribute('aria-controls')).hidden = o !== s;
  }); };
  separadores.forEach((s, i) => {
    const painel = document.getElementById(s.getAttribute('aria-controls'));
    painel.setAttribute('role', 'tabpanel');
    painel.setAttribute('aria-labelledby', s.id);
    s.addEventListener('click', () => escolher(s));
    s.addEventListener('keydown', (e) => {
      const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: separadores.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      const novo = separadores[(n + separadores.length) % separadores.length];
      escolher(novo); novo.focus();
    });
  });
  grupo.hidden = false;
  document.querySelector('.respostas').classList.add('so-uma');
  escolher(separadores[0]);
}

/* ---- Procurar na lista de comandos ---- */
{
  const campo = document.getElementById('procura');
  const simples = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  campo.parentElement.hidden = false;
  campo.addEventListener('input', () => {
    const p = simples(campo.value.trim());
    let algum = false;
    for (const g of document.querySelectorAll('.grupos > div')) {
      let ha = false;
      for (const l of g.querySelectorAll('dl > div, .cmd')) { l.hidden = !simples(l.textContent).includes(p); ha ||= !l.hidden; }
      g.hidden = !ha; algum ||= ha;
    }
    document.querySelector('.nada').hidden = algum;
  });
  document.querySelector('.grupos').addEventListener('click', async (e) => {
    const b = e.target.closest('.exemplos-cmd button');
    if (!b) return;
    try { await navigator.clipboard.writeText(b.textContent.replace(/\s+/g, ' ').trim()); } catch { return; }
    b.dataset.feito = T.copiado; setTimeout(() => { delete b.dataset.feito; }, 1600);
  });
}

/* ---- Refração nas margens do vidro. Só o Chromium aceita filtros SVG em backdrop-filter. ---- */
if (navigator.userAgentData && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('filtros');
  const MARGEM = 30; // largura da zona curva, em px
  const FORCA = 120;

  const desenharMapa = (l, a, raio) => {
    const c = document.createElement('canvas');
    c.width = l; c.height = a;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(l, a);
    const d = img.data;
    for (let y = 0, i = 0; y < a; y++) {
      for (let x = 0; x < l; x++, i += 4) {
        const px = x + 0.5 - l / 2, py = y + 0.5 - a / 2;
        const qx = Math.abs(px) - (l / 2 - raio), qy = Math.abs(py) - (a / 2 - raio);
        let nx = 0, ny = 0, dentro;
        if (qx > 0 && qy > 0) {
          const h = Math.hypot(qx, qy) || 1;
          dentro = raio - h; nx = qx / h; ny = qy / h;
        } else if (qx > qy) { dentro = raio - qx; nx = 1; } else { dentro = raio - qy; ny = 1; }
        const t = Math.min(1, Math.max(0, 1 - dentro / MARGEM));
        const m = t * t * 127;
        d[i] = 128 - Math.sign(px) * nx * m;
        d[i + 1] = 128 - Math.sign(py) * ny * m;
        d[i + 2] = 128; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  };

  const criar = (nome, atributos, pai) => {
    const e = document.createElementNS(NS, nome);
    for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
    pai.append(e);
    return e;
  };

  const atualizar = (el, n) => {
    const l = Math.round(el.offsetWidth), a = Math.round(el.offsetHeight);
    if (!l || !a || el.dataset.medida === `${l}x${a}`) return;
    el.dataset.medida = `${l}x${a}`;
    const raio = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, l / 2, a / 2);
    document.getElementById(`vidro${n}`)?.remove();
    const f = criar('filter', { id: `vidro${n}`, x: 0, y: 0, width: l, height: a, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, svg);
    criar('feImage', { href: desenharMapa(l, a, raio), x: 0, y: 0, width: l, height: a, result: 'mapa' }, f);
    criar('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 2.6, result: 'suave' }, f);
    // Cada cor dobra um pouco mais do que a anterior, como num vidro grosso.
    [['r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 1], ['g', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 1.09], ['b', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 1.18]].forEach(([c, values, k]) => {
      criar('feDisplacementMap', { in: 'suave', in2: 'mapa', scale: FORCA * k, xChannelSelector: 'R', yChannelSelector: 'G', result: `d${c}` }, f);
      criar('feColorMatrix', { in: `d${c}`, type: 'matrix', values, result: c }, f);
    });
    criar('feBlend', { in: 'r', in2: 'g', mode: 'screen', result: 'rg' }, f);
    criar('feBlend', { in: 'rg', in2: 'b', mode: 'screen' }, f);
    el.style.setProperty('--refracao', `url(#vidro${n})`);
  };

  const vidros = [...document.querySelectorAll('.liquido')];
  const medidor = new ResizeObserver((es) => es.forEach((e) => atualizar(e.target, vidros.indexOf(e.target))));
  vidros.forEach((v) => medidor.observe(v));
}

/* ---- A luz do vidro acompanha o rato ---- */
if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => {
  for (let v = e.target.closest?.('.vidro, .botao'); v; v = v.parentElement?.closest('.vidro, .botao')) {
    const r = v.getBoundingClientRect();
    v.style.setProperty('--mx', `${e.clientX - r.left}px`); v.style.setProperty('--my', `${e.clientY - r.top}px`);
  }
}, { passive: true });

/* ---- O título entra palavra a palavra, com a onda de luz no mapa ---- */
{
  const h1 = document.querySelector('h1');
  h1.replaceChildren(...h1.textContent.split(/(\s+)/).map((p, i) => {
    if (!p.trim()) return p;
    const s = document.createElement('span'); s.textContent = p; s.style.setProperty('--i', i / 2); return s;
  }));
}

/* ---- A secção onde se está, no menu ---- */
{
  const links = new Map([...document.querySelectorAll('.topo > nav a')].map((a) => [a.hash.slice(1), a]));
  const o = new IntersectionObserver((es) => es.forEach((e) => {
    const a = links.get(e.target.id);
    if (!a) return;
    if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    const nav = a.parentElement, agora = nav.querySelector('[aria-current]');
    nav.style.setProperty('--ve', agora ? 1 : 0);
    if (agora) { nav.style.setProperty('--x', `${agora.offsetLeft}px`); nav.style.setProperty('--l', `${agora.offsetWidth}px`); }
  }), { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('main > section[id]').forEach((s) => o.observe(s));
}

/* ---- Uma noite de guerra: a cena a meio do ecrã manda na hora, no canal e no mapa ---- */
{
  const historia = document.querySelector('.historia'), cenas = [...historia.querySelectorAll('.cena')];
  const hora = historia.querySelector('.hora'), canal = historia.querySelector('.palco .mensagens'), pontos = historia.querySelector('.pontos');
  const minutos = (h) => { const [a, b] = h.split(':').map(Number); return (a < 12 ? a + 24 : a) * 60 + b; }; // depois da meia-noite é o dia seguinte
  const escrever = (m) => { hora.textContent = `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`; };
  const mensagens = cenas.map((c) => { const m = c.querySelector('.msg').cloneNode(true); m.hidden = true; m.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); return m; });
  let relogio = minutos(cenas[0].dataset.hora), pedido = 0, atual = -1;
  canal.append(...mensagens);
  pontos.append(...cenas.map(() => document.createElement('i')));
  const ir = (n) => {
    if (n === atual) return;
    const avancou = n > atual, de = relogio, ate = minutos(cenas[n].dataset.hora), inicio = performance.now();
    atual = n;
    cenas.forEach((c, i) => { c.classList.toggle('agora', i === n); mensagens[i].hidden = i > n; pontos.children[i].classList.toggle('feito', i <= n); });
    cancelAnimationFrame(pedido);
    const andar = (t) => {
      const p = semMovimento.matches ? 1 : Math.min(1, (t - inicio) / 900);
      relogio = de + (ate - de) * (1 - (1 - p) ** 3); escrever(relogio);
      if (p < 1) pedido = requestAnimationFrame(andar);
    };
    pedido = requestAnimationFrame(andar);
    if (avancou && cena && !semMovimento.matches) clarões.push({ x: camara.x, z: camara.z, c: rgb(cenas[n].dataset.cor), inicio: performance.now(), r: 55 });
  };
  const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) ir(cenas.indexOf(e.target)); }), { rootMargin: '-50% 0px -50% 0px' });
  cenas.forEach((c) => o.observe(c));
  historia.classList.add('com-palco');
  escrever(relogio); ir(0);
}

/* ---- De onde vêm os dados: um caminho de cada vez ---- */
{
  const vias = document.querySelector('.vias'), escolhas = [...vias.querySelectorAll('[name=via]')];
  const mostrar = () => escolhas.forEach((e) => { document.getElementById(e.value).hidden = !e.checked; });
  vias.querySelector('fieldset').hidden = false; vias.classList.add('uma');
  escolhas.forEach((e) => e.addEventListener('change', mostrar));
  mostrar();
}

/* ---- Procurar em tudo: secções, como fazer, siglas, perguntas e comandos ---- */
{
  const janela = document.querySelector('.procurador'), abrir = document.querySelector('.abrir-procura');
  const campo = janela.querySelector('input'), lista = janela.querySelector('ul'), nada = janela.querySelector('.nada');
  const simples = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l');
  const limpo = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  let tudo, achados = [], escolhido = 0;

  const juntar = () => {
    const r = [], por = (tipo, e, nome, texto) => r.push({ tipo, e, nome: limpo(nome), texto: limpo(texto), n: simples(limpo(nome)), t: simples(limpo(texto)) });
    document.querySelectorAll('main > section[id]').forEach((s) => por(T.pq_sec, s, s.querySelector('h2'), s.querySelector('h2 ~ p')));
    document.querySelectorAll('.tarefas details').forEach((d) => por(T.guia_h, d, d.firstElementChild, d.lastElementChild));
    document.querySelectorAll('.combate > div').forEach((d) => por(T.pq_sigla, d, d.querySelector('b'), d.lastElementChild));
    document.querySelectorAll('.siglas > div').forEach((d) => por(T.pq_sigla, d, d.firstElementChild, d.lastElementChild));
    document.querySelectorAll('.perguntas details').forEach((d) => por(T.perguntas, d, d.firstElementChild, d.lastElementChild));
    document.querySelectorAll('.cmd').forEach((d) => por(T.m_comandos, d, d.querySelector('b'), d.querySelector('summary span')));
    return r;
  };
  const marcar = (n) => {
    escolhido = (n + achados.length) % achados.length;
    [...lista.children].forEach((l, i) => l.setAttribute('aria-selected', i === escolhido));
    lista.children[escolhido]?.scrollIntoView({ block: 'nearest' });
    if (achados.length) campo.setAttribute('aria-activedescendant', `achado${escolhido}`); else campo.removeAttribute('aria-activedescendant');
  };
  const procurar = () => {
    tudo ||= juntar();
    const palavras = simples(campo.value).split(/\s+/).filter(Boolean);
    const valor = (x) => palavras.reduce((s, p) => {
      if (!s) return 0;
      const v = x.n.replace('/', '').startsWith(p.replace('/', '')) ? 6 : x.n.includes(p) ? 4 : x.t.includes(p) ? 1 : 0;
      return v && s + v;
    }, 1);
    achados = palavras.length ? tudo.map((x) => [valor(x), x]).filter(([v]) => v).sort((a, b) => b[0] - a[0]).slice(0, 12).map(([, x]) => x) : tudo.filter((x) => x.tipo === T.pq_sec);
    lista.replaceChildren(...achados.map((x, i) => {
      const l = document.createElement('li'), partes = [['b', x.nome], ['small', x.tipo], ['span', x.texto]].map(([n, t]) => Object.assign(document.createElement(n), { textContent: t }));
      l.id = `achado${i}`; l.setAttribute('role', 'option'); l.append(...partes);
      l.addEventListener('click', () => ir(x)); l.addEventListener('pointermove', () => { if (escolhido !== i) marcar(i); });
      return l;
    }));
    lista.scrollTop = 0; lista.hidden = !achados.length; nada.hidden = !!achados.length; marcar(0);
  };
  function ir({ e }) {
    janela.close();
    if (e.matches('.cmd') && document.getElementById('procura').value) { const p = document.getElementById('procura'); p.value = ''; p.dispatchEvent(new Event('input')); }
    if (e.tagName === 'DETAILS') e.open = true;
    const foco = e.tagName === 'DETAILS' ? e.firstElementChild : e.querySelector('h2') || e;
    if (foco.tagName !== 'SUMMARY') foco.tabIndex = -1;
    foco.focus({ preventScroll: true });
    e.scrollIntoView({ block: e.tagName === 'SECTION' ? 'start' : 'center' });
    if (e.tagName !== 'SECTION') { e.classList.remove('achado'); void e.offsetWidth; e.classList.add('achado'); }
  }
  const mostrar = () => { if (janela.open || document.documentElement.classList.contains('a-explorar')) return; campo.value = ''; janela.showModal(); procurar(); campo.focus(); };
  abrir.hidden = false;
  abrir.addEventListener('click', mostrar);
  campo.addEventListener('input', procurar);
  campo.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); janela.close(); } // à primeira, mesmo com texto escrito
    else if (e.key === 'Enter') { e.preventDefault(); if (achados.length) ir(achados[escolhido]); }
    else if (achados.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); marcar(escolhido + (e.key === 'ArrowDown' ? 1 : -1)); }
  });
  janela.addEventListener('click', (e) => { if (e.target === janela) janela.close(); });
  addEventListener('keydown', (e) => {
    if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !e.target.closest('input, textarea, select'))) { e.preventDefault(); mostrar(); }
  });
}
