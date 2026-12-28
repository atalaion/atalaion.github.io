'use strict';

/* ---- A conversa de configuração, com os mesmos textos e passos do bot. Nada sai desta página. ---- */
{
  const B = T.bot;
  const f = (texto, ...v) => B[texto].replace(/\{(\d)\}/g, (_, n) => v[n]).replace(/\\n/g, '\n');
  const caixa = document.querySelector('#conversa .mensagens');
  const topo = document.querySelector('#conversa .canal b');
  const passos = [...document.querySelectorAll('.passos li')];
  const CANAIS = T.canais.split(',');
  const TAGS = ['LOBOS', 'CORVO', 'FALCÃO', 'MURO', 'FERRO', 'URSO'];
  const TEXTO_TRIBOS = 'Que tribos te interessam? Se escolheres, separo o que ganham do que perdem. Sem nenhuma, aviso de todas as conquistas.';
  const BOAS_VINDAS = Object.keys(B).find((k) => k.startsWith('Já estou no servidor'));
  const CONFIGURAR = B['/configurar'];
  const MARCA = Object.keys(B).find((k) => k.startsWith('Marca o que queres ver'));
  const DIZ = Object.keys(B).find((k) => k.startsWith('Diz-me que tribos'));
  const SEMANA = Object.keys(B).find((k) => k.startsWith('Uma vez por semana escrevo'));
  const DIAS = ['Às segundas', 'Às terças', 'Às quartas', 'Às quintas', 'Às sextas', 'Aos sábados', 'Aos domingos'];
  const PARTES = ['Mapa da zona', 'Pontos da aldeia', 'Pontos de jogadores e tribos', 'Conquistas seguidas em 24 h', 'Cartão grande para uma só conquista', 'Som da notificação'];
  const lingua = document.documentElement.lang.slice(0, 2);
  let s;

  const el = (nome, atributos = {}, ...filhos) => {
    const e = Object.assign(document.createElement(nome), atributos);
    e.append(...filhos.filter((x) => x !== null));
    return e;
  };
  const p = (t) => t.split('\n').filter(Boolean).map((x) => el('p', { textContent: x }));
  const botao = (texto, fazer, classe = '', disabled = false) => el('button', { type: 'button', textContent: texto, className: classe, disabled, onclick: fazer });
  const menu = (rotulo, opcoes, valor, mudar) => {
    const m = el('select', { onchange: () => mudar(m.value) });
    m.setAttribute('aria-label', rotulo);
    if (valor === null) m.append(el('option', { textContent: rotulo, value: '', disabled: true, selected: true }));
    opcoes.forEach(([v, t]) => m.append(el('option', { value: v, textContent: t, selected: v === valor })));
    return m;
  };
  const cartao = (titulo, conteudo, linhas = [], cor) => {
    const e = el('div', { className: 'embed' }, ...cabeca(titulo), ...conteudo);
    if (cor) e.style.setProperty('--c', cor);
    const cara = el('img', { src: `${RAIZ}img/atalaion.png`, width: 40, height: 40, alt: '', className: 'cara' });
    return el('div', { className: 'msg' }, cara, el('div', {},
      el('p', { className: 'quem' }, el('b', { textContent: 'Atalaion' }), ' ', el('span', { className: 'app', textContent: 'APP' })),
      e, ...linhas.map((l) => el('div', { className: 'comandos-msg' }, ...l))));
  };
  const tribos = () => s.tribos.length ? s.tribos.join(', ') : B['todas as tribos'];
  const aliancas = () => s.aliados.length || s.inimigos.length ? ['aliados', 'inimigos'].map((x, n) => `${B[['Aliados', 'Inimigos'][n]]}: ${s[x].join(', ') || '-'}`).join(' · ') : B['por definir'];
  const semanal = () => s.semanal ? `${B[DIAS[s.semanal - 1]]}, ${(s.hora || '8').padStart(2, '0')}:00` : B['desligado'];
  const horas = () => s.hora === '' ? B['desligado'] : f('todos os dias às {0}', `${s.hora.padStart(2, '0')}:00`);

  const ir = (ecra, aviso = '') => { s.ecra = ecra; s.aviso = aviso; mostrar(true); };
  const fim = (texto, valido = true, novo = false) => s.painel
    ? [botao(B['Guardar'], () => { s.gravado = { ...s }; ir('painel', '✅ ' + B['Guardado.']); }, 'bom', !valido), botao(B['Voltar sem guardar'], () => { Object.assign(s, s.gravado); ir('painel'); })]
    : [novo ? null : botao(B['Anterior'], () => ir({ canal: 'mundo', tribos: 'canal' }[s.ecra])), texto];

  const ecras = {
    bemvindo: () => cartao(B['Olá! Eu sou o Atalaion.'], p(f(BOAS_VINDAS, TAGS[0], CONFIGURAR.slice(1))), [[botao(CONFIGURAR, () => ir('mundo'), 'bom')]]),
    mundo: () => {
      const pais = T.mundos.find((m) => m[0] === s.pais);
      return cartao(s.painel ? B['Mundo'] : f('Configuração: passo {0} de {1}', 1, 3),
        p(B[s.painel ? 'Escolhe o país e o mundo. Se mudares de mundo, escolhes outra vez as tribos.' : 'Escolhe a língua, o país e o mundo.']), [
          [menu('tribalwars', T.mundos.map((m) => [m[0], m[0]]), s.pais, (v) => { s.pais = v; s.mundo = null; mostrar(true); })],
          [menu(B['Escolhe o mundo'], [3, 2, 1].map((n) => [pais[1] + n, pais[1] + n]), s.mundo, (v) => { if (v !== s.mundo) s.tribos = s.aliados = s.inimigos = []; s.mundo = v; mostrar(true); })],
          fim(botao(B['Seguinte'], () => ir('canal'), 'azul', !s.mundo), !!s.mundo, true)]);
    },
    canal: () => cartao(s.painel ? B['Canal dos avisos'] : f('Configuração: passo {0} de {1}', 2, 3),
      [...p(B['Em que canal escrevo os alertas e o resumo diário?']),
        ...(s.canal ? ['Ver o canal', 'Enviar mensagens', 'Inserir links', 'Anexar ficheiros'].map((x) => el('div', { textContent: '✅ ' + B[x] })) : [])], [
        [menu(B['Escolhe o canal'], CANAIS.map((c) => [c, '# ' + c]), s.canal, (v) => { s.canal = v; mostrar(true); })],
        fim(botao(B['Seguinte'], () => ir('tribos'), 'azul', !s.canal), !!s.canal)]),
    tribos: () => {
      const g = el('fieldset');
      g.setAttribute('aria-label', B['Tribos']);
      TAGS.forEach((t) => g.append(el('label', {}, el('input', { type: 'checkbox', checked: s.tribos.includes(t),
        onchange: (e) => { s.tribos = TAGS.filter((x) => x === t ? e.target.checked : s.tribos.includes(x)); ['aliados', 'inimigos'].forEach((l) => { s[l] = s[l].filter((x) => !s.tribos.includes(x)); }); } }), t)));
      return cartao(s.painel ? B['Tribos'] : f('Configuração: passo {0} de {1}', 3, 3), p(B[TEXTO_TRIBOS]), [[g],
        fim(botao(B['Concluir'], () => { s.painel = true; s.testes = 1; s.gravado = { ...s }; ir('painel', '✅ ' + B['Está tudo pronto.']); celebrar(); }, 'bom'))]);
    },
    resumo: () => cartao(B['Resumo diário'], p(B['Uma vez por dia escrevo no canal quem mais subiu e o saldo das tribos. A que horas?']), [
      [menu(B['Resumo diário'], [['', B['Não enviar']], ...Array.from({ length: 24 }, (_, h) => [String(h), `${String(h).padStart(2, '0')}:00`])], s.hora, (v) => { s.hora = v; })], fim()]),
    semanal: () => cartao(B['Relatório semanal'], p(f(SEMANA, `${(s.hora || '8').padStart(2, '0')}:00`, B['Alianças']).replaceAll('**', '')), [
      [menu(B['Relatório semanal'], [['', B['Não enviar']], ...DIAS.map((d, n) => [String(n + 1), B[d]])], s.semanal, (v) => { s.semanal = v; mostrar(true, true); })], fim()]),
    aspeto: () => {
      const g = el('fieldset');
      g.setAttribute('aria-label', B['Aspeto dos avisos']);
      PARTES.forEach((t) => g.append(el('label', {}, el('input', { type: 'checkbox', checked: !s.sem.includes(t),
        onchange: (e) => { s.sem = PARTES.filter((x) => x === t ? !e.target.checked : s.sem.includes(x)); mostrar(true, true); } }), B[t])));
      return cartao(B['Aspeto dos avisos'], p(f(MARCA, B['/vigiar'].slice(1))), [[g], fim()]);
    },
    aliancas: () => {
      const outras = TAGS.filter((t) => !s.tribos.includes(t));
      const lado = (nome, meu, outro) => {
        const g = el('fieldset', {}, el('legend', { textContent: B[nome] }));
        outras.forEach((t) => g.append(el('label', {}, el('input', { type: 'checkbox', checked: s[meu].includes(t),
          onchange: (e) => { s[meu] = TAGS.filter((x) => x === t ? e.target.checked : s[meu].includes(x)); s[outro] = s[outro].filter((x) => x !== t); mostrar(true, true); } }), t)));
        return [g];
      };
      return cartao(B['Alianças'], p(B[DIZ]), [lado('Aliados', 'aliados', 'inimigos'), lado('Inimigos', 'inimigos', 'aliados'), fim()]);
    },
    painel: () => {
      const d = el('dl');
      [['Mundo', s.mundo], ['Canal dos avisos', `#${s.canal} ✅`], ['Tribos', tribos()], ['Alianças', aliancas()], ['Resumo diário', horas()], ['Relatório semanal', semanal()],
        ['Que conquistas avisar', [B['entre jogadores'], B['bárbaras'], B['internas']].join(', ')],
        ['Aspeto dos avisos', s.sem.length ? f('tudo menos: {0}', s.sem.map((x) => B[x]).join(', ')) : B['tudo']], ['Quem chamar nas perdas', B['ninguém']]]
        .forEach(([k, v]) => d.append(el('div', {}, el('dt', { textContent: B[k] + ': ' }), el('dd', { textContent: v }))));
      return cartao(B['Configuração deste servidor'], [...(s.aviso ? p(s.aviso) : []), d], [
        [menu(B['O que queres mudar?'], [['mundo', B['Mundo']], ['canal', B['Canal dos avisos']], ['tribos', B['Tribos']], ['aliancas', B['Alianças']], ['resumo', B['Resumo diário']], ['semanal', B['Relatório semanal']], ['aspeto', B['Aspeto dos avisos']]], null, (v) => ir(v))],
        [botao(B['Enviar mensagem de teste'], () => { s.testes = 2; ir('painel', f('Escrevi uma mensagem de teste em {0}.', '#' + s.canal)); })]]);
    },
  };
  /** O relatório de uma semana inventada, com os lados que se escolheram. */
  const semana = () => {
    const nossos = [...s.tribos, ...s.aliados], eles = s.inimigos.length ? s.inimigos.join(', ') : B['outras tribos'];
    const nos = nossos.length ? nossos.join(', ') : 'LOBOS';
    const melhores = (quem, l) => el('p', {}, el('b', { textContent: f('Quem mais conquistou: {0}', quem) }), ...l.flatMap(([n, v]) => [el('br'), `${n} `, el('b', { textContent: v })]));
    return cartao(`${B['A semana']} · ${s.mundo}`, [el('p', { className: 'terra' }, el('strong', { textContent: `${nos} 23 – 14 ${eles}` })),
      ...[f('Pontos das aldeias tomadas: {0} contra {1}', '161 420', '98 310'), f('Na semana anterior: {0}', '17 – 19'), f('Aldeias bárbaras conquistadas: {0}', 41)].flatMap(p),
      el('div', { className: 'colunas' }, melhores(nos, [['Viriato', 6], ['Brites', 5], ['Fuas', 3]]), melhores(eles, [['Soeiro', 4], ['Martim', 3], ['Aldonça', 2]]))], [], '#4fae7b');
  };
  /** Um aviso com as partes marcadas: é o que o botão "Ver exemplo" mostra. */
  const exemplo = () => {
    const com = (n) => !s.sem.includes(PARTES[n]), mil = (n) => n.toLocaleString(document.documentElement.lang), forte = (t) => el('strong', { textContent: t });
    const nome = (quem, pontos) => `${quem}${com(2) ? ` (${mil(pontos)} p.)` : ''}`, serie = com(3) ? B['{0}.ª em 24 h'].replace('{0}', 3) : '';
    const dono = (titulo, quem, pontos, tribo, extra) => el('p', {}, el('b', { textContent: B[titulo] }), el('br'), forte(nome(quem, pontos)), el('br'), tribo, ...(extra ? [el('br'), el('b', { textContent: extra })] : []));
    const corpo = com(4)
      ? [el('p', { className: 'terra' }, forte('Forte'), ' 571|487'), ...(com(1) ? p(B['{0} pontos'].replace('{0}', mil(9512))) : []),
        el('div', { className: 'colunas' }, dono('Novo dono', 'Martim', 214300, 'MURO', serie), dono('Antigo dono', 'Viriato', 412300, 'LOBOS'))]
      : [el('p', {}, forte('Forte'), ` 571|487${com(1) ? ` · ${mil(9512)} p.` : ''}`, el('br'), `${nome('Viriato', 412300)} [LOBOS] → ${nome('Martim', 214300)} [MURO]${serie ? ` · ${serie}` : ''}`)];
    if (com(0)) { const z = el('canvas', { className: 'zona' }); z.dataset.zona = '571,487,6,3'; z.dataset.quem = 'Martim'; desenharZona(z); corpo.push(z); }
    return cartao(`${B['Perdas']} · ${s.mundo}`, corpo, [], '#d4524e');
  };
  /** O que toda a gente vê no canal escolhido. */
  const teste = () => cartao(B['Alertas ligados'], [...p(f('Este canal vai receber as conquistas do {0}: {1}.', s.mundo, tribos())),
    ...p(f('Resumo diário: {0}', horas()))], [], '#4fae7b');

  const ORDEM = { bemvindo: 0, mundo: 1, canal: 2, tribos: 3, painel: 4, resumo: 4, aspeto: 4, aliancas: 4, semanal: 4 };
  function mostrar(focar, quieta = false) {
    caixa.classList.toggle('quieta', quieta); // só mudou um pormenor: as mensagens não voltam a entrar
    const n = s.painel ? 4 : ORDEM[s.ecra];
    passos.forEach((li, i) => {
      li.classList.toggle('feito', i < n);
      if (i === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    const privada = s.ecra === 'bemvindo'; // a primeira mensagem não aparece no servidor
    topo.parentElement.classList.toggle('privada', privada);
    topo.textContent = privada ? 'Atalaion' : s.painel ? s.canal : CANAIS[2];
    // Quem usa o teclado fica no mesmo sítio, mesmo com o ecrã todo novo.
    const lugares = () => [...caixa.querySelectorAll('select, button, input')];
    const antes = lugares().indexOf(document.activeElement), tipo = document.activeElement?.tagName;
    caixa.replaceChildren(...(s.painel && s.ecra === 'painel' ? [teste()] : []), ecras[s.ecra](), ...(s.ecra === 'aspeto' ? [exemplo()] : s.ecra === 'semanal' && s.semanal ? [semana()] : []));
    if (focar) {
      const l = lugares(), mesmo = l[antes];
      (mesmo && mesmo.tagName === tipo && !mesmo.disabled ? mesmo : l.find((x) => !x.disabled))?.focus({ preventScroll: true });
    }
  }
  const comecar = () => {
    const pais = { pt: 'tribalwars.com.pt', en: 'tribalwars.net', es: 'guerrastribales.es', fr: 'guerretribale.fr', de: 'die-staemme.de', it: 'tribals.it', pl: 'plemiona.pl', nl: 'tribalwars.nl' }[lingua];
    s = { ecra: 'bemvindo', pais, mundo: null, canal: null, tribos: [], aliados: [], inimigos: [], semanal: '', sem: [], hora: '8', painel: false, aviso: '' };
  };
  document.querySelector('.recomecar').addEventListener('click', () => { comecar(); mostrar(true); });
  comecar(); mostrar(false);
}

/* ---- Métricas: a mesma gramática do bot, sobre dez jogadores inventados ---- */
{
  const lingua = document.documentElement.lang;
  const campo = document.getElementById('formula'), erro = document.getElementById('erro-formula'), barras = document.getElementById('barras');
  const comando = document.getElementById('comando-metrica'), copiar = document.getElementById('copiar');
  const BASES = ['pontos', 'aldeias', 'oda', 'odd', 'ods', 'ganhas', 'perdidas'];
  // os valores de agora e, a seguir, quanto mudaram em sete dias
  const JOGADORES = [
    ['Viriato', 412300, 46, 1840200, 612400, 98100, 61, 15, 31200, 4, 214300, 41200, 9800, 6, 2],
    ['Dona Urraca', 388100, 41, 905600, 1420800, 310400, 44, 3, 18900, 1, 52100, 288400, 41000, 1, 0],
    ['Conde Negro', 301900, 35, 1512700, 288300, 40200, 52, 17, 40100, 5, 330900, 20100, 3100, 7, 2],
    ['Brites', 264500, 30, 402100, 733900, 505200, 33, 3, 9100, 0, 21300, 96200, 120500, 0, 0],
    ['Geraldo', 221700, 27, 988400, 190700, 22900, 41, 14, 22800, 3, 175200, 8700, 900, 4, 1],
    ['Mécia', 198200, 22, 310900, 264100, 611700, 24, 2, 12400, 1, 40100, 33800, 88900, 1, 0],
    ['Fuas', 143800, 18, 640300, 98200, 12100, 29, 11, 27600, 4, 201800, 5400, 400, 5, 1],
    ['Teresa', 96400, 12, 71200, 402600, 88300, 13, 1, 5200, 0, 3100, 121700, 14200, 0, 0],
    ['Sancho', 61200, 8, 254800, 31900, 5200, 14, 6, 11900, 2, 96400, 2200, 100, 2, 0],
    ['Mafalda', 38700, 5, 18300, 121500, 47800, 5, 0, -2100, -1, 1200, 44600, 6300, 0, 1]];
  const linhasFeitas = new Map();
  const nomes = {};
  for (const [base, lista] of Object.entries(T.valores)) lista.forEach((n) => { nomes[n] = base; });

  function ler(texto) {
    const simples = texto.toLowerCase().replace(/ł/g, 'l').replace(/×/g, '*').replace(/[÷:]/g, '/').normalize('NFD').replace(/\p{M}/gu, '');
    const pecas = [], re = /\s*(?:(\d+(?:[.,]\d+)?)(?![a-z])|([a-z]+)(?:_?(\d{1,3})([hd]))?|([-+*/()]))/y;
    const t = simples.trim();
    while (re.lastIndex < t.length) { const m = re.exec(t); if (!m) throw new Error(); pecas.push(m); }
    let i = 0, usou = false;
    const segue = (c) => pecas[i]?.[5] === c && ++i;
    const soma = () => { let a = produto(); for (;;) { const x = a; if (segue('+')) { const y = produto(); a = (j) => x(j) + y(j); } else if (segue('-')) { const y = produto(); a = (j) => x(j) - y(j); } else return a; } };
    const produto = () => { let a = fator(); for (;;) { const x = a; if (segue('*')) { const y = fator(); a = (j) => x(j) * y(j); } else if (segue('/')) { const y = fator(); a = (j) => x(j) / y(j); } else return a; } };
    const fator = () => {
      if (segue('-')) { const x = fator(); return (j) => -x(j); }
      if (segue('(')) { const x = soma(); if (!segue(')')) throw new Error(); return x; }
      const q = pecas[i++];
      if (q?.[1]) { const n = Number(q[1].replace(',', '.')); return () => n; }
      const base = nomes[q?.[2]];
      if (!base) throw new Error();
      const horas = q[3] ? q[3] * (q[4] === 'h' ? 1 : 24) : 0;
      if (q[3] && (horas < 1 || horas > 720)) throw new Error();
      usou = true;
      const valor = (j, b) => j[1 + BASES.indexOf(b) + (horas ? 7 : 0)] * (horas ? horas / 168 : 1);
      if (base === 'membros') return () => horas ? 0 : 1;
      return base === 'od' ? (j) => valor(j, 'oda') + valor(j, 'odd') + valor(j, 'ods') : (j) => valor(j, base);
    };
    const conta = soma();
    if (i < pecas.length || !usou) throw new Error();
    return conta;
  }

  function mostrar() {
    let conta;
    try { conta = ler(campo.value); } catch { campo.setAttribute('aria-invalid', 'true'); erro.textContent = T.met_erro; return; }
    campo.removeAttribute('aria-invalid'); erro.textContent = '';
    const linhas = JOGADORES.map((j) => [j[0], conta(j)]).filter((l) => Number.isFinite(l[1])).sort((a, b) => b[1] - a[1]);
    const maior = Math.max(...linhas.map((l) => Math.abs(l[1])), 1e-9);
    const numero = new Intl.NumberFormat(lingua, { maximumFractionDigits: maior >= 1000 ? 0 : maior >= 100 ? 1 : 2 });
    const antes = new Map([...linhasFeitas].map(([n, b]) => [n, b.offsetTop]));
    barras.replaceChildren(...linhas.map(([nome, v]) => {
      let b = linhasFeitas.get(nome);
      if (!b) { b = document.createElement('div'); b.className = 'barra'; b.append(document.createElement('span'), document.createElement('span')); b.lastChild.className = 'trilho'; b.firstChild.textContent = nome; linhasFeitas.set(nome, b); }
      b.classList.toggle('menos', v < 0);
      b.lastChild.textContent = numero.format(v);
      b.style.setProperty('--w', Math.abs(v) / maior);
      return b;
    }));
    // Quem sobe ou desce no ranking desliza para o lugar novo.
    if (!semMovimento.matches) for (const b of barras.children) {
      const d = antes.get(b.firstChild.textContent) - b.offsetTop;
      if (d) b.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.2, .9, .25, 1)' });
    }
    barras.setAttribute('aria-label', linhas.map(([n, v]) => `${n}: ${numero.format(v)}`).join('; '));
    comando.textContent = `${comando.dataset.comando} ${campo.value.trim()}`;
  }

  document.querySelector('.oficina').hidden = false;
  campo.addEventListener('input', mostrar);
  document.querySelector('.exemplos').addEventListener('click', (e) => { if (e.target.matches('button')) { campo.value = e.target.textContent; mostrar(); } });
  document.querySelector('.valores').addEventListener('click', (e) => {
    if (!e.target.matches('button')) return;
    campo.setRangeText(e.target.textContent, campo.selectionStart, campo.selectionEnd, 'end');
    campo.focus(); mostrar();
  });
  copiar.addEventListener('click', async () => {
    const antes = copiar.textContent;
    try { await navigator.clipboard.writeText(comando.textContent); } catch { getSelection().selectAllChildren(comando); return; }
    copiar.textContent = T.copiado; copiar.disabled = true;
    setTimeout(() => { copiar.textContent = antes; copiar.disabled = false; }, 1500);
  });
  mostrar();
}

/* ---- Os cartões do bot: a linha do logótipo com o mundo, o título e o mapa da zona dos avisos ---- */
function cabeca(titulo) {
  const [, nome, mundo] = titulo.match(/^(.+) · ([a-z]{2,3}\d+)$/s) || [, titulo];
  const p = document.createElement('p'), h = document.createElement('h4');
  p.className = 'autor'; h.textContent = nome;
  p.append(Object.assign(document.createElement('img'), { src: `${RAIZ}img/atalaion.png`, width: 24, height: 24, alt: '' }), mundo ? `Atalaion · ${mundo}` : 'Atalaion');
  return [p, h];
}

const CORES_ZONA = { jogador: '#e3b341', tribo: '#2f6fd0', aliados: '#8fc4f2', inimigos: '#d1604c', barbaras: '#303038', outros: '#5b5c66' };
/** Neste mundo inventado, manchas de aldeias das tribos sem nome fazem de aliadas de um lado e do outro. */
const mancha = (i, j) => { const n = Math.sin((i >> 3) * 12.9898 + (j >> 3) * 78.233) * 43758.5453; return n - Math.floor(n); };
function desenharZona(tela) {
  const foco = tela.dataset.foco; // uma cor só, com o resto apagado
  if (!casas.length) return;
  const [x, y, nova, antiga] = tela.dataset.zona.split(',').map(Number), L = tela.width = 800, A = tela.height = 380, u = A / 22, c = tela.getContext('2d');
  const px = (v) => L / 2 + (v - x - .5) * u, py = (v) => A / 2 + (v - y - .5) * u;
  c.fillStyle = '#131316'; c.fillRect(0, 0, L, A);
  c.fillStyle = '#1e1e23';
  for (let v = Math.ceil((x - 24) / 5) * 5; v < x + 25; v += 5) c.fillRect(px(v) - .5, 0, 1, A);
  for (let v = Math.ceil((y - 12) / 5) * 5; v < y + 13; v += 5) c.fillRect(0, py(v) - .5, L, 1);
  const vistos = new Set();
  for (let j = y - 12; j < y + 13; j++) for (let i = x - 25; i < x + 26; i++) {
    const a = i - MINIMO, b = j - MINIMO, t = a < 0 || b < 0 || a >= CAMPOS || b >= CAMPOS ? 0 : mapa[b * CAMPOS + a] & 15, eu = i === x && j === y;
    if (!eu && (t < 1 || t > 8)) continue;
    const m = mancha(i, j), dele = Math.hypot(i - x, j - y) < 13 && (i * 7 + j * 13) % 5 < 3;
    const k = eu || t === nova && dele ? 'jogador' : t === nova ? 'tribo' : t === antiga ? 'inimigos' : t === 1 ? 'barbaras' : t === 2 && m < .5 ? 'aliados' : t === 2 && m > .75 ? 'inimigos' : 'outros';
    vistos.add(k);
    c.fillStyle = CORES_ZONA[k]; c.globalAlpha = !foco || foco === k || eu && foco === 'alvo' ? 1 : .13;
    c.beginPath(); c.roundRect(px(i) + u * .11, py(j) + u * .11, u * .78, u * .78, 4); c.fill();
  }
  c.globalAlpha = foco && foco !== 'alvo' ? .2 : 1;
  for (const [cor, grosso] of [['#f3e2bd40', 6], ['#f3e2bd', 2]]) { c.strokeStyle = cor; c.lineWidth = grosso; c.beginPath(); c.arc(px(x + .5), py(y + .5), u * .95, 0, 7); c.stroke(); }
  c.globalAlpha = 1; c.font = '500 17px Archivo, sans-serif'; c.textBaseline = 'middle';
  let q = 14;
  const nomes = { jogador: tela.dataset.quem, tribo: TRIBOS[nova], aliados: 'NORTE', inimigos: [antiga !== nova && TRIBOS[antiga], 'AÇO'].filter(Boolean).join(', '), alvo: T.bot['Aldeia conquistada'] };
  for (const [k, nome] of Object.entries(nomes)) { // só quem se vê, como na imagem do bot
    if (!nome || k !== 'alvo' && !vistos.has(k)) continue;
    const w = c.measureText(nome).width + 42;
    c.fillStyle = '#131316e6'; c.strokeStyle = '#2c2c33'; c.lineWidth = 1; c.beginPath(); c.roundRect(q, A - 46, w, 32, 16); c.fill(); c.stroke();
    c.beginPath();
    if (k === 'alvo') { c.strokeStyle = '#f3e2bd'; c.lineWidth = 2; c.arc(q + 18, A - 30, 6, 0, 7); c.stroke(); } else { c.fillStyle = CORES_ZONA[k]; c.roundRect(q + 13, A - 35, 10, 10, 3); c.fill(); }
    c.fillStyle = '#f5f5f7'; c.fillText(nome, q + 30, A - 29);
    q += w + 8;
  }
}
const desenharZonas = () => document.querySelectorAll('canvas[data-zona]').forEach(desenharZona);
addEventListener('mundo', desenharZonas); desenharZonas();

/* ---- A legenda do mapa: passar por uma cor mostra-a sozinha; tocar deixa-a presa ---- */
{
  const tela = document.querySelector('.leitura .zona'), botoes = [...document.querySelectorAll('.legenda button')];
  let preso = '';
  const ver = (k) => { if ((tela.dataset.foco || '') !== k) { tela.dataset.foco = k; desenharZona(tela); } };
  botoes.forEach((b) => {
    const k = b.dataset.foco;
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') ver(k); });
    b.addEventListener('pointerleave', () => ver(preso));
    b.addEventListener('click', () => { preso = preso === k ? '' : k; botoes.forEach((x) => x.setAttribute('aria-pressed', x.dataset.foco === preso)); ver(preso); });
  });
}

/* ---- Conquistas em direto: as que acontecem no mapa aqui atrás, no formato dos alertas do bot ---- */
{
  const B = T.bot, caixa = document.getElementById('direto'), lingua = document.documentElement.lang;
  const canal = caixa.querySelector('.mensagens'), tribo = caixa.querySelector('select'), regras = caixa.querySelector('fieldset');
  const pausa = caixa.querySelector('.recomecar');
  const GENTE = { 3: ['Viriato', 'Dona Urraca', 'Brites'], 4: ['Conde Negro', 'Fuas', 'Geraldo'], 5: ['Mécia', 'Teresa', 'Gualdim'], 6: ['Sancho', 'Mafalda', 'Egas'], 7: ['Martim', 'Aldonça', 'Soeiro'], 8: ['Ordonho', 'Elvira', 'Lopo'] };
  const TIPOS = { ganhos: ['Ganhos', '#4fae7b'], perdas: ['Perdas', '#d4524e'], bárbaras: ['Bárbaras e internas', '#8a8b94'], internas: ['Bárbaras e internas', '#8a8b94'] };
  const LIMITE = 3, RITMO = 4200;
  const ha = new Intl.RelativeTimeFormat(lingua, { numeric: 'auto' }), numero = new Intl.NumberFormat(lingua, { useGrouping: 'always' });
  const um = (l) => l[Math.floor(Math.random() * l.length)];
  const ligados = new Set(Object.keys(TIPOS)), series = new Map();
  let feitas = [], doMapa = null, parado = semMovimento.matches, aVista = false;

  const forte = (t) => Object.assign(document.createElement('strong'), { textContent: t });

  /** Uma aldeia do mapa onde a conquista faz sentido: na fronteira da tribo, para se verem os dois lados. */
  function fronteira(minha, tipo) {
    let melhor = null;
    for (let n = 0; n < 500 && casas.length && (melhor?.nota ?? 0) < 9; n++) {
      const i = casas[Math.floor(Math.random() * casas.length)], dono = mapa[i] & 15, x = i % CAMPOS, y = Math.floor(i / CAMPOS);
      if (tipo === 'bárbaras' ? dono !== 1 : tipo === 'ganhos' ? dono < 3 || dono === minha : dono !== minha) continue;
      const conta = new Uint16Array(16);
      for (let b = Math.max(0, y - 10); b <= Math.min(CAMPOS - 1, y + 10); b++) for (let a = Math.max(0, x - 22); a <= Math.min(CAMPOS - 1, x + 22); a++) conta[mapa[b * CAMPOS + a] & 15]++;
      const outra = tipo === 'ganhos' ? dono : Object.keys(GENTE).map(Number).filter((k) => k !== minha).sort((a, b) => conta[b] - conta[a])[0];
      const nota = tipo === 'ganhos' || tipo === 'perdas' ? Math.min(conta[minha], conta[outra]) : conta[minha];
      if (!melhor || nota > melhor.nota) melhor = { nota, outra, sitio: [x + MINIMO, y + MINIMO] };
    }
    return melhor;
  }

  /** Uma conquista de um tipo que está ligado; de preferência a última que se viu no mapa. */
  function inventar(em) {
    const minha = Number(tribo.value), outras = Object.keys(GENTE).map(Number).filter((n) => n !== minha);
    let tipo, outra, sitio;
    if (doMapa) { tipo = doMapa.nova === minha ? 'ganhos' : 'perdas'; outra = tipo === 'ganhos' ? doMapa.antiga : doMapa.nova; sitio = [doMapa.i % CAMPOS + MINIMO, Math.floor(doMapa.i / CAMPOS) + MINIMO]; }
    doMapa = null;
    if (!ligados.has(tipo)) {
      tipo = um([...ligados].flatMap((t) => t === 'ganhos' || t === 'perdas' ? [t, t] : [t]));
      ({ outra, sitio } = fronteira(minha, tipo) || { outra: um(outras), sitio: [350 + Math.floor(Math.random() * 300), 350 + Math.floor(Math.random() * 300)] });
    }
    const nome = um(GENTE[minha]), meu = { nome, tribo: minha };
    const novo = tipo === 'perdas' ? { nome: um(GENTE[outra]), tribo: outra } : meu;
    const antigo = { ganhos: { nome: um(GENTE[outra]), tribo: outra }, perdas: meu, bárbaras: null, internas: { nome: um(GENTE[minha].filter((n) => n !== nome)), tribo: minha } }[tipo];
    const serie = (series.get(novo.nome) || 0) % 6 + 1;
    series.set(novo.nome, serie);
    return { em, tipo, novo, antigo, serie, sitio, pontos: tipo === 'bárbaras' ? 400 + Math.floor(Math.random() * 2600) : 3000 + Math.floor(Math.random() * 8500) };
  }

  function cartao(c) {
    const no = (nome, classe, ...dentro) => { const n = document.createElement(nome); n.className = classe; n.append(...dentro); return n; };
    const m = no('div', 'msg'), e = no('div', 'embed'), h = document.createElement('time'), zona = no('canvas', 'zona');
    e.style.setProperty('--c', TIPOS[c.tipo][1]);
    const dono = (titulo, q, extra = []) => no('p', '', no('b', '', B[titulo]), no('br', ''), ...(q ? [forte(q.nome), no('br', ''), TRIBOS[q.tribo]] : [B['bárbaros']]), ...extra);
    const serie = c.serie >= 3 ? [no('br', ''), no('b', '', B['{0}.ª em 24 h'].replace('{0}', c.serie))] : [];
    e.append(...cabeca(`${B[TIPOS[c.tipo][0]]} · ${T.mundo}`), no('p', 'terra', c.tipo === 'internas' ? '[INT] ' : '', forte('Forte'), ` ${c.sitio.join('|')}`),
      no('p', '', `${B['{0} pontos'].replace('{0}', numero.format(c.pontos))} · `, h), no('div', 'colunas', dono('Novo dono', c.novo, serie), dono('Antigo dono', c.antigo)), zona);
    zona.dataset.zona = [...c.sitio, c.novo.tribo, c.antigo?.tribo || 0]; zona.dataset.quem = c.novo.nome;
    desenharZona(zona);
    m.append(e);
    c.hora = h;
    return m;
  }

  const horas = () => feitas.forEach((c) => { const s = Math.round((Date.now() - c.em) / 1000); c.hora.textContent = s < 60 ? ha.format(-s, 'second') : ha.format(-Math.round(s / 60), 'minute'); });
  function juntar(em = Date.now()) {
    const c = inventar(em);
    feitas.push(c); canal.append(cartao(c));
    while (feitas.length > LIMITE) { feitas.shift(); canal.firstElementChild.remove(); }
    horas();
  }
  function recomecar() {
    feitas = []; doMapa = null; series.clear(); canal.replaceChildren();
    if (!ligados.size) { canal.append(Object.assign(document.createElement('p'), { textContent: T.vivo_vazio, className: 'silencio' })); return; }
    for (let n = LIMITE; n > 0; n--) juntar(Date.now() - n * 47_000);
  }
  const rotulo = () => { pausa.textContent = parado ? T.continuar : T.pausar; };

  Object.keys(GENTE).forEach((n) => tribo.append(new Option(TRIBOS[n], n)));
  Object.keys(TIPOS).forEach((t) => {
    const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'checkbox', checked: true });
    i.addEventListener('change', () => { if (i.checked) ligados.add(t); else ligados.delete(t); recomecar(); });
    l.append(i, B[t]); regras.append(l);
  });
  tribo.addEventListener('change', recomecar);
  pausa.addEventListener('click', () => { parado = !parado; rotulo(); });
  addEventListener('conquista', ({ detail: d }) => { const minha = Number(tribo.value); if (d.nova === minha || d.antiga === minha) doMapa = d; });
  new IntersectionObserver(([e]) => { aVista = e.isIntersecting; }).observe(caixa);
  setInterval(() => { if (aVista && !parado && !document.hidden && ligados.size) juntar(); }, RITMO);
  caixa.querySelector('.canal b').textContent = T.canais.split(',')[1];
  caixa.hidden = false;
  addEventListener('mundo', recomecar);
  rotulo(); recomecar();
}

/* ---- O que se copia do jogo e se cola no bot: a mesma leitura do Colado.java, sem sair daqui ---- */
{
  const B = T.bot, lingua = document.documentElement.lang, seccao = document.getElementById('chegadas');
  const pagina = document.getElementById('pagina'), quadro = document.getElementById('quadro'), dito = document.getElementById('colado');
  const escolhas = [...seccao.querySelectorAll('[name=que]')], colar = document.getElementById('colar');
  const numero = new Intl.NumberFormat(lingua, { useGrouping: 'always' });
  const dois = (n) => String(Math.floor(n)).padStart(2, '0');
  const duracao = (s) => `${Math.floor(s / 3600)}:${dois(s / 60 % 60)}:${dois(s % 60)}`;
  const relogio = (d) => `${dois(d.getHours())}:${dois(d.getMinutes())}:${dois(d.getSeconds())}`;
  const hoje = new Intl.RelativeTimeFormat(lingua, { numeric: 'auto' });
  const [ATAQUE, APOIO] = T.ch_ataque.split(',');
  // nome do comando, para onde, de onde, quem, tribo no mapa, daqui a quantos segundos
  const EXEMPLO = [[ATAQUE, 0, [554, 487], 'Martim', 6, 38], [ATAQUE, 0, [565, 470], 'Aldonça', 6, 97], [`${ATAQUE} 2`, 1, [569, 473], 'Aldonça', 6, 98],
    [APOIO, 1, [548, 513], 'Viriato', 3, 1500], [ATAQUE, 1, [507, 549], 'Mécia', 5, 60_300], [B['Nobre'], 0, [554, 460], 'Soeiro', 6, 91_300], [`${B['Nobre']} 2`, 0, [554, 460], 'Soeiro', 6, 91_301]];
  const ALVOS = [[541, 507], [551, 519]];
  const UNIDADES = ['spear', 'sword', 'axe', 'spy', 'light', 'heavy', 'ram', 'catapult', 'knight', 'snob'];
  const COM_ARCOS = ['spear', 'sword', 'axe', 'archer', 'spy', 'light', 'marcher', 'heavy', 'ram', 'catapult', 'knight', 'snob'];
  const NOMES = { spear: 'Lanceiro', sword: 'Espadachim', axe: 'Viking', archer: 'Arqueiro', spy: 'Batedor', light: 'Cavalaria leve', marcher: 'Arqueiro a cavalo', heavy: 'Cavalaria pesada', ram: 'Aríete', catapult: 'Catapulta', knight: 'Paladino', snob: 'Nobre' };
  const POVO = { spear: 1, sword: 1, axe: 1, archer: 1, light: 4, marcher: 5, heavy: 6, ram: 5, catapult: 8 };
  const OFENSIVAS = ['axe', 'light', 'marcher', 'ram', 'catapult'], DEFENSIVAS = ['spear', 'sword', 'archer', 'heavy'];
  const VELOCIDADES = [...document.querySelectorAll('#tempos tbody tr')].map((l) => [Number(l.dataset.minutos), l.cells[0].textContent.replaceAll(', ', '/')]);
  // próprias, fora e em trânsito; as outras duas linhas são contas
  const TROPAS = [[[0, 0, 6120, 180, 0, 0, 240, 0, 1, 2], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 2640, 0, 0, 0, 0, 0]],
    [[5400, 5100, 0, 220, 0, 640, 0, 60, 0, 0], [1200, 900, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    [[400, 0, 2100, 90, 910, 0, 210, 0, 0, 1], [2800, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 3400, 0, 0, 0, 0, 0, 0, 0]]];

  const el = (nome, atributos = {}, ...filhos) => { const e = Object.assign(document.createElement(nome), atributos); e.append(...filhos); return e; };
  const campos = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const sitio = (p) => `${p[0]}|${p[1]}`;
  const inteira = (nome, p) => `${nome} (${sitio(p)}) K${Math.floor(p[1] / 100)}${Math.floor(p[0] / 100)}`;

  function exemplo(tropas = escolhas[1].checked) {
    if (tropas) {
      const nomes = T.ch_linhas.split(',');
      return TROPAS.map(([casa, fora, vai], n) => [casa, casa, fora, vai, casa.map((x, u) => x + fora[u] + vai[u])].map((l, i) =>
        [...(i ? [] : [inteira(`00${n + 1}`, [[541, 507], [551, 519], [548, 513]][n])]), nomes[i], ...l.map((x) => numero.format(x).replace(/\s/g, '.'))].join('\t')).join('\n')).join('\n');
    }
    const agora = Date.now();
    return [T.ch_cab.split(',').join('\t'), ...EXEMPLO.map(([nome, para, de, quem, , falta], n) => {
      const quando = new Date(agora + falta * 1000), dias = Math.round((new Date(quando).setHours(12, 0, 0, 0) - new Date(agora).setHours(12, 0, 0, 0)) / 864e5);
      return [nome, inteira(`00${para + 1}`, ALVOS[para]), inteira(quem, de), quem, numero.format(Math.round(campos(de, ALVOS[para]) * 10) / 10),
        `${hoje.format(dias, 'day')} ${relogio(quando)}:${String((n * 217 + 41) % 1000).padStart(3, '0')}`, duracao(falta)].join('\t');
    })].join('\n');
  }

  function lerAtaques(texto) {
    const aldeias = [...texto.matchAll(/\((\d{1,3})\|(\d{1,3})\)/g)], lista = [], agora = Date.now();
    let apoios = 0;
    for (let n = 1; n < aldeias.length && lista.length < 300; n++) {
      const para = aldeias[n - 1], de = aldeias[n], fim = de.index + de[0].length, HORA = /(?<![\d:.])(\d{1,4}):([0-5]\d):([0-5]\d)(?:[:.](\d{1,3}))?(?![\d:])/g;
      if (texto.slice(para.index, de.index).search(HORA) >= 0) continue;
      const bocado = texto.slice(fim, Math.min(aldeias[n + 1]?.index ?? texto.length, fim + 400));
      const [chega, falta] = [...bocado.matchAll(HORA)];
      if (!falta || chega[1] > 23) continue;
      const segundos = falta[1] * 3600 + falta[2] * 60 + Number(falta[3]);
      const celulas = texto.slice(Math.max(0, para.index - 400), para.index).split('\n').at(-1).split('\t');
      const nome = (celulas.length > 1 ? celulas.at(-2) : '').trim().slice(0, 40);
      if (/^(apoio|apoyo|support|soutien|unterst|supporto|wsparcie|pomoc|ondersteuning)/i.test(nome)) { apoios++; continue; }
      // a hora certa é a que está escrita; o que falta diz só o dia
      const previsto = new Date(agora + segundos * 1000), certa = new Date(previsto);
      certa.setMinutes(Number(chega[2]), Number(chega[3]), 0);
      const desvio = Math.round((previsto - certa) / 36e5) * 36e5;
      lista.push({ para: [Number(para[1]), Number(para[2])], de: [Number(de[1]), Number(de[2])], chegada: certa.getTime() + desvio, visto: agora,
        nome: /^(ata(que|k)|att(aque|ack|acco)|angriff|aanval)$/i.test(nome) ? '' : nome, quem: bocado.split('\t')[1]?.trim().slice(0, 30) || '' });
    }
    return { lista: lista.filter((a) => a.chegada > agora).sort((a, b) => a.chegada - b.chegada), apoios };
  }

  function lerTropas(texto) {
    const aldeias = [];
    let unidades;
    for (const linha of texto.split('\n')) {
      const a = linha.match(/\(\d{1,3}\|\d{1,3}\)/), resto = a ? linha.slice(a.index + a[0].length) : linha;
      let seguidos = [], certos;
      for (const p of `${resto} fim`.trim().split(/\s+/)) {
        if (/^(\d{1,3}([.,]\d{3})+|\d+)$/.test(p)) { seguidos.push(Number(p.replace(/[.,]/g, ''))); continue; }
        if (seguidos.length >= 10 && seguidos.length <= 13) certos = seguidos;
        seguidos = [];
      }
      if (!certos) continue;
      unidades ||= certos.length < 12 ? UNIDADES : COM_ARCOS;
      if (a) aldeias.push([]);
      aldeias.at(-1)?.push(certos.slice(0, unidades.length));
    }
    const n = aldeias[0]?.length;
    if ((n !== 1 && n !== 5) || aldeias.some((a) => a.length !== n || (n === 5 && a[4].some((t, u) => a[0][u] + a[2][u] + a[3][u] !== t)))) return null;
    const soma = (linha) => Object.fromEntries(unidades.map((u, i) => [u, aldeias.reduce((s, a) => s + a[linha][i], 0)]));
    return { aldeias: aldeias.length, total: soma(n - 1), casa: n === 5 ? soma(0) : null };
  }

  const resposta = (titulo, cor, ...conteudo) => {
    const e = el('div', { className: 'embed' }, ...cabeca(titulo), ...conteudo);
    e.style.setProperty('--c', cor);
    return el('div', { className: 'msg' }, el('img', { src: `${RAIZ}img/atalaion.png`, width: 40, height: 40, alt: '', className: 'cara' }),
      el('div', {}, el('p', { className: 'quem' }, el('b', { textContent: 'Atalaion' }), ' ', el('span', { className: 'app', textContent: 'APP' })), e));
  };

  let abertos = [], original = '', relogios = 0, estreou = false; // da primeira vez, o quadro enche-se sozinho
  const vazio = () => { quadro.replaceChildren(el('p', { className: 'silencio', textContent: T.ch_vazio })); };

  /** Os ataques agrupados por aldeia atacada; cada um fica com a sua linha e a sua contagem. */
  function porAldeia(lista, inventados) {
    const grupos = Map.groupBy ? Map.groupBy(lista, (a) => sitio(a.para)) : lista.reduce((m, a) => m.set(sitio(a.para), [...(m.get(sitio(a.para)) || []), a]), new Map());
    let n = 0;
    return [...grupos].map(([para, ataques]) => el('div', { className: 'alvo' }, el('p', { textContent: para }), el('ul', {}, ...ataques.slice(0, 40).map((a) => {
      const segundos = campos(a.de, a.para) * 60, falta = (a.chegada - a.visto) / 1000;
      const unidade = inventados && VELOCIDADES.find(([m]) => segundos * m >= falta - 2);
      a.linha = el('li', {}, a.conta = el('b', { className: 'conta-regressiva' }), el('span', {}, el('strong', { textContent: a.quem || sitio(a.de) }), a.quem ? ` ${sitio(a.de)}` : '',
        ...(unidade ? [el('i', { textContent: unidade === VELOCIDADES.at(-1) ? unidade[1] : B['{0} ou mais lenta'].replace('{0}', unidade[1]) })] : []),
        ...(a.nome ? [el('em', { textContent: a.nome })] : [])));
      a.linha.style.setProperty('--i', n++);
      return a.linha;
    }))));
  }

  function mostrarAtaques({ lista, apoios }, inventados) {
    const caixas = porAldeia(lista, inventados);
    abertos = lista.slice();
    const titulo = resposta('', '#d4524e', ...caixas);
    quadro.replaceChildren(titulo);
    apontados = lista.filter((a) => inventados && campos(a.de, a.para) > 0).map((a) => ({ nome: sitio(a.para), a: a.de.map((v) => v - MINIMO + .5 - MEIO), b: a.para.map((v) => v - MINIMO + .5 - MEIO),
      tribo: EXEMPLO.find((x) => sitio(x[2]) === sitio(a.de))?.[4], chegada: a.chegada, viagem: campos(a.de, a.para) * 35 * 60_000 }));
    dito.textContent = `${B['Ataques lidos: {0}. Novos neste canal: {1}.'].replace(/\{\d\}/g, lista.length)}${apoios ? ` ${B['Deixei de fora {0} apoios.'].replace('{0}', apoios)}` : ''}`;
    contar(); redesenhar();
    clearInterval(relogios); relogios = setInterval(contar, 1000);
  }

  function contar() {
    const agora = Date.now();
    abertos = abertos.filter((a) => {
      const falta = Math.round((a.chegada - agora) / 1000);
      if (falta > 0) { if (a.conta) { a.conta.textContent = duracao(falta); a.linha.classList.toggle('quase', falta < 900); } return true; }
      if (a.linha) { const grupo = a.linha.closest('.alvo'); a.linha.remove(); if (!grupo.querySelector('li')) grupo.remove(); }
      return false;
    });
    apontados = apontados.filter((q) => q.chegada > agora - 1500);
    const h = quadro.querySelector('h4');
    if (h) h.textContent = `${B['Ataques a chegar']} (${abertos.length})`;
    if (!abertos.length) { clearInterval(relogios); quadro.replaceChildren(resposta(B['Ataques a chegar'], '#4fae7b', el('p', { textContent: B['✅ Já não há ataques a chegar.'] }))); }
    if (semMovimento.matches) redesenhar();
  }

  const povo = (x, us) => us.reduce((s, u) => s + (x[u] || 0) * POVO[u], 0);
  const barrasDe = (t) => {
    const of = povo(t.total, OFENSIVAS), def = povo(t.total, DEFENSIVAS);
    return [['Ofensiva', of, of + def], ['Defesa', def, of + def], ...(t.casa ? [['Defesa em casa', povo(t.casa, DEFENSIVAS), def]] : [])].map(([nome, v, de]) => {
      const b = el('div', { className: 'medidor' }, el('span', { textContent: B[nome] }), el('i'), el('b', { textContent: numero.format(v) }));
      b.style.setProperty('--w', de ? v / de : 0);
      return b;
    });
  };

  function mostrarTropas(t) {
    const of = povo(t.total, OFENSIVAS), def = povo(t.total, DEFENSIVAS), barras = barrasDe(t);
    const linhas = Object.keys(t.total).filter((u) => t.total[u]).map((u) => el('tr', {}, el('th', { scope: 'row', textContent: B[NOMES[u]] }), el('td', { textContent: numero.format(t.total[u]) }), ...(t.casa ? [el('td', { textContent: numero.format(t.casa[u]) })] : [])));
    quadro.replaceChildren(resposta(B['As tuas tropas'], '#dcc59c', el('p', { textContent: `${B['Aldeias: {0}'].replace('{0}', t.aldeias)}, ${B['Nobres: {0}'].replace('{0}', t.total.snob)}` }), ...barras,
      el('table', {}, el('thead', {}, el('tr', {}, el('td'), el('th', { scope: 'col', textContent: B['Total'] }), ...(t.casa ? [el('th', { scope: 'col', textContent: B['Em casa'] })] : []))), el('tbody', {}, ...linhas)),
      el('p', { className: 'rodape-embed', textContent: B['Só tu vês isto e nada ficou guardado'] })));
    dito.textContent = `${B['Ofensiva']}: ${numero.format(of)}. ${B['Defesa']}: ${numero.format(def)}.`;
  }

  const ERRO = Object.keys(B).filter((k) => k.startsWith('Não encontrei ataques') || k.startsWith('Não percebi esse texto. Abre'));
  function ler() {
    clearInterval(relogios); abertos = []; apontados = [];
    const tropas = escolhas[1].checked, inventados = pagina.value === original;
    if (inventados) renovar();
    const r = tropas ? lerTropas(pagina.value) : lerAtaques(pagina.value);
    if (tropas ? r : r.lista.length) { (tropas ? mostrarTropas : mostrarAtaques)(r, inventados); return; }
    const texto = B[ERRO.find((k) => k.startsWith(tropas ? 'Não percebi' : 'Não encontrei'))].replace('{0}', T.mundos.find((m) => m[0].endsWith(lingua.startsWith('pt') ? 'com.pt' : ''))[1] + '1').replace('{1}', T.ficheiro);
    quadro.replaceChildren(resposta('Atalaion', '#8a8b94', el('p', { textContent: texto })));
    dito.textContent = texto; redesenhar();
  }
  function renovar() { pagina.classList.toggle('numeros', escolhas[1].checked); pagina.value = exemplo(); original = pagina.value; }

  colar.addEventListener('click', () => {
    if (pagina.value === original) renovar();
    pagina.focus({ preventScroll: true }); pagina.select(); // vê-se tudo escolhido, como no Ctrl+A
    colar.disabled = true;
    // os ataques voam no mapa por cima dos painéis: põe-no à vista
    if (!escolhas[1].checked) seccao.scrollIntoView({ behavior: semMovimento.matches ? 'instant' : 'smooth' });
    setTimeout(() => { colar.disabled = false; ler(); colar.focus({ preventScroll: true }); }, semMovimento.matches ? 0 : 520);
  });
  pagina.addEventListener('paste', () => setTimeout(ler));
  escolhas.forEach((e) => e.addEventListener('change', () => { clearInterval(relogios); abertos = []; apontados = []; dito.textContent = ''; renovar(); vazio(); redesenhar(); }));
  new IntersectionObserver(([e]) => { apontar = e.isIntersecting; if (apontar && !abertos.length && pagina.value === original && document.activeElement !== pagina) { renovar(); if (!estreou) { estreou = true; ler(); } } redesenhar(); }, { rootMargin: '-25% 0px' }).observe(seccao);
  seccao.querySelector('.canal b').textContent = T.canais.split(',')[1];
  renovar(); vazio();
  seccao.querySelector('.demo-colar').hidden = false;

  /* ---- O script a funcionar: as frases são as do próprio script, e o que envia passa pela mesma leitura ---- */
  const prova = document.getElementById('provar'), S = T.script, $ = (q) => prova.querySelector(q);
  const caixa = $('.caixa-script'), estado = caixa.querySelector('p'), botao = caixa.querySelector('button'), pergunta = $('.pergunta');
  const mensagens = $('.mensagens'), escrito = $('.escrito'), enviado = $('.enviado'), tabela = $('.jogo table');
  const CODIGO = 'nT4x-exemplo-7Qk2vR9sLw0aZc3eYb6uHf1jMd8pGi';
  let ligado = false, vistos = false, vez = 0, vivos = [], tique = 0;
  const tropasAgora = () => $('[value=tropas]').checked;
  const esperar = (ms) => new Promise((r) => setTimeout(r, semMovimento.matches ? 0 : ms));

  function mostrar(texto, nome, fazer) { estado.textContent = texto; estado.hidden = !texto; botao.textContent = nome; botao.disabled = !fazer; botao.onclick = fazer; }

  /** O confirm e o prompt do navegador, desenhados dentro da página inventada. */
  function perguntar(texto, valor, seguir) {
    const sair = (sim) => { pergunta.hidden = true; caixa.inert = false; if (sim) seguir(); else botao.focus({ preventScroll: true }); };
    const sim = el('button', { type: 'button', className: 'botao pequeno', textContent: 'OK', onclick: () => sair(true) });
    pergunta.replaceChildren(...texto.split('\n\n').map((x) => el('p', { textContent: x })), ...(valor ? [el('code', { textContent: valor })] : []),
      el('div', {}, el('button', { type: 'button', textContent: B['Cancelar'], onclick: () => sair(false) }), sim));
    pergunta.hidden = false; caixa.inert = true; sim.focus({ preventScroll: true });
  }
  const ligar = (depois) => () => perguntar(S.aviso, '', () => perguntar(S.codigo.replace('{c}', S.comando), CODIGO, () => { ligado = true; depois(); }));

  function desenharJogo() {
    const linhas = exemplo(tropasAgora()).split('\n').map((l) => l.split('\t'));
    $('.jogo h4').textContent = tropasAgora() ? B['As tuas tropas'] : B['Ataques a chegar'];
    $('.endereco span').textContent = `${T.mundo}.${T.dominio}/game.php?screen=overview_villages&mode=${tropasAgora() ? 'units' : 'incomings'}`;
    if (tropasAgora()) {
      const cab = el('tr', {}, el('th'), el('th'), ...UNIDADES.map((x) => el('th', { scope: 'col' }, el('span', { textContent: B[NOMES[x]] }))));
      tabela.className = 'unidades';
      tabela.replaceChildren(el('thead', {}, cab), el('tbody', {}, ...linhas.map((l) => el('tr', { className: l.length > UNIDADES.length + 1 ? 'primeira' : '' },
        ...(l.length > UNIDADES.length + 1 ? l : ['', ...l]).map((c) => el('td', { textContent: c, className: c === '0' ? 'zero' : '' }))))));
    } else {
      tabela.className = '';
      tabela.replaceChildren(el('thead', {}, el('tr', {}, ...linhas[0].map((c) => el('th', { scope: 'col', textContent: c })))),
        el('tbody', {}, ...linhas.slice(1).map((l) => el('tr', {}, ...l.map((c) => el('td', { textContent: c }))))));
    }
    return linhas;
  }

  function parar() { clearInterval(tique); vivos = []; }
  async function entregar() {
    const minha = ++vez, tropas = tropasAgora(), linhas = desenharJogo();
    mostrar(S.enviar, tropas ? S.tropas : S.outra, null);
    // o mesmo formato do script: nos ataques só nome, coordenadas e horas; nas tropas, coordenadas e números
    const so = (c) => `(${c.match(/\d{1,3}\|\d{1,3}/)[0]})`;
    const texto = tropas ? linhas.map((l) => (l.length > UNIDADES.length + 1 ? so(l[0]) : '') + '\t' + l.slice(-UNIDADES.length).join('\t')).join('\n')
      : linhas.slice(1).filter((l) => l[0] !== APOIO).map((l) => [l[0], so(l[1]), so(l[2]), l[5], l[6]].join('\t')).join('\n');
    await esperar(1000);
    if (minha !== vez) return;
    enviado.querySelector('pre').textContent = texto; enviado.hidden = false;
    parar();
    if (tropas) {
      const t = lerTropas(exemplo(true));
      for (const [u, n] of [['spear', 31_200], ['sword', 24_800], ['axe', 48_900], ['light', 19_300], ['heavy', 6400], ['ram', 2700], ['snob', 11]]) { t.total[u] += n; if (u !== 'axe' && u !== 'light') t.casa[u] += Math.round(n * .7); }
      escrito.innerHTML = T.escritos.soma;
      const quem = B['Partilharam {0}, a mais antiga {1}: {2}'].replace('{0}', 4).replace('{1}', hoje.format(-2, 'day')).replace('{2}', `@Soeiro @Mécia @Martim @${T.tr_tu}`);
      mensagens.replaceChildren(resposta(`${B['Tropas da tribo']} · ${T.mundo}`, '#dcc59c', el('p', {}, ...quem.split(/(@[\p{L}]+)/u).map((x) => (x[0] === '@' ? el('span', { className: 'mencao', textContent: x }) : x))),
        el('p', { textContent: `${B['Aldeias: {0}'].replace('{0}', 27 + t.aldeias)} · ${B['Nobres: {0}'].replace('{0}', t.total.snob)}` }), ...barrasDe(t),
        el('p', { className: 'rodape-embed', textContent: B['Cada partilha dura {0} dias'].replace('{0}', 14) })));
      mostrar(B['Somadas às da tribo durante {0} dias'].replace('{0}', 14), S.tropas, entregar);
      return;
    }
    const { lista } = lerAtaques(exemplo(false));
    escrito.replaceChildren(); vivos = lista;
    mensagens.replaceChildren(resposta(`${B['Ataques a chegar']} (${lista.length}) · ${T.mundo}`, '#d4524e', ...porAldeia(lista, true)));
    const contarVivos = () => vivos.forEach((a) => { const falta = Math.round((a.chegada - Date.now()) / 1000); a.conta.textContent = falta > 0 ? duracao(falta) : '✓'; a.linha.classList.toggle('quase', falta > 0 && falta < 900); });
    contarVivos(); tique = setInterval(contarVivos, 1000);
    mostrar(B['Ataques lidos: {0}. Novos neste canal: {1}.'].replace('{0}', lista.length).replace('{1}', vistos ? 0 : lista.length), S.outra, entregar);
    vistos = true;
  }

  function comecar() {
    vez++; parar(); pergunta.hidden = true; caixa.inert = false; enviado.hidden = true;
    desenharJogo();
    escrito.innerHTML = T.escritos.script;
    const aviso = Object.keys(B).find((k) => k.startsWith('Os ataques vão para este canal'));
    mensagens.replaceChildren(resposta(B['O teu código'], '#dcc59c', el('p', {}, el('code', { className: 'codigo', textContent: CODIGO })), el('p', { textContent: B[aviso] })));
    if (ligado) mostrar('', tropasAgora() ? S.tropas : S.outra, entregar);
    else mostrar('', S.ligar, ligar(tropasAgora() ? () => { mostrar('', S.tropas, entregar); botao.focus({ preventScroll: true }); } : entregar));
  }
  prova.querySelectorAll('[name=prova]').forEach((r) => r.addEventListener('change', comecar));
  $('.recomecar').addEventListener('click', () => { ligado = vistos = false; comecar(); });
  $('.canal b').textContent = T.canais.split(',')[1];
  mensagens.tabIndex = 0;
  prova.hidden = false;
  comecar();
}

/* ---- Operações, reservas, apoio e mensagens marcadas: os cartões do bot, com pessoas inventadas ---- */
{
  const B = T.bot, lingua = document.documentElement.lang, moldura = document.getElementById('juntos');
  const caixa = moldura.querySelector('.mensagens'), escrito = moldura.querySelector('.escrito');
  const numero = new Intl.NumberFormat(lingua, { useGrouping: 'always' });
  const quando = new Intl.DateTimeFormat(lingua, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const f = (texto, ...v) => B[texto].replace(/\{(\d)\}/g, (_, n) => v[n]);
  const EU = `@${T.tr_tu}`;
  const el = (nome, atributos = {}, ...filhos) => {
    const e = Object.assign(document.createElement(nome), atributos);
    e.append(...filhos);
    return e;
  };
  /** Texto com as pessoas destacadas, como o Discord faz às menções. */
  const p = (texto) => el('p', {}, ...texto.split(/(@[\p{L}]+)/u).map((x) => (x[0] === '@' ? el('span', { className: 'mencao', textContent: x }) : x)));
  const mensagem = (...conteudo) => el('div', { className: 'msg' }, el('img', { src: `${RAIZ}img/atalaion.png`, width: 40, height: 40, alt: '', className: 'cara' }),
    el('div', {}, el('p', { className: 'quem' }, el('b', { textContent: 'Atalaion' }), ' ', el('span', { className: 'app', textContent: 'APP' })), ...conteudo));
  const cartao = (cor, titulo, ...conteudo) => {
    const e = el('div', { className: 'embed' }, ...cabeca(titulo), ...conteudo);
    e.style.setProperty('--c', cor);
    return e;
  };
  const botao = (texto, classe, id, fazer) => el('button', { type: 'button', textContent: B[texto], className: classe, onclick: () => { fazer(); moldura.querySelector(`[data-id=${id}]`)?.focus({ preventScroll: true }); } });
  const botoes = (...lista) => el('div', { className: 'comandos-msg' }, ...lista.map(([texto, classe, id, fazer]) => {
    const b = botao(texto, classe, id, fazer);
    b.dataset.id = id;
    return b;
  }));
  const as = (hora, dias = 0) => { const d = new Date(); d.setDate(d.getDate() + dias); d.setHours(hora, 0, 0, 0); return d <= new Date() ? new Date(d.setDate(d.getDate() + 1)) : d; };
  const PEDIDAS = 20_000, LARGURA = 12;
  let resposta = '', meu = 0, fechado = false;

  const ecras = {
    operacao() {
      const listas = { vou: ['@Aldonça', '@Soeiro', '@Mécia'], talvez: ['@Viriato'], nao: ['@Martim'] };
      if (resposta) listas[resposta].push(EU);
      const colunas = el('div', { className: 'colunas' }, ...[['✅', 'Vou', 'vou'], ['❔', 'Talvez', 'talvez'], ['❌', 'Não posso', 'nao']].map(([s, t, k]) =>
        el('div', {}, el('b', { textContent: `${s} ${B[t]} (${listas[k].length})` }), p(listas[k].join(' ') || '—'))));
      const responder = (k) => () => { resposta = k; mostrar(); };
      const lista = [mensagem(cartao('#db8f3f', B['Operação'], p(T.tr_op), el('p', {}, el('b', { textContent: quando.format(as(21)) })), colunas,
        el('p', { className: 'rodape', textContent: B['Quem vai é chamado 1 hora antes, 10 minutos antes e à hora'] })),
      botoes(['Vou', 'bom', 'vou', responder('vou')], ['Talvez', '', 'talvez', responder('talvez')], ['Não posso', '', 'nao', responder('nao')]))];
      if (resposta && resposta !== 'nao') {
        const falta = new Intl.RelativeTimeFormat(lingua).format(1, 'hour');
        lista.push(mensagem(p(`⏰ ${falta} · ${T.tr_op}`), p([...listas.vou, ...listas.talvez].join(' '))));
      }
      return lista;
    },
    reserva() {
      const ate = quando.format(as(new Date().getHours(), 3)), onde = '512|467';
      return [mensagem(p(`🏳️ ${f('{0} reservou {1} até {2}', EU, onde, ate)}`)),
        el('p', { className: 'escrito outro', innerHTML: T.escritos.reserva }), mensagem(p(f('{0} já está reservada por {1} até {2}.', onde, EU, ate)))];
    },
    apoio() {
      const enviados = [['@Soeiro', 6000], ['@Mécia', 3500], ...(meu ? [[EU, meu]] : [])].sort((a, b) => b[1] - a[1]);
      const soma = enviados.reduce((s, x) => s + x[1], 0), cheios = Math.min(LARGURA, Math.floor(soma * LARGURA / PEDIDAS)), chega = soma >= PEDIDAS;
      const barra = el('p', {}, el('span', { className: 'barra-texto', textContent: '▰'.repeat(cheios) + '▱'.repeat(LARGURA - cheios) }), ' ', el('b', { textContent: numero.format(soma) }), ` / ${numero.format(PEDIDAS)}${chega ? ' ✅' : ''}`);
      return [mensagem(cartao(chega ? '#4fae7b' : fechado ? '#8a8b94' : '#d4524e', `${f('Apoio para {0}', '498|503')} · ${lingua.slice(0, 2)}1`, p(f('Pedido por {0}', '@Aldonça')), barra,
        el('p', { textContent: fechado ? B['Fechado'] : f('Até {0}', quando.format(as(new Date().getHours(), 3))) }), el('b', { textContent: B['Já enviaram'] }),
        ...enviados.map(([q, n]) => p(`${q} ${numero.format(n)}`)), el('p', { className: 'rodape', textContent: B['Unidades de defesa, ditas por quem as enviou'] })),
      ...(fechado ? [] : [botoes(['Enviei apoio', 'bom', 'enviei', () => { meu += 2500; mostrar(); }], ['Fechar', 'mau', 'fechar', () => { fechado = true; mostrar(); }])]))];
    },
    mensagem() {
      const valores = { lugar: 2, pontos: 48_213_907, conquistas: 14, perdas: 5 };
      return [mensagem(p(T.tr_msg.replace(/\[(\w+)\]/g, (_, k) => numero.format(valores[k]))))];
    },
  };
  let atual = 'operacao';
  function mostrar() {
    escrito.innerHTML = T.escritos[atual];
    caixa.replaceChildren(...ecras[atual]());
  }
  moldura.querySelectorAll('[name=junto]').forEach((r) => r.addEventListener('change', () => { atual = r.value; resposta = ''; meu = 0; fechado = false; mostrar(); }));
  mostrar();
  moldura.hidden = false;
}
