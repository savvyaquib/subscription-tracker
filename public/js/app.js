/* ============================================================
   SUBTRACK — Frontend App  (matches v3 HTML/CSS)
   ============================================================ */

// ── STATE ─────────────────────────────────────────────────────
const S = {
  token: localStorage.getItem('st_tok'),
  user:  JSON.parse(localStorage.getItem('st_usr') || 'null'),
  subs:  [],
  fStat: 'all',
  fCat:  '',
  page:  'subscriptions',
};

// ── CONSTANTS ─────────────────────────────────────────────────
const CAT_ICO = { sports:'⚽', news:'📰', entertainment:'🎬', lifestyle:'✨', technology:'💻', finance:'💰', politics:'🏛️', other:'📦' };
const CUR_SYM = { USD:'$', EUR:'€', GBP:'£' };
const FREQ_MO = { daily:30, weekly:4.33, monthly:1, yearly:1/12 };
const esc = s => { const d = document.createElement('div'); d.appendChild(document.createTextNode(String(s||''))); return d.innerHTML; };

// ── BOOT ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (S.token && S.user) bootDash();
  else bootAuth();
  // Close overlays on backdrop click
  document.querySelectorAll('.overlay').forEach(o =>
    o.addEventListener('click', e => { if (e.target === o) closeModal(o.id); })
  );
  // Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.querySelectorAll('.overlay.open').forEach(o => closeModal(o.id));
  });
});

// ── AUTH VIEWS ────────────────────────────────────────────────
function bootAuth() {
  document.getElementById('auth-view').classList.add('active');
  document.getElementById('dashboard-view').classList.remove('active');
}
function bootDash() {
  document.getElementById('auth-view').classList.remove('active');
  document.getElementById('dashboard-view').classList.add('active');
  const nm = S.user?.name || 'User';
  const av = nm.charAt(0).toUpperCase();
  setText('u-nm', nm); setText('u-av', av);
  setText('prof-av', av); setText('prof-name', nm);
  setText('prof-email', S.user?.email || '');
  q('#p-name').value  = nm;
  q('#p-email').value = S.user?.email || '';
  goto('subscriptions');
  loadSubs();
}

// ── AUTH TABS ─────────────────────────────────────────────────
function switchTab(tab) {
  document.querySelectorAll('.auth-tab').forEach((t,i) => t.classList.toggle('active', (i===0 && tab==='signin') || (i===1 && tab==='signup')));
  q('#signin-form').style.display = tab === 'signin' ? 'flex' : 'none';
  q('#signup-form').style.display = tab === 'signup' ? 'flex' : 'none';
  clearErrs();
}

// ── SIGN IN ───────────────────────────────────────────────────
async function handleSignIn(e) {
  e.preventDefault();
  loading('si-spin','si-txt','Signing in…');
  clearErrs();
  try {
    const r = await api('/api/v1/auth/sign-in','POST',{ email: q('#si-email').value, password: q('#si-pass').value }, false);
    saveAuth(r.data.token, r.data.user);
    bootDash();
    toast(`Welcome back, ${r.data.user.name.split(' ')[0]}! 👋`, 'ok');
  } catch(err) { showErr('si-err', err.message); }
  finally { loaded('si-spin','si-txt','Sign In'); }
}

// ── SIGN UP ───────────────────────────────────────────────────
async function handleSignUp(e) {
  e.preventDefault();
  loading('su-spin','su-txt','Creating account…');
  clearErrs();
  try {
    const r = await api('/api/v1/auth/sign-up','POST',{ name: q('#su-name').value, email: q('#su-email').value, password: q('#su-pass').value }, false);
    saveAuth(r.data.token, r.data.user);
    bootDash();
    toast('Account created! Let\'s go 🚀', 'ok');
  } catch(err) { showErr('su-err', err.message); }
  finally { loaded('su-spin','su-txt','Create Account'); }
}

// ── SIGN OUT ──────────────────────────────────────────────────
async function handleSignOut() {
  try { await api('/api/v1/auth/sign-out','POST'); } catch(_) {}
  localStorage.removeItem('st_tok'); localStorage.removeItem('st_usr');
  S.token = null; S.user = null; S.subs = [];
  bootAuth();
  toast('Signed out', 'inf');
}

function saveAuth(tok, usr) {
  S.token = tok; S.user = usr;
  localStorage.setItem('st_tok', tok);
  localStorage.setItem('st_usr', JSON.stringify(usr));
}

// ── NAVIGATION ────────────────────────────────────────────────
function goto(page) {
  S.page = page;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tb-link').forEach(l => l.classList.toggle('active', l.dataset.p === page));
  document.querySelectorAll('.mob-btn[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === page));
  const pg = q(`#pg-${page}`);
  if (pg) pg.classList.add('active');
  if (page === 'analytics') renderAnalytics();
}

// ── API ───────────────────────────────────────────────────────
async function api(url, method='GET', body=null, auth=true) {
  const h = { 'Content-Type': 'application/json' };
  if (auth && S.token) h['Authorization'] = `Bearer ${S.token}`;
  const opts = { method, headers: h };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth) { handleSignOut(); return; }
    throw new Error(data.message || `Error ${res.status}`);
  }
  return data;
}

// ── LOAD SUBSCRIPTIONS ────────────────────────────────────────
async function loadSubs() {
  q('#sub-grid').innerHTML = `<div class="loading-row"><div class="dots"><span></span><span></span><span></span></div></div>`;
  try {
    const uid = S.user?._id || S.user?.id;
    const r = await api(`/api/v1/subscriptions/user/${uid}`);
    S.subs = r.data || [];
    renderSubs();
    renderStats();
    if (S.page === 'analytics') renderAnalytics();
  } catch(err) {
    q('#sub-grid').innerHTML = `<div class="empty"><div class="empty-ico">⚠️</div><div class="empty-title">Failed to load</div><div class="empty-text">${esc(err.message)}</div></div>`;
  }
}

// ── RENDER SUBSCRIPTIONS ──────────────────────────────────────
function renderSubs() {
  let list = S.subs;
  if (S.fStat !== 'all') list = list.filter(s => s.status === S.fStat);
  if (S.fCat)            list = list.filter(s => s.category === S.fCat);
  setText('sub-count', list.length);

  if (!list.length) {
    const isEmpty = !S.subs.length;
    q('#sub-grid').innerHTML = `<div class="empty">
      <div class="empty-ico">${isEmpty?'📭':'🔍'}</div>
      <div class="empty-title">${isEmpty?'No subscriptions yet':'No results'}</div>
      <div class="empty-text">${isEmpty?'Click <strong>+ Add Subscription</strong> to get started.':'Try a different filter.'}</div>
    </div>`;
    return;
  }

  q('#sub-grid').innerHTML = list.map((s, i) => {
    const sym = CUR_SYM[s.currency] || '$';
    const ico = CAT_ICO[s.category] || '📦';
    const renewal = s.renewalDate ? new Date(s.renewalDate).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '—';
    const start   = s.startDate   ? new Date(s.startDate).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '—';
    const dLeft   = s.renewalDate ? Math.ceil((new Date(s.renewalDate)-new Date())/86400000) : null;
    const bCls    = `b-${s.status}`;
    return `<div class="sub-card" style="animation-delay:${i*.04}s" onclick="openDetail('${s._id}')">
      <div class="sc-top">
        <div class="sc-left">
          <div class="sc-icon">${ico}</div>
          <div>
            <div class="sc-name">${esc(s.name)}</div>
            <div class="sc-cat">${s.category}</div>
          </div>
        </div>
        <span class="badge ${bCls}">${s.status}</span>
      </div>
      <div class="sc-price">
        <span class="sc-cur">${sym}</span>
        <span class="sc-amt">${Number(s.price).toFixed(2)}</span>
        <span class="sc-freq"> / ${s.frequency}</span>
      </div>
      <div class="sc-meta">
        <div class="sc-row"><span class="sc-key">Started</span><span class="sc-val">${start}</span></div>
        <div class="sc-row"><span class="sc-key">Renewal</span><span class="sc-val">${renewal}${s.status==='active'&&dLeft>0?` <span class="sc-soon">🔔 ${dLeft}d</span>`:''}</span></div>
        <div class="sc-row"><span class="sc-key">Payment</span><span class="sc-val">${esc(s.paymentMethod)}</span></div>
      </div>
    </div>`;
  }).join('');
}

// ── RENDER HERO STATS ─────────────────────────────────────────
function renderStats() {
  const active  = S.subs.filter(s => s.status === 'active');
  const monthly = active.reduce((sum,s) => sum + s.price*(FREQ_MO[s.frequency]||1), 0);
  setText('s-total',   S.subs.length);
  setText('s-active',  active.length);
  setText('s-monthly', '$'+monthly.toFixed(0));
  setText('s-yearly',  '$'+(monthly*12).toFixed(0));
}

// ── FILTERS ───────────────────────────────────────────────────
function setF(stat, btn) {
  S.fStat = stat; S.fCat = '';
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('on'));
  btn.classList.add('on');
  renderSubs();
}
function setCat(cat, btn) {
  if (S.fCat === cat) { S.fCat = ''; btn.classList.remove('on'); }
  else {
    S.fCat = cat; S.fStat = 'all';
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('on'));
    q('[data-f="all"]').classList.add('on');
    btn.classList.add('on');
  }
  renderSubs();
}

// ── ADD SUBSCRIPTION ──────────────────────────────────────────
function openAdd() {
  q('#add-form').reset();
  const today = new Date().toISOString().split('T')[0];
  q('#a-date').value = today;
  q('#a-date').max   = today;
  q('#a-err').classList.remove('show');
  openModal('add-overlay');
}

async function handleAdd(e) {
  e.preventDefault();
  loading('a-spin','a-txt','Adding…');
  q('#a-err').classList.remove('show');
  try {
    await api('/api/v1/subscriptions','POST',{
      name:          q('#a-name').value,
      price:         parseFloat(q('#a-price').value),
      currency:      q('#a-cur').value,
      frequency:     q('#a-freq').value,
      category:      q('#a-cat').value,
      paymentMethod: q('#a-pay').value,
      startDate:     q('#a-date').value,
    });
    closeModal('add-overlay');
    toast(`${q('#a-name').value} added! 🎉`, 'ok');
    await loadSubs();
  } catch(err) { showErr('a-err', err.message); }
  finally { loaded('a-spin','a-txt','Add Subscription'); }
}

// ── DETAIL MODAL ──────────────────────────────────────────────
function openDetail(id) {
  const s = S.subs.find(x => x._id === id);
  if (!s) return;
  const sym  = CUR_SYM[s.currency] || '$';
  const ico  = CAT_ICO[s.category] || '📦';
  const mo   = s.price * (FREQ_MO[s.frequency] || 1);
  const ren  = s.renewalDate ? new Date(s.renewalDate).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}) : 'N/A';
  const sta  = s.startDate   ? new Date(s.startDate).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})   : 'N/A';
  const dL   = s.renewalDate ? Math.ceil((new Date(s.renewalDate)-new Date())/86400000) : null;
  const canC = s.status === 'active';

  setText('det-ico', ico);
  setText('det-title', s.name);
  q('#det-body').innerHTML = `
    <div class="dblock">
      <div class="dblock-lbl">Billing Amount</div>
      <div class="dblock-amt">${sym}${Number(s.price).toFixed(2)}<span class="dblock-freq"> / ${s.frequency}</span></div>
      <div class="dblock-eq">≈ ${sym}${mo.toFixed(2)}/mo · ${sym}${(mo*12).toFixed(2)}/yr</div>
    </div>
    ${canC && dL && dL>0 ? `<div class="renew-banner">🔔 Renews in ${dL} day${dL!==1?'s':''} — ${ren}</div>` : ''}
    <div class="dgrid">
      <div class="ditem"><div class="ditem-lbl">Status</div><div class="ditem-val"><span class="badge b-${s.status}">${s.status}</span></div></div>
      <div class="ditem"><div class="ditem-lbl">Category</div><div class="ditem-val">${ico} ${s.category}</div></div>
      <div class="ditem"><div class="ditem-lbl">Started</div><div class="ditem-val">${sta}</div></div>
      <div class="ditem"><div class="ditem-lbl">Currency</div><div class="ditem-val">${s.currency}</div></div>
      <div class="ditem"><div class="ditem-lbl">Payment</div><div class="ditem-val">${esc(s.paymentMethod)}</div></div>
      <div class="ditem"><div class="ditem-lbl">Next Renewal</div><div class="ditem-val">${ren}</div></div>
    </div>
    <div class="dactions">
      ${canC?`<button class="btn btn-outline" onclick="doCancel('${s._id}')">Cancel Sub</button>`:''}
      <button class="btn btn-danger" onclick="doDelete('${s._id}')">Delete</button>
      <button class="btn btn-ghost"  onclick="closeModal('det-overlay')">Close</button>
    </div>`;
  openModal('det-overlay');
}

async function doCancel(id) {
  if (!confirm('Cancel this subscription?')) return;
  try { await api(`/api/v1/subscriptions/${id}/cancel`, 'PUT'); closeModal('det-overlay'); toast('Subscription cancelled','inf'); await loadSubs(); }
  catch(e) { toast(e.message,'err'); }
}
async function doDelete(id) {
  if (!confirm('Permanently delete this subscription?')) return;
  try { await api(`/api/v1/subscriptions/${id}`, 'DELETE'); closeModal('det-overlay'); toast('Subscription deleted','inf'); await loadSubs(); }
  catch(e) { toast(e.message,'err'); }
}

// ── UPDATE PROFILE ────────────────────────────────────────────
async function handleProfileUpdate(e) {
  e.preventDefault();
  loading('p-spin','p-txt','Saving…');
  try {
    const uid = S.user?._id || S.user?.id;
    const r = await api(`/api/v1/users/${uid}`, 'PUT', { name: q('#p-name').value, email: q('#p-email').value });
    S.user = { ...S.user, ...r.data };
    localStorage.setItem('st_usr', JSON.stringify(S.user));
    const nm = S.user.name; const av = nm.charAt(0).toUpperCase();
    setText('u-nm',nm); setText('u-av',av);
    setText('prof-av',av); setText('prof-name',nm); setText('prof-email',S.user.email);
    toast('Profile updated ✓', 'ok');
  } catch(e) { toast(e.message,'err'); }
  finally { loaded('p-spin','p-txt','Save Changes'); }
}

// ── ANALYTICS ─────────────────────────────────────────────────
function renderAnalytics() {
  const all      = S.subs;
  const active   = all.filter(s => s.status==='active');
  const cancelled= all.filter(s => s.status==='cancelled');
  const expired  = all.filter(s => s.status==='expired');
  const monthly  = active.reduce((sum,s)=>sum+s.price*(FREQ_MO[s.frequency]||1), 0);

  setText('a-total',     all.length);
  setText('a-active',    active.length);
  setText('a-monthly',   '$'+monthly.toFixed(2));
  setText('a-yearly',    '$'+(monthly*12).toFixed(2));
  setText('a-cancelled', cancelled.length);
  setText('a-expired',   expired.length);

  // Category bars
  const catMap = {};
  active.forEach(s => { const m = s.price*(FREQ_MO[s.frequency]||1); catMap[s.category]=(catMap[s.category]||0)+m; });
  const maxV = Math.max(...Object.values(catMap), 1);
  const catEl = q('#cat-bars');
  if (!Object.keys(catMap).length) {
    catEl.innerHTML = `<div style="font-size:12px;color:var(--text-dim);padding:16px 0">No active subscriptions</div>`;
  } else {
    catEl.innerHTML = Object.entries(catMap).sort((a,b)=>b[1]-a[1]).map(([cat,val])=>`
      <div class="cat-row">
        <div class="cat-label">${CAT_ICO[cat]||''} ${cat}</div>
        <div class="cat-track"><div class="cat-fill" style="width:${(val/maxV*100).toFixed(1)}%"></div></div>
        <div class="cat-amt">$${val.toFixed(0)}/mo</div>
      </div>`).join('');
  }

  // Upcoming renewals
  const upcoming = active
    .filter(s=>s.renewalDate)
    .map(s=>({...s, dl:Math.ceil((new Date(s.renewalDate)-new Date())/86400000)}))
    .filter(s=>s.dl>0)
    .sort((a,b)=>a.dl-b.dl)
    .slice(0,8);

  const upEl = q('#up-list');
  if (!upcoming.length) {
    upEl.innerHTML = `<div style="padding:16px 20px;font-size:12px;color:var(--text-dim)">No upcoming renewals</div>`;
  } else {
    upEl.innerHTML = upcoming.map(s=>`
      <div class="upitem">
        <div class="up-ico">${CAT_ICO[s.category]||'📦'}</div>
        <div class="up-name">${esc(s.name)}</div>
        <div class="up-date">${new Date(s.renewalDate).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</div>
        <div class="up-days">${s.dl}d</div>
      </div>`).join('');
  }
}

// ── MODAL HELPERS ─────────────────────────────────────────────
function openModal(id)  { q(`#${id}`).classList.add('open');    document.body.style.overflow='hidden'; }
function closeModal(id) { q(`#${id}`).classList.remove('open'); document.body.style.overflow=''; }

// ── DOM HELPERS ───────────────────────────────────────────────
const q       = sel => document.querySelector(sel);
const setText = (id, t) => { const el = document.getElementById(id); if(el) el.textContent = t; };
const showErr = (id, msg) => { const el = q(`#${id}`); if(el){ el.textContent=msg; el.classList.add('show'); } };
const clearErrs = () => document.querySelectorAll('.err').forEach(e=>{ e.classList.remove('show'); e.textContent=''; });

function loading(spinId, txtId, txt) {
  const sp=q(`#${spinId}`), tx=q(`#${txtId}`);
  if(sp) sp.classList.add('show');
  if(tx) tx.textContent=txt;
}
function loaded(spinId, txtId, txt) {
  const sp=q(`#${spinId}`), tx=q(`#${txtId}`);
  if(sp) sp.classList.remove('show');
  if(tx) tx.textContent=txt;
}

// ── TOAST ─────────────────────────────────────────────────────
function toast(msg, type='ok') {
  const w = q('#toasts');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${type==='ok'?'✓':type==='err'?'✕':'●'}</span>${esc(msg)}`;
  w.appendChild(t);
  setTimeout(()=>{ t.style.transition='opacity .28s, transform .28s'; t.style.opacity='0'; t.style.transform='translateX(12px)'; setTimeout(()=>t.remove(),280); }, 3500);
}
