"""Gera as páginas das oito línguas a partir de modelo.html, textos.txt e bot.json.

    python construir/construir.py
"""
import html, json, pathlib, re, zlib

AQUI = pathlib.Path(__file__).parent
SITE = 'https://atalaion.github.io/'
LINGUAS = {'pt': 'Português', 'en': 'English', 'es': 'Español', 'fr': 'Français',
           'de': 'Deutsch', 'it': 'Italiano', 'pl': 'Polski', 'nl': 'Nederlands'}
MERCADOS = [('tribalwars.com.pt', 9), ('tribalwars.com.br', 11), ('tribalwars.net', 10), ('tribalwars.co.uk', 7),
            ('tribalwars.us', 7), ('die-staemme.de', 13), ('staemme.ch', 4), ('tribalwars.nl', 10),
            ('guerrastribales.es', 10), ('tribals.it', 7), ('guerretribale.fr', 8), ('plemiona.pl', 14),
            ('divokekmeny.cz', 8), ('divoke-kmene.sk', 6), ('triburile.ro', 9), ('klanhaboru.hu', 10),
            ('fyletikesmaxes.gr', 7), ('klanlar.org', 9), ('tribalwars.ae', 8), ('tribalwars.works', 4)]
COMANDOS = [('c_estat', ['tribos', 'tribo', 'jogador', 'comparar', 'top', 'correio']),
            ('c_mundo', ['resumo', 'grafico', 'mapa', 'continentes', 'aldeia']),
            ('c_analise', ['metrica', 'dispersao', 'guerra', 'atividade']),
            ('c_estrategia', ['estrategia']),
            ('c_guerra', ['chegadas', 'tropas', 'script', 'ataques', 'tempos', 'alvos', 'lembrete', 'relatorio']),
            ('c_tribo', ['operacao', 'reserva', 'apoio', 'mensagem']),
            ('c_admin', ['configurar', 'vigiar', 'canal', 'diagnostico', 'versao', 'ajuda'])]
# o que acontece sem comando: nome ('=' é um texto do bot) e explicação
SECCOES = [('dados', 'm_como'), ('aovivo', 'm_vivo'), ('chegadas', 'm_chegadas'), ('tribo', 'm_tribo'), ('configurar', 'm_demo'), ('comandos', 'm_comandos'),
           ('guia', 'm_guia'), ('comparar', 'm_comparar')]
# a noite de guerra: hora, vista do mapa, secção onde se experimenta e cor do clarão no mapa
CENAS = [('20:12', '60,-55,120,.55,-.5,.6', 'aovivo', '#d4524e'), ('20:15', '10,20,105,.6,-.15,.6', 'chegadas', '#d4524e'), ('20:21', '-35,45,125,.5,.25,.6', 'tribo', '#7cc0ff'),
         ('20:40', '-75,-10,150,.55,.6,.6', 'tribo', '#dcc59c'), ('22:45', '10,20,85,.7,.1,.7', 'chegadas', '#d4524e'), ('08:00', '0,0,330,.85,.3,.75', 'comandos', '#dcc59c')]
VIAS = {'da': 'aovivo', 'db': 'chegadas', 'dc': 'script'}
AUTOMATICO = [('a_conquistas', 'a1'), ('=Sob ataque', 'a2'), ('=Resumo diário', 'a3'), ('=Relatório semanal', 'a3s'), ('=Mensagens marcadas', 'a6'), ('=Ver aldeias', 'a4'), ('=Ver relatório', 'a5')]
# Atalaion, TWiz, TW Tools, Twactics, segundo a documentação pública em 2026-12-26: s sim, - não encontrado, w só no site, c com um clique
COMPARACAO = [('cg1', ['1 ssss', '2 ss-w', '3 s-s-', '4 ss-w', '5 sssw', '6 sss-', '7 ss--', '8 818-', '9 sss-', '19 s-ss', '23 s--s']),
              ('cg2', ['21 s---', '22 s---', '10 s---', '11 s---', '12 s---', '13 s---', '14 s-ww', '15 s---']),
              ('cg3', ['16 css-', '17 -s--', '18 --ss', '20 --ss'])]
TRIBOS = ['LOBOS', 'CORVO', 'FALCÃO', 'MURO', 'FERRO', 'URSO']  # as mesmas de mapa.js, com as cores de lá
# minutos por campo num mundo de velocidade 1
UNIDADES = [(9, ['Batedor']), (10, ['Cavalaria leve', 'Arqueiro a cavalo', 'Paladino']), (11, ['Cavalaria pesada']),
            (18, ['Lanceiro', 'Viking', 'Arqueiro']), (22, ['Espadachim']), (30, ['Aríete', 'Catapulta']), (35, ['Nobre'])]
# imagem, altura, comando e opções; "=" marca uma fórmula, que muda com a língua
GRAFICOS = [('rumo', 760, '/estrategia rumo', [('jogador', 'Soeiro')]),
            ('progressao', 840, '/estrategia progressao', [('tribo1', 'LOBOS'), ('tribo2', 'CORVO'), ('tribo3', 'MURO')]),
            ('ataques', 880, '/ataques', [('horas', '24')]),
            ('guerra', 840, '/guerra', [('tribo1', 'LOBOS'), ('tribo2', 'CORVO')]),
            ('metrica', 880, '/metrica ranking', [('formula', '=(oda + odd) / aldeias'), ('minimo', '5')]),
            ('atividade', 712, '/atividade', [('tribo', 'LOBOS')]),
            ('dispersao', 1120, '/dispersao', [('horizontal', '=pontos'), ('vertical', '=oda + odd')]),
            ('mapa', 1780, '/mapa tribos', [('tribo1', 'LOBOS'), ('tribo2', 'CORVO')]),
            ('continentes', 1328, '/continentes', []),
            ('evolucao', 840, '/grafico tribos', [('tribo1', 'LOBOS'), ('tribo2', 'CORVO'), ('tribo3', 'FALCÃO')]),
            ('comparar', 840, '/comparar tribos', [('tribo1', 'LOBOS'), ('tribo2', 'CORVO')]),
            ('saldo', 1016, '/resumo', [])]
# os nomes que o bot aceita nas fórmulas (Metrica.java), pela ordem de LINGUAS
VALORES = {'pontos': 'pontos points puntos points punkte punti punkty punten',
           'aldeias': 'aldeias villages pueblos villages dorfer villaggi wioski dorpen',
           'membros': 'membros members miembros membres mitglieder membri czlonkowie leden',
           'ganhas': 'ganhas won ganadas gagnes erobert vinti zdobyte gewonnen',
           'perdidas': 'perdidas lost perdidas perdus verloren persi stracone verloren',
           'oda': 'oda ' * 8, 'odd': 'odd ' * 8, 'ods': 'ods ' * 8, 'od': 'od ' * 8}
ORDEM = ['pt', 'en', 'es', 'fr', 'de', 'it', 'pl', 'nl']
EXEMPLOS = ['(oda + odd) / aldeias', 'pontos / aldeias', 'oda_7d / aldeias', 'ganhas_7d - perdidas_7d', 'odd_24h', 'od / pontos * 100']

# o prefixo dos mundos de cada país
PREFIXOS = '''"tribalwars.com.pt": "pt" "tribalwars.com.br": "br" "tribalwars.net": "en" "tribalwars.co.uk": "uk" "tribalwars.us": "us"
"die-staemme.de": "de" "staemme.ch": "ch" "tribalwars.nl": "nl" "guerrastribales.es": "es" "tribals.it": "it" "guerretribale.fr": "fr"
"plemiona.pl": "pl" "divokekmeny.cz": "cs" "divoke-kmene.sk": "sk" "triburile.ro": "ro" "klanhaboru.hu": "hu" "fyletikesmaxes.gr": "gr"
"klanlar.org": "tr" "tribalwars.ae": "ae" "tribalwars.works": "master"'''

# Exemplos de cada comando: opções separadas por ';', '=valor' muda o valor de VALOR e '#n' escolhe da lista do Discord
VALOR = {'tribo': 'LOBOS', 'tribo1': 'LOBOS', 'tribo2': 'CORVO', 'tribo3': 'FALCÃO', 'jogador': 'Viriato', 'jogador1': 'Viriato', 'jogador2': 'Aldonça',
         'jogador3': 'Soeiro', 'tribos': 'LOBOS, CORVO', 'horas': '24', 'dias': '30', 'pagina': '2', 'coordenadas': '500|500', 'origem': '500|500',
         'destino': '512|467', 'chegada': '14:05:30', 'quando': '20:00', 'ate': '22:00', 'raio': '30', 'quantidade': '20000', 'minimo': '5', 'nome': 'OD',
         'formula': '(oda + odd) / aldeias', 'horizontal': 'pontos', 'vertical': 'oda + odd', 'alvo': 'LOBOS', 'numero': '1', 'combates': '50000'}
EXEMPLOS_DE = {
    'tribos': ['', 'pagina', 'mundo'], 'tribo': ['tribo', 'tribo;mundo'], 'jogador': ['jogador', 'jogador;mundo'],
    'comparar tribos': ['tribo1;tribo2', 'tribo1;tribo2;tribo3'], 'comparar jogadores': ['jogador1;jogador2', 'jogador1;jogador2;jogador3'],
    'top': ['categoria#0', 'categoria#1;horas', 'categoria#2;horas=168;tribos'],
    'mapa tribos': ['', 'tribo1', 'tribo1;tribo2;tribo3'], 'mapa jogadores': ['', 'jogador1;jogador2'],
    'grafico tribos': ['medida#0;tribo1', 'medida#1;tribo1;tribo2;dias=90'], 'grafico jogadores': ['medida#0;jogador1', 'medida#1;jogador1;jogador2;dias=90'],
    'ataques': ['', 'horas=6', 'horas=48;tribos'], 'tempos': ['origem;destino', 'origem;destino;chegada'],
    'chegadas colar': ['', 'ficheiro'], 'chegadas lista': [''], 'chegadas apagar': ['', 'todos'],
    'tropas colar': ['', 'partilhar', 'ficheiro;partilhar'], 'tropas tribo': [''], 'tropas apagar': [''], 'tropas acesso': ['cargo', ''],
    'script ligar': ['aceito'], 'script desligar': [''], 'alvos': ['coordenadas', 'coordenadas;tipo#1;raio'],
    'lembrete': ['quando=45m;texto', 'quando=24/12 08:00;texto'], 'relatorio': ['link'], 'correio': ['tribos=LOBOS', 'tribos'], 'aldeia': ['coordenadas'],
    'resumo': ['', 'horas=48;tribos'], 'continentes': ['', 'tribo'],
    'metrica ranking': ['formula', 'formula;entre#1', 'formula=oda_7d / aldeias;tribos;minimo'],
    'metrica evolucao': ['formula;tribo1;tribo2', 'formula=pontos / aldeias;jogador1;dias=90'],
    'metrica criar': ['nome;formula', 'nome;formula;entre#1;resumo'], 'metrica apagar': ['nome'], 'metrica lista': [''],
    'dispersao': ['horizontal;vertical', 'horizontal;vertical;tribos'], 'guerra': ['tribo1;tribo2', 'tribo1;tribo2;dias=90'],
    'estrategia rumo': ['jogador', 'jogador;dias=30'], 'estrategia progressao': ['tribo1;tribo2', 'jogador1;jogador2;medida#1'],
    'estrategia frentes': ['', 'tribo'], 'estrategia risco': ['', 'tribo'], 'estrategia ficha': ['jogador'], 'estrategia alertas': [''],
    'atividade': ['tribo', 'jogador', 'tribo;tipo#1;dias=90'], 'operacao': ['quando;texto', 'quando;texto;cargo'],
    'reserva fazer': ['coordenadas', 'coordenadas;dias=5'], 'reserva lista': [''], 'reserva largar': ['coordenadas'],
    'apoio': ['coordenadas;quantidade', 'coordenadas;quantidade;ate'],
    'mensagem criar': ['quando;texto', 'quando=9:00;texto=*;repetir#1', 'quando;texto;antes;cargo;canal'], 'mensagem lista': [''],
    'mensagem pausar': ['numero'], 'mensagem retomar': ['numero'], 'mensagem apagar': ['numero'], 'mensagem dados': [''],
    'vigiar tribo': ['tribo', 'tribo;barbaras=False;internas=False', 'tribo;combates'], 'vigiar jogador': ['jogador', 'jogador;combates'],
    'vigiar zona': ['coordenadas', 'coordenadas;raio=20;barbaras=False'], 'vigiar lista': [''], 'vigiar remover': ['alvo'], 'canal': ['mundo', ''], 'diagnostico': ['', 'canal'], 'versao': [''], 'ajuda': [''], 'configurar': ['']}
DOMINIO = {'pt': 'tribalwars.com.pt', 'en': 'tribalwars.net', 'es': 'guerrastribales.es', 'fr': 'guerretribale.fr', 'de': 'die-staemme.de',
           'it': 'tribals.it', 'pl': 'plemiona.pl', 'nl': 'tribalwars.nl'}

bot = json.loads((AQUI / 'bot.json').read_text('utf8'))
comandos = json.loads((AQUI / 'comandos.json').read_text('utf8'))  # vem do BotTest do bot (target/comandos.json)
NOMES = {x['id']: x['n'] for c in comandos.values() for v in c['v'] for x in (*([v] if v['id'] else []), *v['o'])}
DO_SCRIPT = {l: json.loads(j) for l, j in re.findall(r'^    (\w\w): (\{.*\}),?$', (AQUI.parent / 'atalaion.user.js').read_text('utf8'), re.M)}
modelo = (AQUI / 'modelo.html').read_text('utf8')
# A versão no endereço evita que uma página nova apanhe o estilo ou o código antigos guardados no navegador.
com_versao = lambda s: re.sub(r'(?<=\{\{raiz\}\})(\w+\.(?:js|css))(?=")', lambda m: f'{m[1]}?v={zlib.crc32((AQUI.parent / m[1]).read_bytes().replace(bytes([13]), b"")):08x}', s)
modelo = com_versao(modelo)
modelo_novas = com_versao((AQUI / 'novidades.html').read_text('utf8'))
textos = {}
for linha in (AQUI / 'textos.txt').read_text('utf8').splitlines():
    chave, *resto = linha.split('¦')
    assert len(resto) == len(LINGUAS), chave
    textos[chave] = dict(zip(LINGUAS, resto))

NOVAS = []  # (bot ou site, versão, dia, mudanças)
for linha in (AQUI / 'novidades.txt').read_text('utf8').splitlines():
    if linha.startswith('= '):
        quem, *versao, dia = linha[2:].split()
        NOVAS.append((quem, ''.join(versao), dia, []))
    elif linha and linha[0] != '#':
        assert linha.count('¦') == len(LINGUAS) - 1, linha
        NOVAS[-1][3].append(dict(zip(LINGUAS, linha.split('¦'))))
assert [n[2] for n in NOVAS] == sorted((n[2] for n in NOVAS), reverse=True), 'novidades.txt: as mais recentes vêm primeiro'
MESES = {l: m.split() for l, m in {
    'pt': 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro',
    'en': 'January February March April May June July August September October November December',
    'es': 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre',
    'fr': 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre',
    'de': 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember',
    'it': 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre',
    'pl': 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia',
    'nl': 'januari februari maart april mei juni juli augustus september oktober november december'}.items()}


def data(dia, l):
    a, m, d = map(int, dia.split('-'))
    if l == 'fr' and d == 1:
        d = '1er'
    return {'pt': '{} de {} de {}', 'es': '{} de {} de {}', 'de': '{}. {} {}'}.get(l, '{} {} {}').format(d, MESES[l][m - 1], a)


def comparacao(t):
    # com display: grid nos telemóveis, os papéis têm de estar escritos para continuar a ser uma tabela
    valor = {'s': lambda: f'<span class="sim" role="img" aria-label="{t("cmp_sim")}"></span>',
             '-': lambda: f'<span class="nao" role="img" aria-label="{t("cmp_nao")}"></span>',
             'w': lambda: t('cmp_site'), 'c': lambda: t('cmp_clique')}
    s = (f'<table role="table"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">{t("cmp_func")}</th>'
         + ''.join(f'<th role="columnheader" scope="col">{n}</th>' for n in ('Atalaion', 'TWiz', 'TW Tools', 'Twactics')) + '</tr></thead>')
    for g, linhas in COMPARACAO:
        s += f'<tbody role="rowgroup"><tr class="grupo" role="row"><th role="rowheader" scope="rowgroup" colspan="5">{t(g)}</th></tr>'
        for linha in linhas:
            n, linha = linha.split()
            s += f'<tr role="row"><th role="rowheader" scope="row">{t(f"k{n}")}</th>' + ''.join(
                f'<td role="cell">{valor[v]() if v in valor else v}</td>' for v in linha) + '</tr>'
        s += '</tbody>'
    return s + '</table>'


def pagina(l):
    def do_bot(texto):
        return texto if l == 'pt' else bot['textos'][texto][l]

    def comando(nome):
        if nome in comandos:
            return '/' + comandos[nome]['n'][l]
        return '/' + (nome if l == 'pt' else NOMES[nome][l] if nome in NOMES else bot['textos']['/' + nome][l].lstrip('/'))

    def formula(f):
        return re.sub(r'[a-z]+(?=_|\b)', lambda m: VALORES[m[0]].split()[ORDEM.index(l)] if m[0] in VALORES else m[0], f)

    def opcao(nome):
        return comando(nome.rstrip('0123456789'))[1:] + nome[len(nome.rstrip('0123456789')):]

    def inteiro(c):  # "/metrica criar", com as duas partes traduzidas
        return ' '.join(comando(x.lstrip('/')) if n == 0 else comando(x)[1:] for n, x in enumerate(c.split()))

    def escrito(c, opcoes):
        return f'<b>{inteiro(c)}</b>' + ''.join(
            f' <span><i>{opcao(o)}:</i> {html.escape(formula(v[1:]) if v[0] == "=" else v)}</span>' for o, v in opcoes)

    def t(chave):
        return tratar(textos[chave][l])

    def tratar(s):
        s = s.replace('{n}', str(sum(n for _, n in MERCADOS)))
        s = re.sub(r'\{=([^}]+)\}', lambda m: f'<b>{do_bot(m[1])}</b>', s)
        s = re.sub(r'\{-(\w+)\}', lambda m: f'<b>{opcao(m[1])}</b>', s)
        return re.sub(r'\{/([\w ]+)\}', lambda m: f'<code>{inteiro("/" + m[1])}</code>', s)

    mundo = l + '1'

    def valor(o, dado):
        if o.get('c') and dado[:1] == '#':
            return o['c'][int(dado[1:])][l]
        if o['t'] == 5:
            return dado or 'True'
        if dado == '*':
            return re.sub(r'\[(\w+)\]', lambda m: '{' + opcao(m[1]) + '}', textos['tr_msg'][l])
        base = {'mundo': mundo, 'texto': textos['tr_op'][l], 'ficheiro': 'page.txt', 'link': f'https://{mundo}.{DOMINIO[l]}/public_report/…',
                'cargo': '@' + do_bot('Defesa'), 'canal': '#' + textos['canais'][l].split(',')[1]}
        v = dado or base.get(o['id']) or VALOR[o['id']]
        return formula(v) if o['id'] in ('formula', 'horizontal', 'vertical') else v

    def aceita(o):
        if o.get('c'):
            return ' / '.join(c[l] for c in o['c'])
        if 'min' in o and o['max'] < 2 ** 31 - 1:
            return f"{o['min']}–{o['max']:,}".replace(',', ' ')
        return {5: 'True / False', 11: '.txt'}.get(o['t'], '')

    def variante(c, v):
        nome = '/' + c['n'][l] + (' ' + v['n'][l] if v['id'] else '')
        caminho = next(k for k, x in comandos.items() if x is c) + (' ' + v['id'] if v['id'] else '')
        s = '<div class="variante">' + (f'<h4>{nome}</h4><p>{html.escape(v["d"][l])}</p>' if v['id'] else '')
        # tribo2, tribo3, tribo4… são a mesma coisa: uma linha só
        linhas = []
        for o in v['o']:
            base = o['id'].rstrip('0123456789')
            if linhas and base != o['id'] and linhas[-1][0] == base and linhas[-1][1]['r'] == o['r']:
                linhas[-1][2] = o
            else:
                linhas.append([base, o, None])
        if linhas:
            s += '<ul class="parametros">' + ''.join(
                f'<li{" class=obr" if o["r"] else ""}><code>{o["n"][l]}{" … " + fim["n"][l] if fim else ""}</code><span>{html.escape(o["d"][l])}'
                + (f'<i>{html.escape(aceita(o))}</i>' if aceita(o) else '') + f'</span><small>{t("p_obr" if o["r"] else "p_opc")}</small></li>'
                for _, o, fim in linhas) + '</ul>'
        else:
            s += f'<p class="nota">{t("p_nada")}</p>'
        porid = {o['id']: o for o in v['o']}
        s += (f'<p class="dica">{t("p_ex")}</p>' if v is c['v'][0] else '') + '<div class="exemplos-cmd">'
        for e in EXEMPLOS_DE[caminho]:
            usadas, partes_ = [], ''
            for x in filter(None, e.split(';')):
                k = re.match(r'\w+', x)[0]
                dado = x[len(k):]
                usadas.append(k)
                partes_ += f' <span><i>{porid[k]["n"][l]}:</i> {html.escape(valor(porid[k], dado.removeprefix("=")))}</span>'
            assert all(o['id'] in usadas for o in v['o'] if o['r']), (caminho, e)
            s += f'<button type="button"><b>{nome}</b>{partes_}</button>'
        return s + '</div></div>'

    def ficha(c):
        c = comandos[c]
        return (f'<details class="cmd"><summary><b>/{c["n"][l]}</b><span>{html.escape(c["d"][l])}'
                + (f' <small>{t("p_gere")}</small>' if c['gere'] else '') + '</span></summary><div class="aberto">'
                + ''.join(variante(c, v) for v in c['v']) + '</div></details>')

    raiz = '' if l == 'pt' else '../'

    def mensagem(titulo, cor, corpo, antes='', depois=''):
        titulo, _, lugar = titulo.partition(' · ')
        return (f'<div class="msg"><img class="cara" src="{raiz}img/atalaion.png" width="40" height="40" alt=""><div><p class="quem"><b>Atalaion</b> <span class="app">APP</span></p>'
                + (f'<p>{antes}</p>' if antes else '') + f'<div class="embed" style="--c:{cor}"><p class="autor"><img src="{raiz}img/atalaion.png" width="24" height="24" alt="">Atalaion{" · " + lugar if lugar else ""}</p><h4>{titulo}</h4>{corpo}</div>{depois}</div></div>')

    def cena(n):
        pessoa = lambda x: f'<span class="mencao">@{x}</span>'
        defesa = pessoa(do_bot('Defesa'))
        milhar = lambda x: re.sub(r'(?<=\d)(?=(\d{3})+$)', {'en': ',', 'de': '.', 'it': '.', 'nl': '.'}.get(l, ' '), str(x))
        de = do_bot('de')
        def linha(falta, quem, onde, unidade, perto=False):
            return (f'<li{" class=quase" if perto else ""}><b class="conta-regressiva">{falta}</b><span><strong>{quem}</strong> {onde}<i>{unidade}</i></span></li>')
        lenta = lambda *us: do_bot('{0} ou mais lenta').replace('{0}', '/'.join(do_bot(u) for u in us))
        barra = lambda nome, v, total: f'<div class="medidor" style="--w:{v / total}"><span>{nome}</span><i></i><b>{milhar(v)}</b></div>'
        chegar = do_bot('Ataques a chegar')
        return [
            lambda: mensagem(f"{do_bot('Perdas')} · {mundo}", '#d4524e', f'<p class="terra"><strong>Forte</strong> 571|487</p><p>{do_bot("{0} pontos").replace("{0}", milhar(9512))}</p>'
                             f'<div class="colunas"><p><b>{do_bot("Novo dono")}</b><br><strong>Soeiro</strong><br>MURO</p><p><b>{do_bot("Antigo dono")}</b><br><strong>Viriato</strong><br>LOBOS</p></div>'
                             '<canvas class="zona" data-zona="571,487,6,3" data-quem="Soeiro" width="800" height="380"></canvas>', defesa),
            lambda: mensagem(f'{chegar} (3) · {mundo}', '#d4524e', '<div class="alvo"><p>498|503</p><ul>'
                             + linha('0:41:09', 'Martim', '505|486', lenta('Batedor')) + linha('1:52:30', 'Aldonça', '494|505', lenta('Aríete', 'Catapulta'))
                             + linha('2:45:12', 'Soeiro', '502|506', do_bot('Nobre')) + '</ul></div>'),
            lambda: mensagem(do_bot('Apoio para {0}').replace('{0}', '498|503'), '#dcc59c', f'<p>{do_bot("Pedido por {0}").replace("{0}", pessoa("Viriato"))} · {do_bot("Até {0}").replace("{0}", "22:50")}</p>'
                             + barra(f'{milhar(14500)} / {milhar(20000)}', 14500, 20000).replace(f'<b>{milhar(14500)}</b>', '<b>73%</b>')
                             + f'<p>{do_bot("Já enviaram")}: {pessoa("Brites")} {milhar(8000)}, {pessoa("Fuas")} {milhar(6500)}</p>',
                             depois=f'<div class="comandos-msg"><span class="bom">{do_bot("Enviei apoio")}</span></div>'),
            lambda: mensagem(do_bot('Operação'), '#db8f3f', f'<p>{t("tr_op")}</p><p><b>23:30</b></p><div class="colunas"><p><b>✅ {do_bot("Vou")} (4)</b><br>'
                             + ' '.join(map(pessoa, ('Viriato', 'Brites', 'Fuas', 'Geraldo'))) + f'</p><p><b>❔ {do_bot("Talvez")} (1)</b><br>{pessoa("Mécia")}</p></div>',
                             depois=f'<div class="comandos-msg"><span class="bom">{do_bot("Vou")}</span><span>{do_bot("Talvez")}</span><span>{do_bot("Não posso")}</span></div>'),
            lambda: mensagem(do_bot('Está quase a chegar'), '#d4524e', '<div class="alvo"><p>498|503</p><ul>' + linha('0:15:00', 'Soeiro', '502|506', do_bot('Nobre'), True) + '</ul></div>',
                             f'{pessoa("Viriato")} {defesa}'),
            lambda: mensagem(do_bot('Resumo diário'), '#dcc59c', f'<img class="grafico" src="{raiz}img/{l}/saldo.webp" width="1600" height="1016" loading="lazy" alt="{do_bot("Saldo de aldeias por tribo")}">'),
        ][n]()

    def via(k):
        origem = {'da': '<path d="M4 6c0-2 16-2 16 0v12c0 2-16 2-16 0zM4 6c0 2 16 2 16 0M4 12c0 2 16 2 16 0"/>', 'db': '<path d="M9 4h6v3H9zM9 5H5v16h14V5h-4M8 12h8M8 16h5"/>',
                  'dc': '<path d="M3 5h18v14H3zM3 9h18M9 12l-2 2 2 2M14 12l2 2-2 2"/>'}[k]
        return (f'<article id="{k}"><h3>{t(k)}</h3><div class="percurso" aria-hidden="true"><div><svg viewBox="0 0 24 24">{origem}</svg><b>{t(k + "_o")}</b></div><i></i>'
                f'<div><img src="{raiz}img/atalaion.png" width="84" height="84" alt=""><b>Atalaion</b></div><i></i><div><svg viewBox="0 0 24 24"><path d="M9 4 7 20M17 4l-2 16M4 9h17M3 15h17"/></svg><b>{t("d_canal")}</b></div></div>'
                '<dl>' + ''.join(f'<div><dt>{t(f"d_l{n}")}</dt><dd>{t(f"{k}_{n}")}</dd></div>' for n in range(1, 5)) + f'</dl><p><a href="#{VIAS[k]}">{t("n_ver")}</a></p></article>')

    endereco = lambda x: SITE + ('' if x == 'pt' else x + '/')
    daqui = lambda x: raiz + ('' if x == 'pt' else x + '/') or './'
    partes = {
        'menu_links': ''.join(f'<a href="#{s}">{t(k)}</a>' for s, k in SECCOES),
        'nv_da': t('nv_da').replace('{v}', next(v for q, v, _, _ in NOVAS if q == 'bot')),
        'novidades': ''.join(
            f'<section><h2><time datetime="{dia}">{data(dia, l)}</time></h2><div>' + ''.join(
                f'<article class="{q}"' + (f' id="v{v}"' if v else '') + f'><h3>{"Bot " + v if v else t("nv_site")}</h3><ul>'
                + ''.join(f'<li>{tratar(m[l])}</li>' for m in ms) + '</ul></article>' for q, v, d, ms in NOVAS if d == dia) + '</div></section>'
            for dia in dict.fromkeys(n[2] for n in NOVAS)),
        'lingua_atual': LINGUAS[l], 'codigo': 'pt-PT' if l == 'pt' else l, 'raiz': raiz, 'l': l, 'endereco': endereco(l),
        'alternativas': '\n'.join(f'<link rel="alternate" hreflang="{x}" href="{endereco(x)}">' for x in LINGUAS)
        + f'\n<link rel="alternate" hreflang="x-default" href="{endereco("en")}">',
        'linguas': ''.join(f'<a href="{daqui(x)}" lang="{x}" hreflang="{x}"{" aria-current=page" if x == l else ""}'
                           f' data-esta="{html.escape(textos["esta"][x])}">{n}</a>' for x, n in LINGUAS.items()),
        'mercados': ''.join(f'<li><span>{d}</span> <b>{n}</b></li>' for d, n in MERCADOS),
        'comandos': ''.join(
            f'<div><h3>{t(g)}</h3><div>' + ''.join(ficha(c) for c in cs) + '</div></div>' for g, cs in COMANDOS)
        + f'<div><h3>{t("c_auto")}</h3><dl>' + ''.join(
            f'<div><dt>{do_bot(n[1:]) if n[0] == "=" else t(n)}</dt><dd>{t(x)}</dd></div>' for n, x in AUTOMATICO) + '</dl></div>',
        'comparacao': comparacao(t), 'b_ataques': do_bot('Ataques a chegar'), 'b_tropas': do_bot('As tuas tropas'),
        'b_texto': do_bot('Texto copiado do jogo'),
        'juntos': ''.join(f'<label><input type="radio" name="junto" value="{c}"{" checked" if c == "operacao" else ""}>{comando(c)}</label>'
                          for c in ('operacao', 'reserva', 'apoio', 'mensagem')),
        'separadores': ''.join(
            f'<button role="tab" id="s{i}" aria-controls="g{i}" aria-selected="{str(i == 0).lower()}"'
            f'{"" if i == 0 else " tabindex=-1"}>{inteiro(c)}</button>' for i, (_, _, c, _) in enumerate(GRAFICOS)),
        'figuras': ''.join(
            f'<figure id="g{i}"><figcaption>{t("f_" + g)}</figcaption><div class="discord"><p class="escrito">{escrito(c, o)}</p>'
            f'<div class="msg"><img class="cara" src="{raiz}img/atalaion.png" width="40" height="40" alt="" loading="lazy"><div>'
            f'<p class="quem"><b>Atalaion</b> <span class="app">APP</span></p>'
            f'<a href="{raiz}img/{l}/{g}.webp"><img class="grafico" src="{raiz}img/{l}/{g}.webp" width="1600" height="{a}" loading="lazy" alt="'
            f'{html.escape(re.sub("<[^>]+>", "", t("f_" + g)))}"></a></div></div></div></figure>'
            for i, (g, a, c, o) in enumerate(GRAFICOS)),
        'cenas': ''.join(f'<li class="cena" data-camara="{c}" data-cor="{cor}" data-hora="{h}"><time>{h}</time><h3>{t(f"n{n}_h")}</h3><p>{t(f"n{n}")}</p>'
                         f'<p><a href="#{s}">{t("n_ver")}</a></p><div class="moldura vidro"><div class="discord">{cena(n - 1)}</div></div></li>' for n, (h, c, s, cor) in enumerate(CENAS, 1)),
        'canal_guerra': textos['canais'][l].split(',')[1],
        'vias': ''.join(map(via, VIAS)), 'vias_que': ''.join(f'<label><input type="radio" name="via" value="{k}"{" checked" if k == "da" else ""}>{t(k)}</label>' for k in VIAS),
        'combate': ''.join(f'<div><p>{t(a)}</p><h3>{quem}</h3><b>{s}</b><p>{t("g_" + s.lower())}</p></div>' for a, quem, s in (('g_a', 'Soeiro', 'ODA'), ('g_d', 'Viriato', 'ODD'), ('g_s', 'Brites', 'ODS'))),
        'siglas': ''.join(f'<div><dt>{t(f"gl{n}")}</dt><dd>{t(f"gl{n}t")}</dd></div>' for n in range(1, 7)),
        'faq': ''.join(f'<details name="faq"><summary>{t(f"q{n}")}</summary><p>{t(f"r{n}")}</p></details>' for n in (6, 1, 8, 7, 2, 3, 12, 9, 10, 5, 4, 11)),
        'legenda': ''.join(f'<li><button type="button" data-foco="{k}" aria-pressed="false"><i class="cor-{k}"></i><b>{t("cr_" + k)}</b><span>{t(f"cr_{k}_t")}</span></button></li>'
                           for k in ('alvo', 'jogador', 'tribo', 'aliados', 'inimigos', 'outros', 'barbaras')),
        'barras_cor': ''.join(f'<li style="--c:{c}">{x}</li>' for c, x in zip(('#4fae7b', '#d4524e', '#8a8b94', '#dcc59c'), t('cr_b').split('|'))),
        'cores_mapa': ''.join(f'<li style="--c:{c}">{n}</li>' for c, n in zip(('#ba9445', '#4588d8', '#d1604c', '#2fae90', '#a57be6'), TRIBOS)),
        'cores_site': ''.join(f'<li style="--c:light-dark({d},{c})">{n}</li>' for n, d, c in zip(
            TRIBOS, ('#8a6a2c', '#3f6796', '#a2463f', '#635aa0', '#3b7a70', '#8d5e3a'), ('#ecd3a2', '#a9c2e2', '#dc8f88', '#b7b2d9', '#a3cbc3', '#cba88b'))),
        'passos': ''.join(f'<li><h3>{t(f"e{n}")}</h3><p>{t(f"e{n}t")}</p></li>' for n in range(5)),
        'script_passos': ''.join(f'<li>{x}</li>' for x in t('s_passos').split('|')),
        'tarefas': ''.join(
            f'<details{" open" if n == 1 else ""}><summary>{t(f"t{n}")}</summary><ol>'
            + ''.join(f'<li>{x}</li>' for x in t(f't{n}p').split('|')) + '</ol></details>' for n in (1, 14, 15, 10, 11, 12, 13, 8, 9, 2, 3, 4, 5, 6, 7)),
        'valores': ''.join(f'<button type="button">{formula(v)}</button>' for v in VALORES if v != 'membros'),
        'exemplos': ''.join(f'<button type="button">{formula(v)}</button>' for v in EXEMPLOS),
        'formula_1': formula(EXEMPLOS[0]), 'cmd_ranking': f'{inteiro("/metrica ranking")} {opcao("formula")}:',
        'unidades': ''.join(f'<tr data-minutos="{m}"><th scope="row">{", ".join(do_bot(u) for u in us)}</th><td></td><td></td></tr>'
                            for m, us in UNIDADES),
        'json': json.dumps(
            {k: textos[k][l] for k in ('tomou', 'barbara', 'outra', 'pode', 'nenhuma', 'mal', 'ainda', 'canais', 'met_erro', 'copiado', 'pausar', 'continuar', 'vivo_vazio', 'ch_vazio', 'ch_cab', 'ch_ataque', 'ch_linhas', 'tr_op', 'tr_tu', 'tr_msg', 'pq_sec', 'pq_sigla', 'm_comandos', 'guia_h', 'perguntas')}
            | {'script': DO_SCRIPT[l], 'dominio': DOMINIO[l], 'mundo': mundo}
            | {'valores': {k: v.split() for k, v in VALORES.items()},
               'ficheiro': opcao('ficheiro'),
               'nomes': {k: opcao(k) for k in ('lugar', 'pontos', 'conquistas', 'perdas')},
               'escritos': {k: escrito(c, o) for k, c, o in (
                   ('script', '/script ligar', [('aceito', 'True')]), ('soma', '/tropas tribo', []),
                   ('operacao', '/operacao', [('quando', '21:00'), ('texto', textos['tr_op'][l])]),
                   ('reserva', '/reserva fazer', [('coordenadas', '512|467')]),
                   ('apoio', '/apoio', [('coordenadas', '498|503'), ('quantidade', '20000')]),
                   ('mensagem', '/mensagem criar', [('quando', '9:00'), ('texto', re.sub(r'\[(\w+)\]', lambda m: '{' + opcao(m[1]) + '}', textos['tr_msg'][l])),
                                                   ('repetir', do_bot('Todos os dias'))]))},
               'mundos': [[d, re.search(r'"' + re.escape(d) + r'": "(\w+)"', PREFIXOS)[1], n] for d, n in MERCADOS],
               'bot': {k: do_bot(k) for k in bot['textos'] if k in ('/configurar', '/vigiar') or k[0] != '/' and k not in bot['descricoes'].values()}},
            ensure_ascii=False).replace('<', '\\u003c'),
    }
    # as novidades estão uma pasta abaixo da página principal de cada língua
    partes_novas = partes | {
        'raiz': raiz + '../', 'casa': '../', 'endereco': endereco(l) + 'novidades/',
        'alternativas': '\n'.join(f'<link rel="alternate" hreflang="{x}" href="{endereco(x)}novidades/">' for x in LINGUAS)
        + f'\n<link rel="alternate" hreflang="x-default" href="{endereco("en")}novidades/">',
        'linguas': ''.join(f'<a href="{raiz}../{"" if x == "pt" else x + "/"}novidades/" lang="{x}" hreflang="{x}"{" aria-current=page" if x == l else ""}>{n}</a>'
                           for x, n in LINGUAS.items())}
    pasta = AQUI.parent / ('' if l == 'pt' else l)
    for molde, valores, destino in ((modelo, partes, pasta / 'index.html'), (modelo_novas, partes_novas, pasta / 'novidades' / 'index.html')):
        s = re.sub(r'\{\{(\w+)\}\}', lambda m: valores[m[1]] if m[1] in valores else t(m[1]), molde)
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(s, 'utf8', newline='\n')


for l in LINGUAS:
    pagina(l)
usadas = set(re.findall(r'\{\{(\w+)\}\}', modelo + modelo_novas)) | set(re.findall(r"""['"](\w+)['"]""", pathlib.Path(__file__).read_text('utf8')))
sobram = [k for k in textos if k not in usadas and not re.fullmatch(r'(esta|f_\w+|k\d+|e\d|e\dt|t\d+|t\d+p|n\d|n\d_h|[qr]\d+|gl\dt?|d\w_\w|d_l\d|g_od\w|cr_\w+|m_metricas|m_guerra)', k)]
if sobram:
    print('textos sem uso:', ', '.join(sobram))
print(2 * len(LINGUAS), 'páginas;', sum(n for _, n in MERCADOS), 'mundos')
