// KisanMitra AI — Frontend Logic

const API = window.location.origin + '/api';
let chatHistory = [];
let currentLang = 'english';
let isWaiting   = false;

// ── Init ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('messageInput');

    document.getElementById('languageSelect')
        .addEventListener('change', e => {
            currentLang = e.target.value;
            const names = { english:'English', hindi:'हिंदी', gujarati:'ગુજરાતી' };
            toast(`Language: ${names[currentLang]}`, 'success');
        });

    input.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    });

    input.addEventListener('input', e => {
        autoResize(e);
        updateCharCount(e.target.value.length);
    });

    checkHealth();
});

// ── Char counter ──────────────────────────────────────
function updateCharCount(len) {
    const el = document.getElementById('charCount');
    if (!el) return;
    el.textContent = `${len}/2000`;
    el.className = 'char-count' + (len > 1800 ? ' limit' : len > 1400 ? ' warn' : '');
}

// ── Mobile sidebar ────────────────────────────────────
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebarOverlay').classList.toggle('show');
}
function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('show');
}

// ── Health check ──────────────────────────────────────
async function checkHealth() {
    const pill = document.getElementById('statusPill');
    const dot  = pill.querySelector('.status-dot');
    const txt  = document.getElementById('statusText');
    try {
        const r = await fetch(window.location.origin + '/health');
        const d = await r.json();
        if (d.status === 'healthy') {
            dot.className   = 'status-dot online';
            txt.textContent = 'Online';
        } else throw new Error();
    } catch {
        dot.className   = 'status-dot error';
        txt.textContent = 'Offline';
        toast('Cannot reach server. Make sure backend is running.', 'error');
    }
}

// ── Send message ──────────────────────────────────────
async function sendMessage() {
    if (isWaiting) return;
    const input = document.getElementById('messageInput');
    const text  = input.value.trim();
    if (!text) return;

    showChat();
    appendMsg(text, 'user');
    input.value = '';
    input.style.height = 'auto';
    updateCharCount(0);

    // Send pulse
    const btn = document.getElementById('sendBtn');
    btn.classList.add('sending');
    setTimeout(() => btn.classList.remove('sending'), 400);

    setWaiting(true);

    try {
        const res  = await fetch(`${API}/chat`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ message: text, language: currentLang, history: chatHistory })
        });
        const data = await res.json();

        if (data.success) {
            appendMsg(data.response, 'bot', {
                sources:   data.sources,
                timestamp: data.timestamp,
                intent:    data.intent
            });
            chatHistory.push({ role:'user',      content: text });
            chatHistory.push({ role:'assistant', content: data.response });
            if (chatHistory.length > 20) chatHistory = chatHistory.slice(-20);
        } else {
            appendMsg('Sorry, I encountered an error. Please try again.', 'bot', { error: true });
        }
    } catch {
        appendMsg('Could not reach the server. Please check your connection.', 'bot', { error: true });
    } finally {
        setWaiting(false);
    }
}

// ── Quick ask with active state ───────────────────────
function sendChipText(text) {
    // Highlight active quick-btn
    document.querySelectorAll('.quick-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.quick-btn').forEach(b => {
        if (b.getAttribute('onclick') && b.getAttribute('onclick').includes(text.substring(0,20))) {
            b.classList.add('active');
            setTimeout(() => b.classList.remove('active'), 2000);
        }
    });
    document.getElementById('messageInput').value = text;
    sendMessage();
    closeSidebar();
}

function sendChip(el) { sendChipText(el.textContent.trim()); }
function askAbout(topic) { sendChipText(topic); }

// ── DOM helpers ───────────────────────────────────────
function showChat() {
    document.getElementById('welcomeScreen').style.display = 'none';
    document.getElementById('chatMessages').style.display  = 'flex';
}

function clearChat() {
    chatHistory = [];
    document.getElementById('chatMessages').innerHTML = '';
    document.getElementById('chatMessages').style.display  = 'none';
    document.getElementById('welcomeScreen').style.display = 'flex';
    toast('New chat started', 'success');
}

function setWaiting(on) {
    isWaiting = on;
    document.getElementById('sendBtn').disabled = on;
    document.getElementById('typingIndicator').style.display = on ? 'flex' : 'none';
    if (!on) scrollBottom();
}

function autoResize(e) {
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px';
}

function scrollBottom() {
    const c = document.getElementById('chatMessages');
    c.scrollTop = c.scrollHeight;
}

// ── Append message ────────────────────────────────────
function appendMsg(text, sender, meta = {}) {
    const container = document.getElementById('chatMessages');

    const wrap = document.createElement('div');
    wrap.className = `msg ${sender}`;

    const av = document.createElement('div');
    av.className = 'msg-avatar';
    av.innerHTML = sender === 'user'
        ? '<i class="fas fa-user"></i>'
        : '<i class="fas fa-seedling"></i>';

    const body = document.createElement('div');
    body.className = 'msg-body';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    if (sender === 'bot') {
        bubble.innerHTML = renderMarkdown(text);
        bubble.classList.add('rendered');
        // Copy button
        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-btn';
        copyBtn.innerHTML = '<i class="fas fa-copy"></i>';
        copyBtn.title = 'Copy';
        copyBtn.onclick = () => copyMessage(text, copyBtn);
        body.appendChild(copyBtn);
    } else {
        bubble.textContent = text;
    }

    body.insertBefore(bubble, body.firstChild);

    if (sender === 'bot' && !meta.error) {
        const metaRow = document.createElement('div');
        metaRow.className = 'msg-meta';

        if (meta.timestamp) {
            const t = document.createElement('span');
            t.className = 'msg-time';
            t.innerHTML = `<i class="fas fa-clock"></i> ${new Date(meta.timestamp).toLocaleTimeString()}`;
            metaRow.appendChild(t);
        }

        if (meta.sources && meta.sources.length) {
            const srcs = document.createElement('div');
            srcs.className = 'msg-sources';
            meta.sources.forEach(s => {
                const tag = document.createElement('span');
                tag.className = 'src-tag';
                tag.textContent = s;
                srcs.appendChild(tag);
            });
            metaRow.appendChild(srcs);
        }

        if (metaRow.children.length) body.appendChild(metaRow);
    }

    wrap.appendChild(av);
    wrap.appendChild(body);
    container.appendChild(wrap);
    scrollBottom();
}

// ── Markdown renderer ─────────────────────────────────
function renderMarkdown(text) {
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
    text = text.replace(/`(.+?)`/g, '<code>$1</code>');
    text = text.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    text = text.replace(/^## (.+)$/gm,  '<h2>$1</h2>');
    text = text.replace(/^# (.+)$/gm,   '<h1>$1</h1>');
    text = text.replace(/^[-*] (.+)$/gm, '<li>$1</li>');
    text = text.replace(/(<li>[\s\S]+?<\/li>)/g, '<ul>$1</ul>');
    text = text.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
    text = text.replace(/\n\n/g, '</p><p>');
    text = '<p>' + text + '</p>';
    text = text.replace(/<p><\/p>/g, '');
    return text;
}

// ── Copy message ──────────────────────────────────────
function copyMessage(text, btn) {
    navigator.clipboard.writeText(text).then(() => {
        btn.innerHTML = '<i class="fas fa-check"></i>';
        btn.classList.add('copied');
        setTimeout(() => {
            btn.innerHTML = '<i class="fas fa-copy"></i>';
            btn.classList.remove('copied');
        }, 1500);
    });
}

// ── Calculators ───────────────────────────────────────
function openCalculator(type) {
    const modal = document.getElementById('calcModal');
    const title = document.getElementById('modalTitle');
    const body  = document.getElementById('modalBody');

    if (type === 'milk') {
        title.innerHTML = '<i class="fas fa-droplet"></i> Milk Production Calculator';
        body.innerHTML = `
        <div class="calc-form">
            <div class="form-row">
                <label>Daily Milk Production (liters)</label>
                <input type="number" id="c_milk" placeholder="e.g. 15" min="0" step="0.1">
            </div>
            <button class="calc-submit" onclick="calcMilk()">
                <i class="fas fa-calculator"></i> Calculate
            </button>
            <div id="milkOut"></div>
        </div>`;
    } else {
        title.innerHTML = '<i class="fas fa-rupee-sign"></i> Profit & Economics Calculator';
        body.innerHTML = `
        <div class="calc-form">
            <div class="form-row">
                <label>Daily Milk per Animal (liters)</label>
                <input type="number" id="c_pmilk" placeholder="e.g. 15" min="0" step="0.1">
            </div>
            <div class="form-row">
                <label>Selling Price per Liter (₹)</label>
                <input type="number" id="c_price" placeholder="e.g. 45" min="0" step="0.5">
            </div>
            <div class="form-row">
                <label>Daily Cost per Animal (₹)</label>
                <input type="number" id="c_cost" placeholder="e.g. 250" min="0">
            </div>
            <div class="form-row">
                <label>Number of Animals</label>
                <input type="number" id="c_animals" placeholder="e.g. 5" min="1" value="1">
            </div>
            <button class="calc-submit" onclick="calcProfit()">
                <i class="fas fa-calculator"></i> Calculate Profit
            </button>
            <div id="profitOut"></div>
        </div>`;
    }
    modal.classList.add('open');
}

function closeCalculator() { document.getElementById('calcModal').classList.remove('open'); }
function closeModal(e) { if (e.target === document.getElementById('calcModal')) closeCalculator(); }

async function calcMilk() {
    const daily = parseFloat(document.getElementById('c_milk').value);
    if (!daily || daily <= 0) { toast('Enter a valid milk quantity', 'warning'); return; }
    const monthly = daily * 30, yearly = daily * 300;
    document.getElementById('milkOut').innerHTML = `
    <div class="calc-result">
        <div class="result-header"><i class="fas fa-chart-bar"></i> Results</div>
        <div class="result-row"><span class="label">Daily</span><span class="value">${daily} L</span></div>
        <div class="result-row"><span class="label">Monthly (30 days)</span><span class="value">${monthly} L</span></div>
        <div class="result-row highlight"><span class="label">Yearly (300 days)</span><span class="value">${yearly} L</span></div>
        <div class="result-note"><i class="fas fa-info-circle"></i> Yearly accounts for dry period. Source: NDDB, ICAR</div>
    </div>`;
}

async function calcProfit() {
    const milk = parseFloat(document.getElementById('c_pmilk').value);
    const price = parseFloat(document.getElementById('c_price').value);
    const cost = parseFloat(document.getElementById('c_cost').value);
    const animals = parseInt(document.getElementById('c_animals').value) || 1;
    if (!milk || !price || !cost) { toast('Please fill all fields', 'warning'); return; }
    try {
        const res  = await fetch(`${API}/calculate`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type:'economics', daily_milk:milk, price_per_liter:price, daily_cost:cost, num_animals:animals })
        });
        const data = await res.json();
        if (data.success) {
            const r = data.result;
            const pc = r.monthly_profit >= 0 ? 'highlight' : 'negative';
            const fmt = n => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits:2 });
            document.getElementById('profitOut').innerHTML = `
            <div class="calc-result">
                <div class="result-header"><i class="fas fa-rupee-sign"></i> Economic Analysis</div>
                <div class="result-row"><span class="label">Animals</span><span class="value">${animals}</span></div>
                <div class="result-row"><span class="label">Monthly Milk</span><span class="value">${r.monthly_milk_liters} L</span></div>
                <div class="result-row"><span class="label">Monthly Income</span><span class="value">${fmt(r.monthly_income)}</span></div>
                <div class="result-row"><span class="label">Monthly Cost</span><span class="value">${fmt(r.monthly_cost)}</span></div>
                <div class="result-row ${pc}"><span class="label">Monthly Profit</span><span class="value">${fmt(r.monthly_profit)}</span></div>
                <div class="result-row"><span class="label">Per Animal Profit</span><span class="value">${fmt(r.profit_per_animal)}</span></div>
                <div class="result-row"><span class="label">Break-even Price</span><span class="value">₹${r.break_even_price.toFixed(2)}/L</span></div>
                <div class="result-note"><i class="fas fa-info-circle"></i> Based on 30-day month. Source: NDDB, NABARD</div>
            </div>`;
        }
    } catch { toast('Calculation error. Is the server running?', 'error'); }
}

// ── Toast ─────────────────────────────────────────────
function toast(msg, type = 'info') {
    const icons = { success:'check-circle', error:'exclamation-circle', warning:'exclamation-triangle', info:'info-circle' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<i class="fas fa-${icons[type]}"></i> ${msg}`;
    document.body.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(10px)';
        el.style.transition = '0.3s';
        setTimeout(() => el.remove(), 300);
    }, 3000);
}

// ── Init ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('messageInput');

    document.getElementById('languageSelect')
        .addEventListener('change', e => {
            currentLang = e.target.value;
            const names = { english:'English', hindi:'हिंदी', gujarati:'ગુજરાતી' };
            toast(`Language: ${names[currentLang]}`, 'success');
        });

    input.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    input.addEventListener('input', e => {
        autoResize(e);
        updateCharCount(e.target.value.length);
    });

    checkHealth();
});

function updateCharCount(len) {
    const el = document.getElementById('charCount');
    if (!el) return;
    el.textContent = `${len}/2000`;
    el.className = 'char-count' + (len > 1800 ? ' limit' : len > 1400 ? ' warn' : '');
}

// ── Health check ──────────────────────────────────────
async function checkHealth() {
    const pill = document.getElementById('statusPill');
    const dot  = pill.querySelector('.status-dot');
    const txt  = document.getElementById('statusText');
    try {
        const r = await fetch(window.location.origin + '/health');
        const d = await r.json();
        if (d.status === 'healthy') {
            dot.className  = 'status-dot online';
            txt.textContent = 'Online';
        } else {
            throw new Error();
        }
    } catch {
        dot.className  = 'status-dot error';
        txt.textContent = 'Offline';
        toast('Cannot reach server. Make sure backend is running.', 'error');
    }
}

// ── Send message ──────────────────────────────────────
async function sendMessage() {
    if (isWaiting) return;
    const input = document.getElementById('messageInput');
    const text  = input.value.trim();
    if (!text) return;

    showChat();
    appendMsg(text, 'user');
    input.value = '';
    input.style.height = 'auto';

    setWaiting(true);

    try {
        const res  = await fetch(`${API}/chat`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ message: text, language: currentLang, history: chatHistory })
        });
        const data = await res.json();

        if (data.success) {
            appendMsg(data.response, 'bot', {
                sources:   data.sources,
                timestamp: data.timestamp,
                intent:    data.intent
            });
            chatHistory.push({ role:'user',      content: text });
            chatHistory.push({ role:'assistant', content: data.response });
            if (chatHistory.length > 20) chatHistory = chatHistory.slice(-20);
        } else {
            appendMsg('Sorry, I encountered an error. Please try again.', 'bot', { error: true });
        }
    } catch {
        appendMsg('Could not reach the server. Please check your connection.', 'bot', { error: true });
    } finally {
        setWaiting(false);
    }
}

// ── Chip / module shortcuts ───────────────────────────
function sendChipText(text) {
    document.getElementById('messageInput').value = text;
    sendMessage();
}

// keep old name for compatibility
function sendChip(el) { sendChipText(el.textContent); }
function askAbout(topic) { sendChipText(topic); }

// ── DOM helpers ───────────────────────────────────────
function showChat() {
    document.getElementById('welcomeScreen').style.display  = 'none';
    document.getElementById('chatMessages').style.display   = 'flex';
}

function clearChat() {
    chatHistory = [];
    document.getElementById('chatMessages').innerHTML = '';
    document.getElementById('chatMessages').style.display  = 'none';
    document.getElementById('welcomeScreen').style.display = 'flex';
}

function setWaiting(on) {
    isWaiting = on;
    document.getElementById('sendBtn').disabled = on;
    document.getElementById('typingIndicator').style.display = on ? 'flex' : 'none';
    if (!on) scrollBottom();
}

function autoResize(e) {
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px';
}

function scrollBottom() {
    const c = document.getElementById('chatMessages');
    c.scrollTop = c.scrollHeight;
}

// ── Append message ────────────────────────────────────
function appendMsg(text, sender, meta = {}) {
    const container = document.getElementById('chatMessages');

    const wrap = document.createElement('div');
    wrap.className = `msg ${sender}`;

    // Avatar
    const av = document.createElement('div');
    av.className = 'msg-avatar';
    av.innerHTML = sender === 'user'
        ? '<i class="fas fa-user"></i>'
        : '<i class="fas fa-seedling"></i>';

    // Body
    const body = document.createElement('div');
    body.className = 'msg-body';

    // Bubble
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.textContent = text;

    body.appendChild(bubble);

    // Meta row (bot only)
    if (sender === 'bot' && !meta.error) {
        const metaRow = document.createElement('div');
        metaRow.className = 'msg-meta';

        if (meta.timestamp) {
            const t = document.createElement('span');
            t.className = 'msg-time';
            t.innerHTML = `<i class="fas fa-clock"></i> ${new Date(meta.timestamp).toLocaleTimeString()}`;
            metaRow.appendChild(t);
        }

        if (meta.sources && meta.sources.length) {
            const srcs = document.createElement('div');
            srcs.className = 'msg-sources';
            meta.sources.forEach(s => {
                const tag = document.createElement('span');
                tag.className = 'src-tag';
                tag.textContent = s;
                srcs.appendChild(tag);
            });
            metaRow.appendChild(srcs);
        }

        if (metaRow.children.length) body.appendChild(metaRow);
    }

    wrap.appendChild(av);
    wrap.appendChild(body);
    container.appendChild(wrap);
    scrollBottom();
}

// ── Calculators ───────────────────────────────────────
function openCalculator(type) {
    const modal = document.getElementById('calcModal');
    const title = document.getElementById('modalTitle');
    const body  = document.getElementById('modalBody');

    if (type === 'milk') {
        title.innerHTML = '<i class="fas fa-tint"></i> Milk Production Calculator';
        body.innerHTML = `
        <div class="calc-form">
            <div class="form-row">
                <label>Daily Milk Production (liters)</label>
                <input type="number" id="c_milk" placeholder="e.g. 15" min="0" step="0.1">
            </div>
            <button class="calc-submit" onclick="calcMilk()">
                <i class="fas fa-calculator"></i> Calculate
            </button>
            <div id="milkOut"></div>
        </div>`;
    } else {
        title.innerHTML = '<i class="fas fa-rupee-sign"></i> Profit & Economics Calculator';
        body.innerHTML = `
        <div class="calc-form">
            <div class="form-row">
                <label>Daily Milk per Animal (liters)</label>
                <input type="number" id="c_pmilk" placeholder="e.g. 15" min="0" step="0.1">
            </div>
            <div class="form-row">
                <label>Selling Price per Liter (₹)</label>
                <input type="number" id="c_price" placeholder="e.g. 45" min="0" step="0.5">
            </div>
            <div class="form-row">
                <label>Daily Cost per Animal (₹)</label>
                <input type="number" id="c_cost" placeholder="e.g. 250" min="0">
            </div>
            <div class="form-row">
                <label>Number of Animals</label>
                <input type="number" id="c_animals" placeholder="e.g. 5" min="1" value="1">
            </div>
            <button class="calc-submit" onclick="calcProfit()">
                <i class="fas fa-calculator"></i> Calculate Profit
            </button>
            <div id="profitOut"></div>
        </div>`;
    }

    modal.classList.add('open');
}

function closeCalculator() {
    document.getElementById('calcModal').classList.remove('open');
}

function closeModal(e) {
    if (e.target === document.getElementById('calcModal')) closeCalculator();
}

async function calcMilk() {
    const daily = parseFloat(document.getElementById('c_milk').value);
    if (!daily || daily <= 0) { toast('Enter a valid milk quantity', 'warning'); return; }

    const monthly = daily * 30;
    const yearly  = daily * 300;

    document.getElementById('milkOut').innerHTML = `
    <div class="calc-result">
        <div class="result-header"><i class="fas fa-chart-bar"></i> Results</div>
        <div class="result-row"><span class="label">Daily</span><span class="value">${daily} L</span></div>
        <div class="result-row"><span class="label">Monthly (30 days)</span><span class="value">${monthly} L</span></div>
        <div class="result-row highlight"><span class="label">Yearly (300 days)</span><span class="value">${yearly} L</span></div>
        <div class="result-note"><i class="fas fa-info-circle"></i> Yearly accounts for dry period. Source: NDDB, ICAR</div>
    </div>`;
}

async function calcProfit() {
    const milk    = parseFloat(document.getElementById('c_pmilk').value);
    const price   = parseFloat(document.getElementById('c_price').value);
    const cost    = parseFloat(document.getElementById('c_cost').value);
    const animals = parseInt(document.getElementById('c_animals').value) || 1;

    if (!milk || !price || !cost) { toast('Please fill all fields', 'warning'); return; }

    try {
        const res  = await fetch(`${API}/calculate`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ type:'economics', daily_milk:milk, price_per_liter:price, daily_cost:cost, num_animals:animals })
        });
        const data = await res.json();

        if (data.success) {
            const r = data.result;
            const profitClass = r.monthly_profit >= 0 ? 'highlight' : 'negative';
            const fmt = n => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits:2 });

            document.getElementById('profitOut').innerHTML = `
            <div class="calc-result">
                <div class="result-header"><i class="fas fa-rupee-sign"></i> Economic Analysis</div>
                <div class="result-row"><span class="label">Animals</span><span class="value">${animals}</span></div>
                <div class="result-row"><span class="label">Monthly Milk</span><span class="value">${r.monthly_milk_liters} L</span></div>
                <div class="result-row"><span class="label">Monthly Income</span><span class="value">${fmt(r.monthly_income)}</span></div>
                <div class="result-row"><span class="label">Monthly Cost</span><span class="value">${fmt(r.monthly_cost)}</span></div>
                <div class="result-row ${profitClass}"><span class="label">Monthly Profit</span><span class="value">${fmt(r.monthly_profit)}</span></div>
                <div class="result-row"><span class="label">Per Animal Profit</span><span class="value">${fmt(r.profit_per_animal)}</span></div>
                <div class="result-row"><span class="label">Break-even Price</span><span class="value">₹${r.break_even_price.toFixed(2)}/L</span></div>
                <div class="result-note"><i class="fas fa-info-circle"></i> Based on 30-day month. Source: NDDB, NABARD</div>
            </div>`;
        }
    } catch {
        toast('Calculation error. Is the server running?', 'error');
    }
}

// ── Toast ─────────────────────────────────────────────
function toast(msg, type = 'info') {
    const icons = { success:'check-circle', error:'exclamation-circle', warning:'exclamation-triangle', info:'info-circle' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<i class="fas fa-${icons[type]}"></i> ${msg}`;
    document.body.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(10px)';
        el.style.transition = '0.3s';
        setTimeout(() => el.remove(), 300);
    }, 3000);
}
