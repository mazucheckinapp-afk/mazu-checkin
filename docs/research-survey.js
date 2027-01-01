(() => {
  const RESEARCH_SURVEY_ENABLED = true;
  const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScemw9RD3i_8Px66lqSypeAT65zcNATFcUsOf5SUaGRCky9rA/viewform';
  const STORAGE_KEY = 'mazu_experience_survey_invitation_v1';

  function claimInvitation() {
    if (!RESEARCH_SURVEY_ENABLED) return false;
    try {
      if (localStorage.getItem(STORAGE_KEY) !== 'pending') return false;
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
    dialog.innerHTML = `<h2>您的體驗，讓我們更好！</h2><div class="info-body"><p>恭喜您完成首次體驗集章！</p><p>誠摯邀請您分享使用感受，您的寶貴意見將幫助學生持續改進與創新。</p></div><button type="button" id="researchSurveyOpen">我願意填寫問卷</button><button type="button" class="secondary" id="researchSurveyLater">稍後再說</button><p class="muted research-survey-note">匿名填答・自由參與</p>`;
    dialog.querySelector('#researchSurveyOpen').onclick = () => { openForm(); dialog.close('open'); };
    dialog.querySelector('#researchSurveyLater').onclick = () => dialog.close('later');
    dialog.addEventListener('close', () => opener?.focus(), { once: true });
    dialog.showModal();
  }

  function markFirstExperience() { try { if (!localStorage.getItem(STORAGE_KEY)) localStorage.setItem(STORAGE_KEY, 'pending'); } catch (_) {} }
  function offerAfterExperience() {
    try { if (localStorage.getItem(STORAGE_KEY) !== 'pending') return; } catch (_) { return; }
    if (document.querySelector('#experience.active')) return;
    const other = document.querySelector('dialog[open]');
    if (other) { other.addEventListener('close', offerAfterExperience, {once:true}); return; }
    if (claimInvitation()) showInvitation();
  }
  // Invitation is offered only after the experience completion screen is closed.

  window.mazuResearchSurvey = Object.freeze({
    enabled: RESEARCH_SURVEY_ENABLED,
    formUrl: FORM_URL,
    markFirstExperience,
    offerAfterExperience,
    openForm
  });
})();
