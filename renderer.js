/* ─── ARK · renderer.js ──────────────────────────────── */
'use strict';

// ── State ─────────────────────────────────────────────
let session       = null;
let selectedFolder = null;
let analyseData   = null;
let selectedMonday = null;

/* ── Profile Selector ────────────────────────────────── */
class ProfileSelector {
  constructor() {
    this.screen   = document.getElementById('profile-selector-screen');
    this.grid     = document.getElementById('ps-profiles-grid');
    this.empty    = document.getElementById('ps-empty-state');
    this.badge    = document.getElementById('ps-offline-badge');
    this.btn      = document.getElementById('ps-connect-btn');
    this.selected = null;

    this.btn.addEventListener('click', () => {
      if (this.selected) this.confirm(this.selected);
    });
  }

  show() { this.screen.classList.add('active'); }
  hide() { this.screen.classList.remove('active'); }

  render(profiles, online) {
    this.grid.innerHTML = '';
    this.selected = null;
    this.btn.disabled = true;
    this.badge.hidden = online;

    if (!profiles || !profiles.length) {
      this.empty.hidden = false;
      return;
    }
    this.empty.hidden = true;

    profiles.forEach(p => {
      const card = document.createElement('div');
      card.className = 'ps-profile-card';
      card.setAttribute('role', 'listitem');
      const firstName = p.identity?.firstName || p.firstName || '';
      const lastName  = p.identity?.lastName  || p.lastName  || '';
      const avatar    = p.identity?.avatar    || p.avatar    || '';
      const initiales = (p.initiales || (firstName[0] || '') + (lastName[0] || '')).toUpperCase();
      const color = p.color || p.identity?.color || '#2563eb';
      card.innerHTML = avatar
        ? `<img class="ps-avatar" src="${avatar}" alt="${firstName}"
         onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
     <div class="ps-avatar-fallback" style="display:none;width:72px;height:72px;border-radius:50%;background:${color};align-items:center;justify-content:center;font-family:'Lato',sans-serif;font-size:14px;font-weight:900;color:white;">${initiales}</div>
     <span class="ps-name">${firstName}<br>${lastName}</span>`
        : `<div class="ps-avatar-fallback" style="display:flex;width:72px;height:72px;border-radius:50%;background:${color};align-items:center;justify-content:center;font-family:'Lato',sans-serif;font-size:14px;font-weight:900;color:white;">${initiales}</div>
     <span class="ps-name">${firstName}<br>${lastName}</span>`;
      card.addEventListener('click', () => {
        this.grid.querySelectorAll('.ps-profile-card')
            .forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        this.selected = p;
        this.btn.disabled = false;
      });
      this.grid.appendChild(card);
    });
  }

  confirm(profile) {
    const dur = document.querySelector('input[name="ps-duration"]:checked')?.value || '7days';
    window.electronAPI.spWriteSession(profile, dur).then(sess => {
      session = sess;
      this.hide();
      onSessionReady(sess, profile);
    });
  }
}

async function bootProfileSelector(forceSelect = false) {
  const { online, profiles, session: existingSession } = await window.electronAPI.spBoot();

  if (!forceSelect && existingSession && existingSession.profileId) {
    session = existingSession;
    const profileFromSession = {
      id: existingSession.profileId,
      identity: {
        firstName: existingSession.profileName?.split(' ')[0] || '',
        lastName:  existingSession.profileName?.split(' ').slice(1).join(' ') || '',
        avatar:    existingSession.profileAvatar || ''
      }
    };
    onSessionReady(existingSession, profileFromSession);
    return;
  }

  const ps = new ProfileSelector();
  ps.render(profiles, online);
  ps.show();
}

function onSessionReady(sess, profile) {
  session = sess;

  const identity = profile.identity || {};
  const avatarEl = document.getElementById('user-avatar');
  const nameEl   = document.getElementById('user-name');
  const wrapEl   = document.getElementById('user-avatar-wrap');

  const avatarUrl = identity.avatar || '';
  if (avatarUrl.startsWith('http')) {
    avatarEl.src = avatarUrl;
    wrapEl.style.display = 'flex';
  }
  if (identity.firstName) {
    nameEl.textContent = identity.firstName.toUpperCase();
  }

  document.getElementById('app-version').textContent = window.APP_VERSION || '';

  const shell = document.getElementById('app-shell');
  shell.style.opacity = '0';
  shell.style.display = 'flex';
  requestAnimationFrame(() => {
    shell.style.transition = 'opacity 0.4s ease';
    shell.style.opacity = '1';
  });

  loadMondayProjects();
}

window.changeProfile = () => bootProfileSelector(true);

// ── Splash ────────────────────────────────────────────
function drawDotGrid() {
  const canvas = document.getElementById('dot-grid');
  const W = window.innerWidth, H = window.innerHeight;
  canvas.width = W; canvas.height = H;
  canvas.style.zIndex = '1';
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  const sp = 28;
  for (let x = sp; x < W; x += sp)
    for (let y = sp; y < H; y += sp) {
      ctx.beginPath(); ctx.arc(x, y, 0.8, 0, Math.PI * 2); ctx.fill();
    }
}

function runSplash(onComplete) {
  drawDotGrid();
  const dg = document.getElementById('dot-grid');
  const rs = document.getElementById('ring-svg');
  const rd = document.getElementById('ring-draw');
  const pe = document.getElementById('patch-el');
  const ve = document.getElementById('ver-el');
  const fe = document.getElementById('flash-el');

  ve.textContent = window.APP_VERSION || '';

  [dg, rs, pe, ve, fe].forEach(el => {
    el.style.transition = 'none'; el.style.opacity = '0';
  });
  rd.style.transition = 'none'; rd.style.strokeDashoffset = '722';
  pe.style.transform = 'scale(0.88) rotate(5deg)';
  void dg.offsetHeight;

  const t = (fn, ms) => setTimeout(fn, ms);
  t(() => { dg.style.transition = 'opacity 0.7s'; dg.style.opacity = '1'; }, 180);
  t(() => { rs.style.transition = 'opacity 0.3s'; rs.style.opacity = '1'; }, 350);
  t(() => { rd.style.transition = 'stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)'; rd.style.strokeDashoffset = '0'; }, 410);
  t(() => { pe.style.transition = 'opacity 1.8s cubic-bezier(0.16,1,0.3,1), transform 2.5s cubic-bezier(0.16,1,0.3,1)'; pe.style.opacity = '1'; pe.style.transform = 'scale(1) rotate(0deg)'; }, 550);
  t(() => { ve.style.transition = 'opacity 0.5s'; ve.style.opacity = '1'; }, 1650);
  t(() => { fe.style.transition = 'opacity 0.22s ease-in'; fe.style.opacity = '1'; }, 4000);
  t(() => { fe.style.transition = 'opacity 0.5s ease-out'; fe.style.opacity = '0'; if (onComplete) onComplete(); }, 4230);
}

// ── Monday ────────────────────────────────────────────
async function loadMondayProjects() {
  if (!session || !session.apiKeys || !session.apiKeys.monday) return;
  const apiKey = session.apiKeys.monday;
  try {
    const projects = await window.electronAPI.mondayGetProjects(apiKey);
    renderMondayList(projects);
  } catch (e) {
    console.warn('Monday indisponible', e);
  }
}

function renderMondayList(projects) {
  const container = document.getElementById('monday-list');
  container.innerHTML = '';
  if (!projects || !projects.length) {
    container.innerHTML = '<p style="font-size:12px;color:var(--text-muted)">Aucun projet en statut 8-Prog/Livré.</p>';
    document.getElementById('section-monday').style.display = 'flex';
    return;
  }
  projects.forEach(p => {
    const el = document.createElement('div');
    el.className = 'monday-item';
    el.dataset.id = p.id;
    el.innerHTML = `<span class="monday-item-name">${p.name}</span>`;
    el.addEventListener('click', () => {
      document.querySelectorAll('.monday-item').forEach(i => i.classList.remove('selected'));
      el.classList.add('selected');
      selectedMonday = p;
    });
    container.appendChild(el);
  });
  document.getElementById('section-monday').style.display = 'flex';
}

// ── Drop zone ─────────────────────────────────────────
function initDropZone() {
  const zone = document.getElementById('drop-zone');

  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', async (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length) {
      const folderPath = window.electronAPI.getPathForFile(files[0]);
      if (folderPath) await selectFolder(folderPath);
    }
  });

  document.getElementById('btn-pick').addEventListener('click', async () => {
    const folderPath = await window.electronAPI.pickFolder();
    if (folderPath) await selectFolder(folderPath);
  });
}

async function selectFolder(folderPath) {
  selectedFolder = folderPath;
  document.getElementById('drop-zone').style.display = 'none';

  document.getElementById('folder-info').textContent = folderPath;
  document.getElementById('analyse-result').innerHTML = '<p style="font-size:12px;color:var(--text-muted)">Analyse en cours…</p>';
  document.getElementById('section-analyse').style.display = 'flex';

  try {
    analyseData = await window.electronAPI.analyseFolder(folderPath);
    renderAnalyse(analyseData);
    document.getElementById('section-options').style.display = 'flex';
    document.getElementById('section-cta').style.display = 'block';
  } catch (e) {
    document.getElementById('analyse-result').innerHTML = `<p style="color:var(--danger);font-size:12px;">Erreur d'analyse : ${e.message}</p>`;
  }
}

function renderAnalyse(data) {
  const container = document.getElementById('analyse-result');
  container.innerHTML = `
    <div class="analyse-row"><span>Taille totale</span><span>${formatSize(data.totalSize)}</span></div>
    <div class="analyse-row"><span>Fichiers vidéo &gt; 200 Mo</span><span>${data.videosToCompress.length} fichier(s)</span></div>
    <div class="analyse-row"><span>Taille vidéos à compresser</span><span>${formatSize(data.videoSize)}</span></div>
    <div class="analyse-row"><span>Autres fichiers</span><span>${data.otherFiles} fichier(s)</span></div>
  `;
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' Ko';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' Mo';
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' Go';
}

// ── Reset ─────────────────────────────────────────────
function resetApp() {
  selectedFolder = null; analyseData = null; selectedMonday = null;
  document.getElementById('drop-zone').style.display = 'block';
  ['section-analyse', 'section-monday', 'section-options', 'section-cta', 'section-progress', 'section-done'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  document.querySelectorAll('.monday-item').forEach(i => i.classList.remove('selected'));
  document.querySelector('input[name="dest-mode"][value="replace"]').checked = true;
}

// ── Archivage ─────────────────────────────────────────
async function startArchive() {
  const destMode = document.querySelector('input[name="dest-mode"]:checked').value;

  document.getElementById('section-cta').style.display = 'none';
  document.getElementById('section-options').style.display = 'none';
  document.getElementById('section-progress').style.display = 'flex';

  window.electronAPI.onProgress((data) => {
    document.getElementById('progress-fill').style.width = (data.percent || 0) + '%';
    document.getElementById('progress-label').textContent = data.label || '';
  });

  const apiKey = session?.apiKeys?.monday || null;

  try {
    const result = await window.electronAPI.startArchive({
      folderPath: selectedFolder,
      videosToCompress: analyseData.videosToCompress,
      destMode,
      mondayItemId: selectedMonday?.id || null,
      apiKey
    });

    if (selectedMonday && apiKey) {
      await window.electronAPI.mondaySetArchive({ apiKey, itemId: selectedMonday.id });
    }

    document.getElementById('section-progress').style.display = 'none';
    document.getElementById('done-info').textContent = result.message || 'Archivage terminé avec succès.';
    document.getElementById('section-done').style.display = 'flex';

  } catch (e) {
    document.getElementById('progress-label').textContent = '❌ Erreur : ' + e.message;
  }
}

// ── Init ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  runSplash(async () => {
    document.getElementById('splash').style.display = 'none';
    await bootProfileSelector();
  });

  initDropZone();

  document.getElementById('btn-reset').addEventListener('click', resetApp);
  document.getElementById('btn-archive').addEventListener('click', startArchive);
  document.getElementById('btn-new').addEventListener('click', resetApp);

  const changeBtn = document.getElementById('params-change-profile');
  if (changeBtn) changeBtn.addEventListener('click', () => window.changeProfile());
});
