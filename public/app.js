let state = { sessions: [], active: null, models: [] };

function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') e.className = v; else if (k === 'onclick') e.onclick = v; else e.setAttribute(k, v);
  });
  children.forEach((c) => e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
  return e;
}

async function fetchModels() {
  const sel = document.getElementById('model');
  const info = document.getElementById('modelsInfo');
  sel.innerHTML = '';
  info.textContent = 'Loading models...';
  try {
    const res = await fetch('/models');
    const data = await res.json();
    const models = data.models || [];
    state.models = models;
    models.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      sel.appendChild(opt);
    });
    info.textContent = `${models.length} model(s) available from ${data.provider}`;
    // Select default model if present
    const preferred = 'llama3.1:8b';
    if (models.includes(preferred)) sel.value = preferred;
  } catch (e) {
    info.textContent = 'Failed to load models';
  }
}

async function loadSessions() {
  const list = document.getElementById('sessions');
  list.innerHTML = 'Loading...';
  const res = await fetch('/sessions');
  const sessions = await res.json();
  state.sessions = sessions;
  if (!state.active && sessions.length) state.active = sessions[0].id;
  renderSessions();
  if (state.active) loadMessages(state.active);
}

function renderSessions() {
  const list = document.getElementById('sessions');
  list.innerHTML = '';
  state.sessions.forEach((s) => {
    const item = el('div', { class: 'session' + (state.active === s.id ? ' active' : ''), onclick: () => selectSession(s.id) }, [
      el('div', { class: 'title' }, [s.title]),
      el('div', { class: 'muted' }, [new Date(s.updated_at).toLocaleString()])
    ]);
    list.appendChild(item);
  });
}

async function selectSession(id) {
  state.active = id;
  renderSessions();
  await loadMessages(id);
}

async function newSession() {
  const title = prompt('Title for new chat?', 'New Chat');
  const res = await fetch('/sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: title || 'New Chat' }) });
  const sess = await res.json();
  state.sessions.unshift(sess);
  state.active = sess.id;
  renderSessions();
  renderMessages([]);
  
  // Clear goals and progress for new chat
  document.getElementById('goals').innerHTML = '';
  document.getElementById('progress').innerHTML = '';
  document.getElementById('goalInput').value = '';
  document.getElementById('progressInput').value = '';
  
  // Reset profile data in the backend
  await fetch('/profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ goals: [], progress: [] })
  });
}

async function renameSession() {
  if (!state.active) return alert('Select a session');
  const s = state.sessions.find(x => x.id === state.active);
  const title = prompt('Rename chat', s?.title || '');
  if (!title) return;
  const res = await fetch(`/sessions/${state.active}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
  const upd = await res.json();
  const idx = state.sessions.findIndex(x => x.id === state.active);
  state.sessions[idx] = upd;
  renderSessions();
}

async function deleteSession() {
  if (!state.active) return alert('Select a session');
  if (!confirm('Delete this chat?')) return;
  await fetch(`/sessions/${state.active}`, { method: 'DELETE' });
  state.sessions = state.sessions.filter(x => x.id !== state.active);
  state.active = state.sessions[0]?.id || null;
  renderSessions();
  if (state.active) loadMessages(state.active); else renderMessages([]);
}

async function loadMessages(sessionId) {
  const res = await fetch(`/messages?sessionId=${encodeURIComponent(sessionId)}`);
  const msgs = await res.json();
  renderMessages(msgs);
}

function renderMessages(msgs) {
  const container = document.getElementById('messages');
  container.innerHTML = '';
  msgs.forEach((m) => {
    const div = el('div', { class: `msg ${m.role}` });
    if (m.role === 'assistant') {
      const html = DOMPurify.sanitize(marked.parse(m.content || ''));
      div.innerHTML = html;
    } else {
      div.textContent = m.content || '';
    }
    container.appendChild(div);
  });
  container.scrollTop = container.scrollHeight;
}

async function sendPrompt() {
  if (!state.active) return alert('Create or select a chat first');
  const sel = document.getElementById('model');
  const promptEl = document.getElementById('prompt');
  const model = sel.value || 'llama3.1:8b';
  const content = promptEl.value.trim();
  if (!content) return;
  promptEl.value = '';

  // Optimistic render user msg
  const container = document.getElementById('messages');
  const userDiv = el('div', { class: 'msg user' }, [content]);
  container.appendChild(userDiv);
  container.scrollTop = container.scrollHeight;
  const sendBtn = document.getElementById('send');
  if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = '…'; }
  const typingDiv = el('div', { class: 'msg assistant' });
  typingDiv.innerHTML = '<div class="typing"><span>Thinking</span><div class="dots"><span></span><span></span><span></span></div></div>';
  container.appendChild(typingDiv);
  container.scrollTop = container.scrollHeight;

  try {
    const res = await fetch('/messages', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: state.active, model, content })
    });
    const data = await res.json();
    if (typingDiv && typingDiv.parentNode) typingDiv.parentNode.removeChild(typingDiv);
    const asstDiv = el('div', { class: 'msg assistant' });
    const html = DOMPurify.sanitize(marked.parse((data.assistant?.content) || ''));
    asstDiv.innerHTML = html;
    container.appendChild(asstDiv);
    container.scrollTop = container.scrollHeight;
  } catch (e) {
    if (typingDiv && typingDiv.parentNode) typingDiv.parentNode.removeChild(typingDiv);
    const errDiv = el('div', { class: 'msg assistant' }, ['Error: ' + e.message]);
    container.appendChild(errDiv);
  } finally {
    if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = 'Send'; }
  }
}

document.getElementById('refresh').addEventListener('click', fetchModels);
document.getElementById('send').addEventListener('click', sendPrompt);
document.getElementById('newSession').addEventListener('click', newSession);
document.getElementById('renameSession').addEventListener('click', renameSession);

// Add Enter key support for the prompt textarea
document.getElementById('prompt').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendPrompt();
  }
});
document.getElementById('deleteSession').addEventListener('click', deleteSession);

// Profile handling (tone, goals, progress)
async function loadProfile() {
  try {
    const res = await fetch('/profile');
    const p = await res.json();
    // Tone selector
    const toneSel = document.getElementById('tone');
    if (p.tone) toneSel.value = p.tone;
    // Goals
    renderGoals(p.goals || []);
    // Progress
    renderProgress(p.progress || []);
  } catch {
    // ignore
  }
}

function renderGoals(goals) {
  const ul = document.getElementById('goals');
  ul.innerHTML = '';
  goals.forEach((g) => {
    const li = document.createElement('li');
    li.textContent = g;
    ul.appendChild(li);
  });
}

function renderProgress(progress) {
  const ul = document.getElementById('progress');
  ul.innerHTML = '';
  progress.slice(0, 10).forEach((p) => {
    const li = document.createElement('li');
    const dt = new Date(p.ts).toLocaleString();
    li.textContent = `${dt}: ${p.text}`;
    ul.appendChild(li);
  });
}

async function saveTone() {
  const tone = document.getElementById('tone').value;
  await fetch('/profile/tone', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tone }) });
}

async function addGoal() {
  const inp = document.getElementById('goalInput');
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  await fetch('/profile/goal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
  await loadProfile();
}

async function addProgress() {
  const inp = document.getElementById('progressInput');
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  await fetch('/profile/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
  await loadProfile();
}

async function saveStyle() {
  const area = document.getElementById('styleText');
  const file = document.getElementById('styleFile').files[0];
  let style_text = area.value || '';
  if (file) {
    try {
      const text = await file.text();
      style_text = style_text ? (style_text + '\n\n' + text) : text;
    } catch {}
  }
  await fetch('/profile/style', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ style_text }) });
}

document.getElementById('saveTone').addEventListener('click', saveTone);
document.getElementById('addGoal').addEventListener('click', addGoal);
document.getElementById('addProgress').addEventListener('click', addProgress);
document.getElementById('saveStyle').addEventListener('click', saveStyle);

fetchModels();
loadSessions();
loadProfile();
