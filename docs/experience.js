(() => {
  "use strict";
  const KEY = "mazu-experience-stamp-v1";
  const state = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '{"awarded":false}');
    } catch {
      return { awarded: false };
    }
  };
  const save = (next) =>
    localStorage.setItem(
      KEY,
      JSON.stringify({
        awarded: Boolean(next.awarded),
        awardedAt: next.awardedAt || null,
      }),
    );
  const esc = (value) =>
    String(value).replace(
      /[&<>'"]/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          "'": "&#39;",
          '"': "&quot;",
        })[c],
    );
  let step = 1,
    busy = false;
  const host = () => document.getElementById("experience");
  const status = () => state().awarded;
  function renderCollection() {
    const slot = document.getElementById("experienceCollection");
    if (!slot) return;
    const awarded = status();
    slot.innerHTML = `<section class="experience-collection ${awarded ? "earned" : ""}"><img src="./images/experience/experience-stamp-approved.webp" alt="朝聖體驗章・平安啟程" ${awarded ? "" : 'aria-hidden="true"'}><div><h3>啟程紀念</h3><p>${awarded ? "已收藏：朝聖體驗章・平安啟程（不計入正式35枚或成就）" : "完成模擬體驗後，可在此收藏第一枚朝聖體驗章。"}</p></div></section>`;
  }
  function relocateBackup() {
    const card = document.querySelector("#journeyPanel .journey-backup-card");
    const guide = document.getElementById("guideBackupHost");
    if (card && guide && !guide.contains(card)) guide.append(card);
  }
  function render() {
    const panel = host();
    if (!panel) return;
    const copy = [
      ["前往廟口", "女旅人正走向廟口", "繼續前進"],
      ["拍照留念", "拿起相機，留下這一刻", "拍下廟口"],
      ["儲存照片", "到此一遊", "儲存照片"],
      ["完成體驗", "恭喜獲得體驗章", "查看我的紀念章"],
    ][step - 1];
    const artClass = step === 1 ? "walk" : step === 2 ? "photo" : "temple";
    panel.innerHTML = `<div class="experience-head"><span aria-hidden="true">☁</span><h2>${step === 4 ? "體驗完成" : "體驗集章"}</h2><span aria-hidden="true">☁</span></div><div class="experience-tools"><button type="button" data-experience-home>← 返回首頁</button><span>模擬體驗・非實地打卡</span></div><ol class="experience-steps" aria-label="體驗進度">${["前往廟口", "拍照留念", "儲存照片", "完成體驗"].map((label, index) => `<li class="${index < step ? "done" : ""}" ${index + 1 === step ? 'aria-current="step"' : ""}><b>${index + 1}</b><span>${label}</span></li>`).join("")}</ol>${step === 4 ? `<section class="experience-award"><img src="./images/experience/experience-stamp-approved.webp" alt="朝聖體驗章・平安啟程"><h3>恭喜獲得體驗章</h3><p>願您一路平安、順心順利。</p><p class="muted">體驗章獨立收藏，不計入正式35枚或 7・21・35 成就。</p><button type="button" class="experience-primary" data-experience-stamps>查看我的紀念章</button><button type="button" class="experience-secondary" data-experience-home>返回首頁</button></section>` : `<section class="experience-story"><div class="experience-art ${artClass}" role="img" aria-label="${esc(copy[1])}"></div>${step === 3 ? '<p class="experience-prompt">儲存照片，即可獲得朝聖體驗章！</p><p class="muted">本次為示範儲存，不會寫入手機相簿、GPS、正式打卡或巡禮紀錄。</p>' : '<p class="muted">模擬體驗，不需定位、相機或網路權限。</p>'}<button type="button" class="experience-primary" data-experience-next>${copy[2]}</button></section>`}`;
  }
  function open() {
    step = 1;
    document
      .querySelectorAll(".panel")
      .forEach((panel) =>
        panel.classList.toggle("active", panel.id === "experience"),
      );
    document
      .querySelectorAll("[data-panel]")
      .forEach((button) =>
        button.classList.toggle("active", button.dataset.panel === "home"),
      );
    window.scrollTo(0, 0);
    render();
  }
  function award() {
    if (busy || step !== 3) return;
    busy = true;
    const current = state();
    if (!current.awarded) {
      save({ awarded: true, awardedAt: new Date().toISOString() });
    }
    window.mazuResearchSurvey?.markFirstExperience();
    step = 4;
    render();
    renderCollection();
    busy = false;
  }
  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-open-experience]")) return open();
    if (event.target.closest("[data-experience-next]"))
      return step === 3 ? award() : ((step += 1), render());
    if (event.target.closest("[data-experience-home]"))
      return document.querySelector('[data-panel="home"]')?.click();
    if (event.target.closest("[data-experience-stamps]"))
      return document.querySelector('[data-panel="stamps"]')?.click();
  });
  window.addEventListener("mazu-panel-change", () => {
    if (step === 4 && !host()?.classList.contains("active")) { step = 1; window.mazuResearchSurvey?.offerAfterExperience(); }
  });
  document.addEventListener("mazu-render", () => {
    renderCollection();
    queueMicrotask(relocateBackup);
  });
  document.addEventListener("DOMContentLoaded", () => {
    const assistant = document.getElementById("assistant");
    [
      "locationStatus",
      "arrival",
      "debugPanel",
      "appStatus",
      "totalCount",
      "doneCount",
      "percent",
    ].forEach((id) => {
      const node = document.getElementById(id);
      const block =
        node?.closest(".location, .arrival, .debug-panel, .stats") || node;
      if (block && assistant && !assistant.contains(block))
        assistant.append(block);
    });
    const api = window.mazuJourneys;
    if (api && !api.experienceBackupWrapped) {
      const backup = api.backup,
        inspect = api.inspectBackup,
        importBackup = api.importBackup;
      api.backup = async (id, options) => ({
        ...(await backup(id, options)),
        experienceStamp: state(),
      });
      api.inspectBackup = async (raw) => {
        const preview = await inspect(raw);
        const extra = raw?.experienceStamp;
        preview.experienceStamp =
          extra &&
          typeof extra === "object" &&
          typeof extra.awarded === "boolean"
            ? {
                awarded: extra.awarded,
                awardedAt:
                  typeof extra.awardedAt === "string" ? extra.awardedAt : null,
              }
            : null;
        return preview;
      };
      api.importBackup = async (preview, options) => {
        const result = await importBackup(preview, options);
        if (preview?.experienceStamp?.awarded && !state().awarded)
          save(preview.experienceStamp);
        renderCollection();
        return result;
      };
      api.experienceBackupWrapped = true;
    }
    renderCollection();
    relocateBackup();
    render();
    new MutationObserver(relocateBackup).observe(document.body, {
      childList: true,
      subtree: true,
    });
  });
})();
