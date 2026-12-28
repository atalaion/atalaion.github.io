'use strict';
/* Dia e noite, e o menu das línguas, como na página principal. */
{
  const raiz = document.documentElement, botao = document.querySelector('.tema'), menu = document.querySelector('.escolha-lingua');
  const marcar = () => { botao.dataset.agora = raiz.dataset.tema === 'dia' ? 'dia' : 'noite'; };
  botao.hidden = false;
  marcar();
  botao.addEventListener('click', () => {
    raiz.dataset.tema = raiz.dataset.tema === 'dia' ? 'noite' : 'dia';
    try { localStorage.setItem('tema', raiz.dataset.tema); } catch { /* vale só para esta visita */ }
    marcar();
  });
  addEventListener('click', (e) => {
    const a = e.target.closest?.('.escolha-lingua a');
    if (a) try { localStorage.setItem('lingua', a.lang); } catch { /* sem memória */ }
    if (!menu.contains(e.target)) menu.open = false;
  });
  menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); } });
}
