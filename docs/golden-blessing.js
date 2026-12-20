/* V1.6.5: v3-derived decorative layers pause outside the active visible homepage. */
(() => {
  'use strict';

  function initialiseGoldenBlessing() {
    const hero = document.querySelector('.hero');
    if (!hero || hero.querySelector('.golden-blessing')) return;
    const versionTag = document.querySelector('.tag');
    if (versionTag) versionTag.textContent = 'V1.6.5';
    if (!document.querySelector('link[href="./golden-blessing.css"]')) {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = './golden-blessing.css';
      document.head.append(stylesheet);
    }
    const content = document.createElement('div');
    content.className = 'golden-blessing__content';
    while (hero.firstChild) content.appendChild(hero.firstChild);
    hero.classList.add('has-golden-blessing');
    hero.append(content);
    hero.insertAdjacentHTML('afterbegin', '<div class="golden-blessing__card" aria-hidden="true"></div><div class="golden-blessing__wash" aria-hidden="true"></div><div class="golden-blessing" aria-hidden="true"><span class="golden-blessing__halo"></span><span class="golden-blessing__rays"></span><span class="golden-blessing__wave"></span><span class="golden-blessing__wave golden-blessing__wave--second"></span><img class="golden-blessing__mascot" src="./images/mazu-blessing.webp" alt=""></div>');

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
