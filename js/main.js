// 럭키 위크 — 시작
'use strict';
loadMeta();
addEventListener('resize', fit); fit();
addEventListener('pointerdown', () => { SFX.unlock(); BGM.unlock(); }, { once: true });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const top = $('#overlay').lastElementChild;
  if (top) { if (!top._lock) { SFX.back(); closeModal(top); } return; }
  if (BUSY) return;
  if (['scratch', 'pb', 'race', 'lotto', 'pension', 'shop', 'punch', 'slot', 'bj', 'toto', 'estate', 'bank'].includes(SCREEN)) { SFX.back(); go(lottoOnly() ? (SCREEN === 'scratch' ? 'hub' : 'scratch') : 'street'); }
  else if (['street', 'life', 'market'].includes(SCREEN)) { SFX.back(); go('hub'); }
  else if (SCREEN === 'hub') pauseMenu();
});
document.fonts && document.fonts.ready.then(fit);
go('title');
