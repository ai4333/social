(function () {
  if (window.__localAiAssistantLoaded) return;
  window.__localAiAssistantLoaded = true;

  const BASE_URL = 'http://localhost:8787';
  let activeSessionId = null;
  let isSending = false;
  let isTakeoverActive = false;

  function createStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .laa-floating-button {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 52px;
        height: 52px;
        border-radius: 999px;
        border: none;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 8px 24px rgba(0,0,0,0.35);
        cursor: pointer;
        z-index: 2147483647;
        font-size: 24px;
      }

      .laa-sidebar {
        position: fixed;
        top: 0;
        right: 0;
        width: 360px;
        max-width: 100vw;
        height: 100vh;
        background: #0f0f12;
        color: #eaeaea;
        border-left: 1px solid #2a2a2e;
        box-shadow: -4px 0 24px rgba(0,0,0,0.45);
        z-index: 2147483647;
        display: flex;
        flex-direction: column;
        font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
        overflow-y: auto;
      }

      .laa-sidebar-header {
        padding: 12px 16px;
        border-bottom: 1px solid #2a2a2e;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .laa-sidebar-body {
        padding: 12px 16px;
        font-size: 13px;
        line-height: 1.4;
        flex: 1;
        display: flex;
        flex-direction: column;
        overflow-y: visible;
      }

      .laa-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 8px;
        border-radius: 999px;
        background: #141417;
        border: 1px solid #2a2a2e;
        font-size: 11px;
      }

      .laa-messages {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-bottom: 8px;
        max-height: 60vh;
        overflow-y: auto;
      }

      .laa-msg {
        padding: 8px 10px;
        border-radius: 10px;
        font-size: 12px;
        max-width: 90%;
      }

      .laa-msg-user {
        align-self: flex-end;
        background: #1e88e5;
        color: #ffffff;
        border-bottom-right-radius: 3px;
      }

      .laa-msg-assistant {
        align-self: flex-start;
        background: #141417;
        color: #eaeaea;
        border-bottom-left-radius: 3px;
        border: 1px solid #2a2a2e;
      }

      .laa-input-wrap {
        border-top: 1px solid #2a2a2e;
        padding-top: 8px;
        margin-top: 8px;
      }

      .laa-textarea {
        width: 100%;
        min-height: 60px;
        max-height: 120px;
        resize: vertical;
        border-radius: 8px;
        border: 1px solid #2a2a2e;
        background: #0c0c10;
        color: #eaeaea;
        padding: 8px;
        font-size: 12px;
        box-sizing: border-box;
      }

      .laa-send-btn {
        margin-top: 6px;
        width: 100%;
        padding: 8px;
        border-radius: 8px;
        border: none;
        background: #4299e1;
        color: #ffffff;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
      }

      .laa-section-title {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #9aa0a6;
        margin: 10px 0 4px;
      }

      .laa-input-row {
        display: flex;
        gap: 6px;
        margin-bottom: 6px;
      }

      .laa-input {
        flex: 1;
        border-radius: 6px;
        border: 1px solid #2a2a2e;
        background: #0c0c10;
        color: #eaeaea;
        padding: 6px 8px;
        font-size: 11px;
        box-sizing: border-box;
      }

      .laa-select {
        width: 100%;
        border-radius: 6px;
        border: 1px solid #2a2a2e;
        background: #0c0c10;
        color: #eaeaea;
        padding: 6px 8px;
        font-size: 11px;
        box-sizing: border-box;
      }

      .laa-logs {
        margin-top: 6px;
        padding: 6px;
        border-radius: 6px;
        border: 1px solid #2a2a2e;
        background: #0c0c10;
        font-size: 11px;
        max-height: 120px;
        overflow-y: auto;
      }

      .laa-log-entry {
        margin-bottom: 4px;
      }

      .laa-log-entry span {
        color: #9aa0a6;
        font-size: 10px;
      }

      .laa-takeover-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: radial-gradient(circle at 50% 50%, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.05) 100%);
        pointer-events: none;
        z-index: 2147483646;
        opacity: 0;
        transition: opacity 0.3s ease;
      }

      .laa-takeover-overlay.active {
        opacity: 1;
      }

      .laa-action-highlight {
        position: absolute;
        border: 2px solid #667eea;
        border-radius: 8px;
        box-shadow: 0 0 20px rgba(102, 126, 234, 0.6), inset 0 0 10px rgba(102, 126, 234, 0.3);
        pointer-events: none;
        z-index: 2147483645;
        animation: laa-pulse 1.5s infinite;
      }

      @keyframes laa-pulse {
        0% { opacity: 0.6; transform: scale(1); }
        50% { opacity: 1; transform: scale(1.05); }
        100% { opacity: 0.6; transform: scale(1); }
      }

      .laa-takeover-banner {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 8px 16px;
        font-size: 12px;
        font-weight: 600;
        text-align: center;
        z-index: 2147483647;
        transform: translateY(-100%);
        transition: transform 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      }

      .laa-takeover-banner.active {
        transform: translateY(0);
      }
    `;
    document.documentElement.appendChild(style);
  }

  function createUI() {
    createStyles();

    const btn = document.createElement('button');
    btn.className = 'laa-floating-button';
    btn.textContent = '✦';

    const sidebar = document.createElement('div');
    sidebar.className = 'laa-sidebar';
    sidebar.style.display = 'none';

    sidebar.innerHTML = `
      <div class="laa-sidebar-header">
        <div style="display:flex; flex-direction:column; gap:2px;">
          <span style="font-size:13px; font-weight:600;">Local AI Assistant</span>
          <span style="font-size:11px; color:#9aa0a6;">Connected to your local backend</span>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <button id="laa-takeover" title="Let assistant act on this tab" style="background:#141417;border:1px solid #2a2a2e;color:#9aa0a6;font-size:11px;cursor:pointer;border-radius:999px;padding:4px 8px;">Take over</button>
          <button id="laa-close" style="background:none;border:none;color:#9aa0a6;font-size:18px;cursor:pointer;">×</button>
        </div>
      </div>
      <div class="laa-sidebar-body">
        <div style="margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div class="laa-chip">
            <span style="width:6px;height:6px;border-radius:999px;background:#48bb78;"></span>
            <span>Chat & AI takeover</span>
          </div>
          <span id="laa-status" style="font-size:11px; color:#9aa0a6;">Idle</span>
        </div>
        <div id="laa-messages" class="laa-messages"></div>
        <div class="laa-input-wrap">
          <textarea id="laa-input" class="laa-textarea" placeholder="Ask anything... (uses your local Llama backend)"></textarea>
          <button id="laa-send" class="laa-send-btn">Send</button>
        </div>

        <div id="laa-logs" class="laa-logs"></div>
      </div>
    `;

    btn.addEventListener('click', () => {
      const visible = sidebar.style.display === 'block';
      sidebar.style.display = visible ? 'none' : 'block';
    });

    sidebar.querySelector('#laa-close').addEventListener('click', () => {
      sidebar.style.display = 'none';
    });

    const input = sidebar.querySelector('#laa-input');
    const sendBtn = sidebar.querySelector('#laa-send');
    const takeoverBtn = sidebar.querySelector('#laa-takeover');

    if (input && sendBtn) {
      sendBtn.addEventListener('click', () => {
        sendCurrentPrompt();
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendCurrentPrompt();
        }
      });
    }


    if (takeoverBtn) {
      takeoverBtn.addEventListener('click', () => {
        if (isTakeoverActive) {
          stopTakeoverMode();
          takeoverBtn.textContent = 'Take over';
          takeoverBtn.style.background = '#141417';
        } else {
          startTakeoverMode();
          takeoverBtn.textContent = 'Stop';
          takeoverBtn.style.background = '#e53e3e';
        }
      });
    }

    document.documentElement.appendChild(btn);
    document.documentElement.appendChild(sidebar);

    // Lazy-load session when sidebar first opens
    btn.addEventListener('click', () => {
      if (!activeSessionId) {
        ensureSession();
      }
    }, { once: true });
  }

  async function ensureSession() {
    try {
      const res = await fetch(`${BASE_URL}/sessions`, { method: 'GET' });
      const sessions = await res.json();
      if (Array.isArray(sessions) && sessions.length > 0) {
        activeSessionId = sessions[0].id;
      } else {
        const created = await fetch(`${BASE_URL}/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Browser Assistant' })
        });
        const sess = await created.json();
        activeSessionId = sess.id;
      }
      await loadMessages();
    } catch (e) {
      setStatus('Error connecting');
    }
  }

  function renderMessages(msgs) {
    const box = document.getElementById('laa-messages');
    if (!box) return;
    box.innerHTML = '';
    msgs.forEach((m) => {
      const div = document.createElement('div');
      div.className = 'laa-msg ' + (m.role === 'assistant' ? 'laa-msg-assistant' : 'laa-msg-user');
      div.textContent = m.content || '';
      box.appendChild(div);
    });
    box.scrollTop = box.scrollHeight;
  }

  async function loadMessages() {
    if (!activeSessionId) return;
    try {
      const res = await fetch(`${BASE_URL}/messages?sessionId=${encodeURIComponent(activeSessionId)}`);
      const msgs = await res.json();
      renderMessages(msgs || []);
    } catch (e) {
      setStatus('Error loading');
    }
  }

  function setStatus(text) {
    const el = document.getElementById('laa-status');
    if (el) el.textContent = text;
  }

  async function sendCurrentPrompt() {
    if (isSending) return;
    const input = document.getElementById('laa-input');
    const box = document.getElementById('laa-messages');
    if (!input || !box) return;

    const content = input.value.trim();
    if (!content) return;

    // Optimistic user message
    const userDiv = document.createElement('div');
    userDiv.className = 'laa-msg laa-msg-user';
    userDiv.textContent = content;
    box.appendChild(userDiv);
    box.scrollTop = box.scrollHeight;
    input.value = '';

    // If takeover is active, treat this message as a command/goal for the agent
    if (isTakeoverActive) {
      addLog('info', `Takeover command: ${content}`);
      planAndExecute(content);
      return;
    }

    if (!activeSessionId) {
      await ensureSession();
      if (!activeSessionId) return;
    }

    isSending = true;
    setStatus('Thinking...');

    try {
      const res = await fetch(`${BASE_URL}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: activeSessionId, model: 'llama3.1:8b', content })
      });
      const data = await res.json();
      const asst = data && data.assistant;
      if (asst && asst.content) {
        const asstDiv = document.createElement('div');
        asstDiv.className = 'laa-msg laa-msg-assistant';
        asstDiv.textContent = asst.content;
        box.appendChild(asstDiv);
        box.scrollTop = box.scrollHeight;
      } else {
        setStatus('No reply');
      }
    } catch (e) {
      setStatus('Error sending');
    } finally {
      isSending = false;
      setStatus('Idle');
    }
  }

  function addLog(type, message) {
    const box = document.getElementById('laa-logs');
    if (!box) return;
    const div = document.createElement('div');
    div.className = 'laa-log-entry';
    const time = new Date().toLocaleTimeString();
    div.innerHTML = `<span>[${time}]</span> ${message}`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  async function startTakeoverMode() {
    if (isTakeoverActive) {
      addLog('info', 'Takeover already active.');
      return;
    }

    isTakeoverActive = true;
    showTakeoverOverlay(true);
    setStatus('AI takeover active');
    
    // Update button state
    const takeoverBtn = document.querySelector('#laa-takeover');
    if (takeoverBtn) {
      takeoverBtn.textContent = 'Stop';
      takeoverBtn.style.background = '#e53e3e';
    }

    const defaultGoal = 'Help me act on this page according to my goals.';
    addLog('info', 'Takeover started with default goal. You can now type commands in chat.');
    planAndExecute(defaultGoal);
  }

  async function planAndExecute(goalText) {
    try {
      if (!isTakeoverActive) {
        // If somehow called while not active, start takeover first
        isTakeoverActive = true;
        showTakeoverOverlay(true);
        setStatus('AI takeover active');
      }

      addLog('info', `Planning actions for goal: ${goalText}`);

      // Build a comprehensive list of interactive elements
      const clickable = document.querySelectorAll(
        'button, a, [role="button"], input[type="button"], input[type="submit"], input[type="reset"], ' +
        '[tabindex]:not([tabindex="-1"]), .clickable, [onclick], [data-clickable]'
      );
      
      /** @type {{ index: number; tag: string; text?: string; selector?: string }[]} */
      const elements = [];
      
      // Clean old attributes
      document.querySelectorAll('[data-laa-action-index]').forEach(el => {
        el.removeAttribute('data-laa-action-index');
      });

      clickable.forEach((el, index) => {
        try {
          const anyEl = /** @type {any} */ (el);
          const rect = anyEl.getBoundingClientRect();
          
          // Skip invisible elements
          if (rect.width === 0 || rect.height === 0) return;
          
          const text = (anyEl.innerText || anyEl.value || anyEl.title || anyEl.ariaLabel || '').toString().slice(0, 120);
          const tagName = anyEl.tagName.toLowerCase();
          
          // Generate a simple selector as fallback
          let selector = tagName;
          if (anyEl.className && typeof anyEl.className === 'string') {
            const classes = anyEl.className.split(' ').filter(c => c && !c.includes(' ') && c.length < 20);
            if (classes.length > 0) selector += '.' + classes[0];
          }
          
          el.setAttribute('data-laa-action-index', String(index));
          elements.push({ index, tag: anyEl.tagName, text, selector });
        } catch (_) {
          // ignore bad elements
        }
      });

      addLog('info', `Found ${elements.length} interactive elements.`);

      const pageText = (document.body && document.body.innerText) ? document.body.innerText.slice(0, 4000) : '';
      if (!pageText) {
        addLog('error', 'Could not read page text for planning.');
        stopTakeoverMode();
        return;
      }

      addLog('info', 'Sending page data and your goal to AI brain...');

      const res = await fetch(`${BASE_URL}/agent/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: goalText,
          url: window.location.href,
          title: document.title,
          pageText,
          elements
        })
      });

      if (!res.ok) {
        const errText = await res.text();
        addLog('error', `Brain error (${res.status}): ${errText}`);
        stopTakeoverMode();
        return;
      }

      const data = await res.json();
      const actions = Array.isArray(data.actions) ? data.actions : [];
      if (!actions.length) {
        addLog('info', 'Brain returned no actions for this page.');
        stopTakeoverMode();
        return;
      }

      addLog('success', `Brain planned ${actions.length} action(s). Executing...`);

      let idx = 0;

      function runNext() {
        if (!isTakeoverActive) {
          addLog('info', 'Takeover stopped by user.');
          return;
        }

        if (idx >= actions.length) {
          addLog('info', 'Takeover plan finished. You can send another command.');
          return;
        }

        const action = actions[idx++];
        
        try {
          if (action.type === 'scroll') {
            const dir = (action.direction || 'down').toLowerCase();
            const delta = dir === 'up' ? -600 : 600;
            window.scrollBy({ top: delta, behavior: 'smooth' });
            addLog('info', `SCROLL ${dir}`);
          } else if (action.type === 'click') {
            let target = null;
            let targetInfo = '';

            // Try elementIndex first
            if (typeof action.elementIndex === 'number') {
              target = document.querySelector(`[data-laa-action-index="${String(action.elementIndex)}"]`);
              if (target) {
                const element = elements.find(e => e.index === action.elementIndex);
                targetInfo = `elementIndex=${action.elementIndex}`;
                if (element && element.text) {
                  targetInfo += ` (${element.text.slice(0, 30)})`;
                }
              }
            }

            // Fallback to selector if elementIndex failed
            if (!target && action.selector) {
              target = document.querySelector(action.selector);
              targetInfo = `selector: ${action.selector}`;
            }

            // Visual highlight before clicking
            if (target) {
              highlightElement(target);
              
              setTimeout(() => {
                const anyEl = /** @type {any} */ (target);
                if (anyEl && typeof anyEl.click === 'function') {
                  anyEl.click();
                  addLog('success', `CLICK ${targetInfo}`);
                } else {
                  addLog('error', `Element not clickable: ${targetInfo}`);
                }
                removeHighlight();
              }, 600);
            } else {
              addLog('error', `No element found for ${targetInfo}`);
            }
          } else {
            addLog('info', `Skipping unknown action type: ${String(action.type)}`);
          }
        } catch (e) {
          addLog('error', 'Action failed: ' + (e && e.message ? e.message : String(e)));
        }

        setTimeout(runNext, 1200);
      }

      runNext();
    } catch (e) {
      addLog('error', 'Takeover planning failed: ' + (e && e.message ? e.message : String(e)));
      stopTakeoverMode();
    }
  }

  function stopTakeoverMode() {
    isTakeoverActive = false;
    showTakeoverOverlay(false);
    setStatus('Idle');
    removeHighlight();
    
    // Reset button state
    const takeoverBtn = document.querySelector('#laa-takeover');
    if (takeoverBtn) {
      takeoverBtn.textContent = 'Take over';
      takeoverBtn.style.background = '#141417';
    }
  }

  function showTakeoverOverlay(show) {
    let overlay = document.querySelector('.laa-takeover-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'laa-takeover-overlay';
      document.documentElement.appendChild(overlay);
    }
    
    let banner = document.querySelector('.laa-takeover-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.className = 'laa-takeover-banner';
      banner.innerHTML = '🤖 AI Takeover Mode Active - Controlling this tab';
      document.documentElement.appendChild(banner);
    }
    
    if (show) {
      overlay.classList.add('active');
      banner.classList.add('active');
    } else {
      overlay.classList.remove('active');
      banner.classList.remove('active');
    }
  }

  function highlightElement(element) {
    removeHighlight();
    const highlight = document.createElement('div');
    highlight.className = 'laa-action-highlight';
    
    const rect = element.getBoundingClientRect();
    highlight.style.left = (rect.left + window.scrollX - 4) + 'px';
    highlight.style.top = (rect.top + window.scrollY - 4) + 'px';
    highlight.style.width = (rect.width + 8) + 'px';
    highlight.style.height = (rect.height + 8) + 'px';
    
    document.documentElement.appendChild(highlight);
  }

  function removeHighlight() {
    const highlight = document.querySelector('.laa-action-highlight');
    if (highlight) {
      highlight.remove();
    }
  }


  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createUI);
  } else {
    createUI();
  }
})();
