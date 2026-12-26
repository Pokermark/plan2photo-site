'use strict';

const { PROMPTS } = require('./assistant-guide');

function promptButtons() {
  return PROMPTS.map(p =>
    `<button type="button" class="p2p-assistant-prompt" data-prompt="${escapeAttr(p.label)}">${escapeHtml(p.label)}</button>`
  ).join('');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function escapeAttr(s) { return escapeHtml(s); }

const ASSISTANT_MARK = 'id="p2p-assistant-launch"';

const ASSISTANT_SNIPPET = `
<div id="p2p-assistant" class="p2p-assistant">
  <button type="button" class="p2p-assistant-launch" id="p2p-assistant-launch" aria-expanded="false" aria-controls="p2p-assistant-panel" aria-haspopup="dialog">
    <svg class="p2p-assistant-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6A2.5 2.5 0 0 1 16.5 15H11l-3.8 3.2c-.5.4-1.2 0-1.2-.6V15H7.5A2.5 2.5 0 0 1 5 12.5v-6z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="9" cy="9.5" r=".8" fill="currentColor"/><circle cx="12" cy="9.5" r=".8" fill="currentColor"/><circle cx="15" cy="9.5" r=".8" fill="currentColor"/></svg>
    <span>AI Assistant</span>
  </button>
  <div class="p2p-assistant-backdrop" id="p2p-assistant-backdrop" hidden></div>
  <div class="p2p-assistant-panel" id="p2p-assistant-panel" role="dialog" aria-modal="true" aria-labelledby="p2p-assistant-title" hidden>
    <div class="p2p-assistant-head">
      <div>
        <p class="eyebrow">Plan2Photo™ guide</p>
        <h2 id="p2p-assistant-title">AI Assistant</h2>
      </div>
      <div class="p2p-assistant-head-actions">
        <button type="button" class="p2p-assistant-clear" id="p2p-assistant-clear" hidden>Clear</button>
        <button type="button" class="p2p-assistant-close" id="p2p-assistant-close">Close</button>
      </div>
    </div>
    <p class="p2p-assistant-lead">Ask about rendering, Free Everyday Preview, house and pool examples, Adopt-a-Dog, or the catalog preview. Answers stay with what Plan2Photo™ offers today.</p>
    <div class="p2p-assistant-prompts" id="p2p-assistant-prompts">${promptButtons()}</div>
    <div class="p2p-assistant-log" id="p2p-assistant-log" role="log" aria-live="polite" aria-relevant="additions"></div>
    <p class="p2p-assistant-status" id="p2p-assistant-status" role="status"></p>
    <div class="p2p-assistant-voice"><label>Voice <select id="p2p-assistant-voice" aria-label="Choose a voice"></select></label><button type="button" id="p2p-assistant-voice-preview">Preview</button></div>
    <form class="p2p-assistant-form" id="p2p-assistant-form">
      <label for="p2p-assistant-input">Your question</label>
      <div class="p2p-assistant-compose">
        <input id="p2p-assistant-input" name="question" type="text" maxlength="500" autocomplete="off" placeholder="Ask a question about Plan2Photo™">
        <button class="btn primary" type="submit">Ask</button>
      </div>
    </form>
  </div>
</div>
<script src="/js/p2p_voice_pick.js" defer></script>
<script src="/js/assistant.js" defer></script>
`;

function injectAssistant(html) {
  const text = Buffer.isBuffer(html) ? html.toString('utf8') : String(html == null ? '' : html);
  if (!text || text.includes(ASSISTANT_MARK)) return text;
  if (/<\/body>/i.test(text)) return text.replace(/<\/body>/i, ASSISTANT_SNIPPET + '</body>');
  return text + ASSISTANT_SNIPPET;
}

module.exports = { ASSISTANT_MARK, ASSISTANT_SNIPPET, injectAssistant };
