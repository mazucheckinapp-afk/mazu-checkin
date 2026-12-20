/* V1.6.4: pauses a purely decorative animation outside the active visible homepage. */
(() => {
  'use strict';

  function initialiseGoldenBlessing() {
    const hero = document.querySelector('.hero');
    if (!hero || hero.querySelector('.golden-blessing')) return;
    const versionTag = document.querySelector('.tag');
    if (versionTag) versionTag.textContent = 'V1.6.4';
    if (!document.querySelector('link[href="./golden-blessing.css"]')) {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = './golden-blessing.css';
      document.head.append(stylesheet);
    }
    hero.classList.add('has-golden-blessing');
    hero.insertAdjacentHTML('beforeend', '<div class="golden-blessing" aria-hidden="true"><span class="golden-blessing__halo"></span><span class="golden-blessing__rays"></span><span class="golden-blessing__wave"></span><span class="golden-blessing__wave golden-blessing__wave--second"></span><img class="golden-blessing__mascot" src="./images/mazu-blessing.webp" alt=""></div>');

    let heroVisible = false;
    const isExploreActive = () => document.querySelector('.bottom [data-panel="explore"]')?.classList.contains('active') !== false;
    const refresh = () => hero.classList.toggle('golden-blessing-paused', document.hidden || !heroVisible || !isExploreActive());

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        heroVisible = entries.some(entry => entry.target === hero && entry.isIntersecting);
        refresh();
      }, { threshold: 0.01 }).observe(hero);
    } else {
      heroVisible = true;
    }

    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('mazu-panel-change', refresh);
    refresh();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialiseGoldenBlessing, { once: true });
  else initialiseGoldenBlessing();
})();
