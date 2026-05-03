// ── UTILITAIRES ──────────────────────────────────────────
function log(msg, type = 'info') {
    const c = document.getElementById('console');
    if (!c) return;
    const now = new Date();
    const t = [now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2,'0')).join(':');
    const s = document.createElement('span');
    s.className = `log ${type}`;
    s.innerHTML = `<br><span class="log-t">[${t}]</span>${msg}`;
    c.appendChild(s);
    c.scrollTop = c.scrollHeight;
}

function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = `toast ${type} show`;
    setTimeout(() => t.className = 'toast', 3200);
}

function showTab(name) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById('tab-' + name)?.classList.add('active');
    document.getElementById('nav-' + name)?.classList.add('active');
    if (name === 'mods') refreshModsList();
}

// ── BARRE DE PROGRESSION (lancement) ─────────────────────
function setProgress(pct, label, sub) {
    const wrap = document.getElementById('progress-wrap');
    wrap.classList.remove('hidden');
    document.getElementById('progress-fill').style.width = pct + '%';
    document.getElementById('prog-label').textContent = label;
    document.getElementById('prog-pct').textContent   = pct + '%';
    if (sub !== undefined) document.getElementById('prog-sub').textContent = sub;
}

function resetProgress() {
    document.getElementById('progress-wrap').classList.add('hidden');
    document.getElementById('progress-fill').style.width = '0%';
    document.getElementById('prog-label').textContent = '';
    document.getElementById('prog-pct').textContent   = '';
    document.getElementById('prog-sub').textContent   = '';
}

// ── BARRE DE PROGRESSION (sync mods onglet Mods) ─────────
function setSyncProgress(pct, label, sub) {
    const wrap = document.getElementById('sync-prog-wrap');
    wrap.classList.add('show');
    document.getElementById('sync-prog-fill').style.width = pct + '%';
    document.getElementById('sync-prog-label').textContent = label;
    document.getElementById('sync-prog-pct').textContent   = pct + '%';
    if (sub !== undefined) document.getElementById('sync-prog-sub').textContent = sub;
}

function hideSyncProgress() {
    setTimeout(() => document.getElementById('sync-prog-wrap')?.classList.remove('show'), 1500);
}

// ── ÉCOUTEUR PROGRESSION ─────────────────────────────────
function listenProgress(isLaunch, onDone) {
    window.launcher.offSyncProgress();
    window.launcher.onSyncProgress((data) => {
        const pct = data.pct ?? 0;
        const msg = data.message ?? '';
        const sub = data.filename ?? '';

        if (isLaunch) {
            setProgress(pct, msg, sub);
            
            // Mise à jour interactive du bouton pendant le lancement[cite: 1]
            const btn = document.getElementById('launch-btn');
            if (btn) {
                if (data.type === 'downloading') btn.textContent = `📥 TÉLÉCHARGEMENT... ${pct}%`;
                else if (data.type === 'status') btn.textContent = `⚙️ ${msg.toUpperCase()}`;
            }
            
            log(msg, data.type === 'error' ? 'error' : data.type === 'done' ? 'success' : 'info');
        } else {
            setSyncProgress(pct, msg, sub);
        }

        if (data.type === 'done' || data.type === 'error') {
            window.launcher.offSyncProgress();
            if (isLaunch) setTimeout(resetProgress, 2000);
            else hideSyncProgress();
            if (onDone) onDone(data);
        }
    });
}

// ── INTERACTIVITÉ DU SERVEUR ─────────────────────────────
async function updateServerStatus() {
    const btn = document.getElementById('launch-btn');
    const dot = document.getElementById('tb-dot');
    if (!btn) return;

    const status = await window.launcher.getServerStatus();[cite: 1]
    
    if (status.online) {
        // Optionnel: On peut afficher le nombre de joueurs sur le bouton[cite: 1]
        // btn.textContent = `⚡ COMMENCER L'AVENTURE (${status.players}/${status.maxPlayers})`;
        if (dot) dot.className = 'titlebar-dot online';
    } else {
        if (dot) dot.className = 'titlebar-dot offline';
        log('Le serveur semble hors ligne.', 'warn');
    }
}

// ── PSEUDO & HISTORIQUE ───────────────────────────────────
let pseudoHistory = [];

function renderHistory() {
    const input = document.getElementById('username');
    const dd    = document.getElementById('history-dropdown');
    const val   = input.value.toLowerCase();
    const filtered = pseudoHistory.filter(h => h.toLowerCase().includes(val) && h !== input.value);
    if (filtered.length === 0) { dd.classList.remove('open'); return; }
    dd.innerHTML = filtered.map(h =>
        `<div class="history-item" data-name="${h}">${h}</div>`
    ).join('');
    dd.querySelectorAll('.history-item').forEach(el => {
        el.addEventListener('click', () => {
            input.value = el.dataset.name;
            dd.classList.remove('open');
            saveProfileNow();
        });
    });
    dd.classList.add('open');
}

function saveProfileNow() {
    const username = document.getElementById('username').value.trim();
    const ram      = document.getElementById('ram-slider').value;
    window.launcher.saveProfile({ username, ram }).then(updated => {
        pseudoHistory = updated.history || [];
    });
}

// ── RAM SLIDER ────────────────────────────────────────────
function initRamSlider(value) {
    const slider  = document.getElementById('ram-slider');
    const display = document.getElementById('ram-display');
    slider.value  = value;
    function update() {
        const v = parseInt(slider.value);
        display.textContent = v + ' Go';
        const pct = ((v - 2) / (16 - 2)) * 100;
        slider.style.setProperty('--pct', pct + '%');
    }
    update();
    slider.addEventListener('input', () => { update(); saveProfileNow(); });
}

// ── CHECKS SYSTÈME ────────────────────────────────────────
async function runChecks() {
    const java = await window.launcher.checkJava();
    document.getElementById('dot-java').className  = 's-dot ' + (java.found ? 'ok' : 'fail');
    document.getElementById('detail-java').textContent = java.found ? 'Java ' + java.version : 'Non trouvé';

    const mc = await window.launcher.checkMinecraft();
    document.getElementById('dot-mc').className  = 's-dot ' + (mc.installed ? 'ok' : 'fail');
    document.getElementById('detail-mc').textContent = mc.installed ? 'Détecté' : 'Absent';

    const mods = await window.launcher.checkMods();
    const count = mods.mods?.length || 0;
    const dotM  = document.getElementById('dot-mods-check');
    const detM  = document.getElementById('detail-mods-check');
    if (count > 0) {
        dotM.className      = 's-dot ok';
        detM.textContent    = count + ' mod' + (count > 1 ? 's' : '') + ' installé' + (count > 1 ? 's' : '');
    } else {
        dotM.className      = 's-dot warn';
        detM.textContent    = 'Aucun mod — sync requise';
    }

    const ok = java.found && mc.installed;
    document.getElementById('tb-status').textContent = ok ? 'Système OK' : 'Erreur système';
    // Le point de la barre de titre est géré par updateServerStatus pour refléter le serveur[cite: 1]
}

// ── LISTE DES MODS (onglet Mods) ─────────────────────────
async function refreshModsList() {
    const res  = await window.launcher.checkMods();
    const list = document.getElementById('mods-list');
    if (!list) return;
    if (!res.mods || res.mods.length === 0) {
        list.innerHTML = '<div style="font-size:12px;color:var(--muted);padding:6px 0;">Aucun mod installé.</div>';
        return;
    }
    list.innerHTML = '';
    res.mods.forEach(m => {
        const kb  = m.size ? (m.size / 1024).toFixed(0) + ' KB' : '';
        const row = document.createElement('div');
        row.className = 'mod-row';
        row.innerHTML = `<span>⚙</span><span class="mod-name" title="${m.name}">${m.name}</span><span class="mod-size">${kb}</span><span class="mod-tag">Installé</span>`;
        list.appendChild(row);
    });
}

// ── SYNCHRONISATION MODS ─────────────────────────────────
async function syncMods() {
    const btn = document.getElementById('sync-btn');
    btn.disabled    = true;
    btn.textContent = '⏳ Synchronisation...';

    listenProgress(false, async (result) => {
        btn.disabled    = false;
        btn.textContent = '⬇ SYNCHRONISER LES MODS';
        if (result.type === 'done') {
            showToast('✅ Mods à jour !', 'success');
            await refreshModsList();
            await runChecks();
        } else {
            showToast('❌ Erreur : ' + result.message, 'error');
        }
    });

    await window.launcher.syncMods();
}

// ── LANCEMENT ─────────────────────────────────────────────
async function launchGame() {
    const username = document.getElementById('username').value.trim();
    const ram      = document.getElementById('ram-slider').value;
    const btn      = document.getElementById('launch-btn');

    if (!username) { showToast('❌ Entre ton pseudo !', 'error'); return; }
    
    btn.disabled    = true;
    btn.textContent = '⏳ PRÉPARATION...';[cite: 1]

    listenProgress(true, (result) => {
        if (result.type === 'done') {
            btn.disabled = false;
            btn.textContent = '⚡ LANCER LE JEU';[cite: 1]
            showToast('🎮 Minecraft lancé !', 'success');
        } else if (result.type === 'error') {
            btn.disabled = false;
            btn.textContent = '⚡ LANCER LE JEU';[cite: 1]
            showToast('❌ ' + result.message, 'error');
        }
    });

    const res = await window.launcher.launchGame({ username, ram });
    if (!res.success) {
        btn.disabled = false;
        btn.textContent = '⚡ LANCER LE JEU';
        resetProgress();
    }
}

// ── INIT ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    // Fenêtre
    document.getElementById('btn-minimize')?.addEventListener('click', () => window.launcher.minimize());
    document.getElementById('btn-close')?.addEventListener('click',   () => window.launcher.close());

    // Navigation
    document.getElementById('nav-play')?.addEventListener('click',     () => showTab('play'));
    document.getElementById('nav-mods')?.addEventListener('click',     () => showTab('mods'));
    document.getElementById('nav-settings')?.addEventListener('click', () => showTab('settings'));

    // Actions
    document.getElementById('launch-btn')?.addEventListener('click',  launchGame);
    document.getElementById('sync-btn')?.addEventListener('click',    syncMods);
    document.getElementById('recheck-btn')?.addEventListener('click', runChecks);
    document.getElementById('open-mods-btn')?.addEventListener('click',  () => window.launcher.openModsFolder());

    // IP serveur
    const cfg = await window.launcher.getConfig();
    const ip  = cfg.serverIP + ':' + cfg.serverPort;
    const sd  = document.getElementById('server-display');
    if (sd) sd.textContent = ip;

    // Profil sauvegardé
    const profile = await window.launcher.loadProfile();
    pseudoHistory = profile.history || [];
    if (profile.username) document.getElementById('username').value = profile.username;
    initRamSlider(profile.ram || '4');

    // Vérifications et Statut Serveur[cite: 1]
    await runChecks();
    await updateServerStatus();
    setInterval(updateServerStatus, 60000); // Mise à jour auto toutes les minutes[cite: 1]
    
    refreshModsList();
});