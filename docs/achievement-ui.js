(() => {
  'use strict';
  document.querySelector('.tag')?.replaceChildren('手機巡禮版');

  const KEY = 'mazu-achievements-v160-notified';
  let initialized = false;
  let last = null;
  let expanded = false;
  let journey = null;
  const esc = value => String(value).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const saved = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { return new Set(); } };
  const store = set => { try { localStorage.setItem(KEY, JSON.stringify([...set])); } catch {} };
  const shell = () => document.getElementById('achievementCard');

  function detailCards() {
    if (!last) return '';
    const coreDone = new Set(last.coreDone);
    return last.achievements.map(a => {
      const body = a.id === 'classic'
        ? `<ul class="achievement-core-list">${window.mazuAchievements.CORE.map(t => `<li>${coreDone.has(t.id) ? '✓' : '○'} ${esc(t.name)}（${esc(t.city)}${esc(t.district)}）<span>${coreDone.has(t.id) ? '已完成' : '待巡禮'}</span></li>`).join('')}</ul><p>完成指定七間核心宮廟。</p>`
        : a.id === 'free'
          ? `<p>已完成正式宮廟 ${last.formalDone} 間；任選 21 間即可完成，不需先完成經典巡禮。</p>`
          : `<p>已完成正式宮廟 ${last.formalDone} 間；完成全部 35 間即可完成。</p>`;
      const certificate = a.id === 'master' && a.unlocked && journey
        ? '<button type="button" class="secondary-action" data-open-certificate>查看或產生紀念證書</button>'
        : '';
      return `<article class="achievement-detail-card ${a.unlocked ? 'unlocked' : 'locked'}"><img src="${a.asset}" alt="${esc(a.title)}正式成就紀念章"><div><h4>${esc(a.title)}</h4><p class="achievement-state">${a.unlocked ? '已完成成就' : '尚未解鎖'}・${a.current}／${a.target}</p><div class="achievement-progress"><i style="width:${a.current / a.target * 100}%"></i></div>${body}${a.unlocked ? `<button type="button" class="secondary-action" data-achievement-share="${a.id}">分享此成就</button>` : ''}${certificate}</div></article>`;
    }).join('');
  }

  function renderCard() {
    if (!last) return;
    let node = shell();
    if (!node) {
      const anchor = document.getElementById('achievementAnchor');
      if (!anchor) {
        console.error('成就介面缺少 #achievementAnchor，無法安全渲染。');
        return;
      }
      node = document.createElement('section');
      node.id = 'achievementCard';
      node.className = 'achievement-main card';
      document.getElementById('experienceCollection').after(node);
    }
    const rows = last.achievements.map(a => `<article class="achievement-summary ${a.unlocked ? 'unlocked' : 'locked'}"><div class="achievement-badge"><img src="${a.asset}" alt="${esc(a.title)}正式成就紀念章"><b ${a.unlocked ? 'hidden' : ''}>🔒</b></div><div><strong>${esc(a.title)}</strong><small>${a.unlocked ? '已解鎖' : '尚未解鎖'}・${a.current}／${a.target}</small><div class="achievement-progress"><i style="width:${a.current / a.target * 100}%"></i></div></div></article>`).join('');
    const toggleText = expanded ? '⌃ 收合巡禮成就' : '⌄ 展開巡禮成就';
    const details = expanded ? `<div class="achievement-details">${detailCards()}<button type="button" class="achievement-expand achievement-collapse" data-achievement-toggle aria-expanded="true">⌃ 收合巡禮成就</button></div>` : '<div class="achievement-details" hidden></div>';
    node.innerHTML = `<div class="achievement-head"><h3>智慧巡禮成就</h3><button type="button" data-achievement-info>ⓘ 巡禮說明</button></div><div class="achievement-summary-grid">${rows}</div><button type="button" class="achievement-expand" data-achievement-toggle aria-expanded="${expanded}">${toggleText}</button>${details}`;
  }

  function render(detail) {
    if (!window.mazuAchievements || !detail?.temples) return;
    journey = detail.journey;
    last = window.mazuAchievements.calculate(detail.temples, detail.records);
    renderCard();
  }

  function setExpanded(next, restoreFocus) {
    expanded = next;
    renderCard();
    const node = shell();
    if (!expanded && node) {
      node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      if (restoreFocus) node.querySelector('[data-achievement-toggle]')?.focus({ preventScroll: true });
    }
  }

  function info() {
    const d = document.createElement('dialog');
    d.className = 'sheet info-sheet achievement-info';
    d.innerHTML = `<button class="achievement-close" aria-label="關閉">×</button><h2>智慧文化巡禮說明</h2><div class="info-body"><p>智慧文化巡禮提供三種不同的文化探索目標，讓使用者依照自己的時間及體力，自由安排巡禮行程。</p><p><strong>經典巡禮：</strong>完成指定七間核心宮廟。</p><p><strong>自由巡禮：</strong>自由選擇35間正式宮廟中的任意21間。</p><p><strong>巡禮達人：</strong>完成全部35間正式宮廟。</p><p>三項成就獨立解鎖，不限制時間及參拜順序，既有有效打卡紀錄亦可累計。同一間宮廟重複打卡不重複計算。</p><p>核心宮廟係依歷年遶境資料及本專題研究設計選定，不代表每年度實際遶境路線。</p><p>巡禮成就僅為文化探索紀念，並非衡量信仰虔誠程度的標準。</p></div><button type="button" data-ack>我知道了</button>`;
    document.body.append(d);
    d.showModal();
    d.addEventListener('click', e => { if (e.target.matches('[data-ack],.achievement-close')) d.close(); });
    d.addEventListener('close', () => d.remove());
  }

  function celebrate(items, after) {
    const next = items.shift();
    if (!next) return after?.();
    const d = document.createElement('dialog');
    d.className = 'sheet achievement-ceremony';
    d.innerHTML = `<img src="${next.asset}" alt="${esc(next.title)}正式成就紀念章"><h2>恭喜完成成就</h2><h3>${esc(next.title)}</h3><p>${esc(next.greeting)}</p><button type="button">確認</button>`;
    document.body.append(d);
    d.showModal();
    d.querySelector('button').onclick = () => d.close();
    d.addEventListener('close', () => { d.remove(); celebrate(items, after); });
  }

  function afterCheckin(afterStamp) {
    if (!last) return afterStamp?.();
    const known = saved();
    const fresh = last.achievements.filter(a => a.unlocked && !known.has(a.id));
    fresh.forEach(a => known.add(a.id));
    store(known);
    celebrate(fresh, afterStamp);
  }

  document.addEventListener('mazu-render', event => {
    render(event.detail);
    if (!initialized && last) {
      const known = saved();
      last.achievements.filter(a => a.unlocked).forEach(a => known.add(a.id));
      store(known);
      initialized = true;
    }
  });

  document.addEventListener('click', event => {
    const toggle = event.target.closest('[data-achievement-toggle]');
    if (toggle) return setExpanded(!expanded, expanded);
    if (event.target.closest('[data-achievement-info]')) return info();
    const share = event.target.closest('[data-achievement-share]');
    if (share) {
      const achievement = last?.achievements.find(item => item.id === share.dataset.achievementShare);
      if (achievement?.unlocked) window.mazuAchievementShare?.open(achievement);
    }
  });

  window.mazuAchievementUi = { afterCheckin };
})();
