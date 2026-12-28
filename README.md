# Atalaion, o site

Página do bot Atalaion em oito línguas: https://atalaion.github.io/

As páginas são geradas. Para mudar um texto, edita `construir/textos.txt` (uma linha por texto, as línguas
separadas por `¦`) ou `construir/modelo.html` e corre:

    python construir/construir.py

`construir/novidades.txt` tem o que mudou em cada versão, do bot e do site. A cada mudança, acrescenta lá um bloco no
princípio; a página de novidades e a versão mostrada no site saem daí.

`construir/bot.json` traz do bot os nomes e as descrições dos comandos em cada língua.

As fontes Archivo e Marcellus têm licença SIL Open Font License 1.1.
