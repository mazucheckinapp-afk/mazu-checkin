(() => {
  const RESEARCH_SURVEY_ENABLED = true;
  const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSeLWbQX-FvbgSOYj74VCg-jZN4J3eptw-bqHlBYD7pct2WHeA/viewform?usp=header';
  const STORAGE_KEY = 'mazu_research_survey_invitation_shown_v1';

  function claimInvitation() {
    if (!RESEARCH_SURVEY_ENABLED) return false;
    try {
      if (localStorage.getItem(STORAGE_KEY) === '1') return false;
      localStorage.setItem(STORAGE_KEY, '1');
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch (_) {
      // When local storage is unavailable, do not risk repeatedly interrupting the user.
      return false;
    }
  }

  function openForm() {
    const form = window.open(FORM_URL, '_blank', 'noopener,noreferrer');
    if (form) form.opener = null;
  }

  function showInvitation() {
    let dialog = document.getElementById('researchSurveyDialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'researchSurveyDialog';
      dialog.className = 'sheet research-survey-dialog';
      document.body.append(dialog);
    }
    if (dialog.open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.innerHTML = `<h2>恭喜您完成巡禮打卡！</h2><p class="research-survey-tagline">跟著媽祖走，平安一路同行。</p><div class="info-body"><p>感謝您使用「媽祖智慧打卡」。</p><p>本系統為學生專題研究作品，誠摯邀請您分享使用體驗及寶貴建議，幫助學生持續改善系統。</p><p>問卷採自由填寫，不影響您的打卡紀錄與電子紀念章。本邀請僅顯示一次。</p></div><button type="button" id="researchSurveyOpen">前往填寫問卷</button><button type="button" class="secondary" id="researchSurveyLater">稍後再填寫</button><p class="muted research-survey-note">您也可以隨時至「安裝說明」頁面填寫問卷。</p>`;
    dialog.querySelector('#researchSurveyOpen').onclick = () => { openForm(); dialog.close('open'); };
    dialog.querySelector('#researchSurveyLater').onclick = () => dialog.close('later');
    dialog.addEventListener('close', () => opener?.focus(), { once: true });
    dialog.showModal();
  }

  function offerAfterSuccessfulFormalCheckin(afterDialog) {
    if (!claimInvitation()) return false;
    if (afterDialog?.open) afterDialog.addEventListener('close', showInvitation, { once: true });
    else window.setTimeout(showInvitation, 0);
    return true;
  }

  window.mazuResearchSurvey = Object.freeze({
    enabled: RESEARCH_SURVEY_ENABLED,
    formUrl: FORM_URL,
    offerAfterSuccessfulFormalCheckin,
    openForm
  });
})();
