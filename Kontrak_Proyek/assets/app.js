/**
 * Perencana Kontrak Proyek Pemrograman Basis Data (kelas enterprise, minggu 10 sampai 16).
 * Mahasiswa mengisi identitas, rancangan web, dan mencentang fitur per tab; aturan kontrak dihitung langsung; keluaran berupa PDF.
 */
(function (root, factory) {
  "use strict";
  const api = factory(root);
  if (root) root.PBDApp = api;
})(typeof window !== "undefined" ? window : globalThis, function (root) {
  "use strict";

  const C = root.PBDCatalog;
  const R = root.PBDRules;
  const KEY = "pbd-kontrak-v1";
  const LECTURER_NIP = "199307212022031004";
  const hasDom = typeof document !== "undefined";
  const FEATURE_TABS = C.CATEGORIES.map(c => ({ panel: "f-" + c.id, cat: c.id }));

  // ---------- Keadaan ----------
  function normalize(raw) {
    const base = { plan: R.emptyPlan(), activeTab: "identitas" };
    const src = raw && typeof raw === "object" ? raw : {};
    const p = src.plan && typeof src.plan === "object" ? src.plan : {};
    Object.assign(base.plan.identitas, p.identitas && typeof p.identitas === "object" ? p.identitas : {});
    const am = (p.identitas && Array.isArray(p.identitas.anggota)) ? p.identitas.anggota : [];
    base.plan.identitas.anggota = [0, 1, 2].map(i => ({ nama: "", nim: "", ...(am[i] || {}) }));
    for (const k of ["halaman", "tabel"]) {
      const arr = p.rancangan && Array.isArray(p.rancangan[k]) ? p.rancangan[k] : [];
      const min = k === "halaman" ? C.RULES.halamanMin : C.RULES.tabelMin;
      const blank = k === "halaman" ? { nama: "", fungsi: "", peran: "" } : { nama: "", deskripsi: "", kolom: "" };
      base.plan.rancangan[k] = Array.from({ length: Math.max(min, arr.length) }, (_, i) => ({ ...blank, ...(arr[i] || {}) }));
    }
    base.plan.fitur = {};
    if (p.fitur && typeof p.fitur === "object") {
      for (const f of C.FEATURES) {
        const s = p.fitur[f.id];
        if (s && s.on) base.plan.fitur[f.id] = { on: true, owner: Number(s.owner) || 0, minggu: Number(s.minggu) || f.minggu[2], catatan: String(s.catatan || "") };
      }
    }
    const tl = p.timeline && typeof p.timeline === "object" ? p.timeline : {};
    base.plan.timeline.mulai = typeof tl.mulai === "string" ? tl.mulai : "";
    for (const w of C.WEEKS) {
      const t = (tl.minggu && tl.minggu[w]) || {};
      base.plan.timeline.minggu[w] = {
        target: String(t.target || ""), risiko: String(t.risiko || ""), bukti: String(t.bukti || ""),
        kegiatan: Array.isArray(t.kegiatan) ? t.kegiatan.map(k => ({ fitur: String(k.fitur || ""), pj: Number(k.pj) || 0, uraian: String(k.uraian || ""), keluaran: String(k.keluaran || "") })) : []
      };
    }
    base.plan.unggulan = { fitur: "", deskripsi: "", ...(p.unggulan && typeof p.unggulan === "object" ? p.unggulan : {}) };
    base.plan.deklarasi = p.deklarasi === true;
    base.activeTab = typeof src.activeTab === "string" ? src.activeTab : "identitas";
    return base;
  }

  function safeLoad() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.plan && parsed.plan.identitas && String(parsed.plan.identitas.judulWeb || "").trim()) {
          return normalize(parsed);
        }
      }
    } catch (e) {}
    const def = normalize(root.PBDDefaultState || null);
    try { localStorage.setItem(KEY, JSON.stringify(def)); } catch (e) {}
    return def;
  }
  function safeSave() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (e) { return false; }
  }

  let state = hasDom ? safeLoad() : normalize(root.PBDDefaultState || null);

  // ---------- Util ----------
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const filled = v => Boolean(String(v == null ? "" : v).trim());
  const empty = v => (filled(v) ? esc(v) : '<span class="empty">Belum diisi</span>');
  const $ = id => document.getElementById(id);
  const plan = () => state.plan;
  const getPath = (obj, path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
  function setPath(obj, path, value) {
    const keys = path.split(".");
    const last = keys.pop();
    const target = keys.reduce((o, k) => o[k], obj);
    target[last] = value;
  }

  function showNotice(msg, type) {
    if (!hasDom) return;
    let box = $("pbd-notice-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "pbd-notice-box";
      box.className = "no-print notice-toast";
      box.setAttribute("role", "status");
      box.setAttribute("aria-live", "polite");
      document.body.appendChild(box);
    }
    box.textContent = msg;
    box.dataset.type = type || "info";
    box.style.opacity = "1";
    clearTimeout(showNotice.timer);
    showNotice.timer = setTimeout(() => { box.style.opacity = "0"; }, 5000);
  }

  const memberLabel = m => (m.idx === 0 ? "Ketua" : "Anggota " + m.idx) + (m.nama ? ": " + m.nama : "");
  const poinLabel = f => `${f.poin} poin · ${C.tingkat(f.poin)}`;

  // ---------- Pemeriksaan dan ringkasan ----------
  function refresh() {
    const v = R.validate(plan());
    if ($("progressText")) $("progressText").textContent = `${v.passed}/${v.total}`;
    if ($("btnCetak")) $("btnCetak").textContent = v.final ? "Cetak Kontrak PDF" : "Cetak Draf PDF";
    applyLimits(document);
    if ($("statusKontrak")) $("statusKontrak").innerHTML = v.final
      ? '<p class="feedback ok">STATUS: KONTRAK LENGKAP, semua aturan terpenuhi dan siap dicetak.</p>'
      : `<p class="feedback bad">STATUS: DRAF, ${v.total - v.passed} aturan belum terpenuhi. PDF tetap dapat dicetak sebagai draf.</p>`;
    FEATURE_TABS.forEach(t => { const cnt = $("cnt-" + t.cat); if (cnt) cnt.textContent = tabCount(t.cat); });
    if (state.activeTab === "ringkasan") renderSummary(v);
    return v;
  }

  function tabCount(cat) {
    const s = R.summarize(plan()).perKategori[cat];
    return `${s.dipilih}/${s.minimal}`;
  }

  // ---------- Tab ----------
  function initTabs() {
    const buttons = Array.from(document.querySelectorAll('.tabs button[role="tab"]'));
    const panels = Array.from(document.querySelectorAll('main section[role="tabpanel"]'));
    function switchTab(tabId) {
      state.activeTab = tabId;
      buttons.forEach(btn => {
        const active = btn.getAttribute("aria-controls") === tabId;
        btn.setAttribute("aria-selected", active ? "true" : "false");
        btn.tabIndex = active ? 0 : -1;
        btn.classList.toggle("active", active);
      });
      panels.forEach(p => { const show = p.id === tabId; p.hidden = !show; p.classList.toggle("active", show); });
      const ft = FEATURE_TABS.find(t => t.panel === tabId);
      if (ft) renderFeatureTab(ft.cat);
      if (tabId === "timeline") renderTimeline();
      if (tabId === "ringkasan") renderSummary(R.validate(plan()));
      if (tabId === "rekap") renderReport();
      applyLimits(document);
      safeSave();
    }
    buttons.forEach((btn, idx) => {
      btn.addEventListener("click", () => { switchTab(btn.getAttribute("aria-controls")); window.scrollTo(0, 0); });
      btn.addEventListener("keydown", e => {
        const n = buttons.length;
        const next = { ArrowRight: (idx + 1) % n, ArrowDown: (idx + 1) % n, ArrowLeft: (idx - 1 + n) % n, ArrowUp: (idx - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        buttons[next].focus();
        buttons[next].click();
      });
    });
    root.PBDSwitchTab = switchTab;
    switchTab(panels.some(p => p.id === state.activeTab) ? state.activeTab : "identitas");
  }

  // ---------- Pengikatan isian ----------
  function bindInputs(scope) {
    scope.querySelectorAll("[data-bind]").forEach(el => {
      if (el.dataset.bound) return;
      el.dataset.bound = "1";
      const full = el.dataset.bind;
      const val = getPath(plan(), full);
      if (el.type === "checkbox") el.checked = Boolean(val); else el.value = val == null ? "" : val;
      const sync = () => { setPath(plan(), full, el.type === "checkbox" ? el.checked : el.value); safeSave(); refresh(); };
      el.addEventListener("input", sync);
      el.addEventListener("change", sync);
    });
  }

  function renderRows(kind) {
    const host = $("rows-" + kind);
    const cols = kind === "halaman" ? [["nama", "Nama halaman"], ["fungsi", "Fungsi halaman"], ["peran", "Peran yang boleh membuka"]] : [["nama", "Nama tabel"], ["deskripsi", "Isi dan fungsi tabel"], ["kolom", "Kolom utama"]];
    const rows = plan().rancangan[kind];
    host.innerHTML = `<table class="report-table rows-table"><thead><tr><th scope="col">No</th>${cols.map(c => `<th scope="col">${c[1]}</th>`).join("")}<th scope="col">Aksi</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td>${cols.map(c => `<td><input type="text" aria-label="${c[1]} baris ${i + 1}" data-bind="rancangan.${kind}.${i}.${c[0]}"></td>`).join("")}<td><button type="button" class="danger" data-del="${kind}:${i}" aria-label="Hapus baris ${i + 1}">Hapus</button></td></tr>`).join("")}</tbody></table>`;
    bindInputs(host);
    host.querySelectorAll("[data-del]").forEach(b => b.addEventListener("click", () => {
      const [k, i] = b.dataset.del.split(":");
      const min = k === "halaman" ? C.RULES.halamanMin : C.RULES.tabelMin;
      if (plan().rancangan[k].length <= min) return showNotice(`Minimal ${min} baris dipertahankan; kosongkan isinya bila tidak dipakai.`, "info");
      plan().rancangan[k].splice(Number(i), 1);
      safeSave(); renderRows(k); refresh();
    }));
  }

  // ---------- Tab fitur ----------
  const dependents = id => C.FEATURES.filter(f => f.prasyarat.includes(id) && plan().fitur[f.id] && plan().fitur[f.id].on);

  function selectFeature(id, notes) {
    const f = C.byId[id];
    if (plan().fitur[id] && plan().fitur[id].on) return;
    f.prasyarat.forEach(p => { if (!(plan().fitur[p] && plan().fitur[p].on)) { selectFeature(p, notes); notes.push(p); } });
    plan().fitur[id] = { on: true, owner: 0, minggu: f.minggu[2], catatan: "" };
  }

  function glossaryBlock(f) {
    const items = C.istilahFitur(f);
    if (!items.length) return "";
    return `<details class="istilah"><summary>Arti istilah pada fitur ini (${items.length})</summary><dl>${items.map(g => `<dt>${esc(g.istilah)}</dt><dd>${esc(g.arti)}</dd>`).join("")}</dl></details>`;
  }

  function featureCard(f) {
    const st = plan().fitur[f.id];
    const on = Boolean(st && st.on);
    const mem = R.members(plan());
    const needNote = f.poin >= 3;
    const owners = (mem.length ? mem : [{ idx: 0, nama: "", nim: "" }]).map(m => `<option value="${m.idx}" ${on && Number(st.owner) === m.idx ? "selected" : ""}>${esc(memberLabel(m))}</option>`).join("");
    const weeks = C.WEEKS.filter(w => w >= f.minggu[0] && w <= f.minggu[1]).map(w => `<option value="${w}" ${on && Number(st.minggu) === w ? "selected" : ""}>Minggu ${w}</option>`).join("");
    const req = f.prasyarat.length ? `<p class="muted">Memerlukan: ${f.prasyarat.map(p => `Fitur ${p} (${esc(C.byId[p].nama)})`).join("; ")}. Fitur itu akan dicentang otomatis bila Anda memilih fitur ini.</p>` : "";
    return `<article class="feat-card ${on ? "on" : ""} lvl-${f.poin}" id="card-${f.id}">
      <div class="feat-head"><label class="quiz-opt"><input type="checkbox" id="fitur-${f.id}" data-feat="${f.id}" ${on ? "checked" : ""}><span><strong>Fitur ${f.id} · ${esc(f.nama)}</strong></span></label><span class="badge badge-sync">${esc(poinLabel(f))}</span></div>
      <p>${esc(f.ringkas)}</p>
      <p class="muted"><strong>Konsep yang dilatih:</strong> ${esc(f.konsep)}</p>${req}${glossaryBlock(f)}
      <details><summary>Yang harus dibuktikan (uji penerimaan)</summary><ul>${f.uji.map(u => `<li>${esc(u)}</li>`).join("")}</ul></details>
      ${on ? `<div class="feat-plan">
        <label for="own-${f.id}">Penanggung jawab</label><select id="own-${f.id}" data-own="${f.id}">${owners}</select>
        <label for="wk-${f.id}">Minggu pengerjaan</label><select id="wk-${f.id}" data-wk="${f.id}">${weeks}</select>
        <label for="cat-${f.id}">Rencana singkat: bagaimana fitur ini dibangun pada web kelompok Anda ${needNote ? "(wajib, minimal " + C.RULES.catatanKataMin + " kata)" : "(opsional)"}</label>
        <textarea id="cat-${f.id}" rows="2" data-cat="${f.id}">${esc(st.catatan)}</textarea></div>` : ""}
    </article>`;
  }

  function renderFeatureTab(cat) {
    const c = C.CATEGORIES.find(x => x.id === cat);
    const host = $("f-" + cat);
    const s = R.summarize(plan()).perKategori[cat];
    const list = C.FEATURES.filter(f => f.kategori === cat);
    const keep = document.activeElement && document.activeElement.id;
    host.innerHTML = `<div class="panel"><h2>${esc(c.nama)}</h2><p>${esc(c.ringkas)}</p>
      <div class="tab-meter" role="status" aria-live="polite"><strong>${s.dipilih} dari ${s.jumlah} fitur dicentang</strong> · batas minimal ${s.minimal} fitur (${Math.round(C.RULES.tabPersenMin * 100)}%) · <span class="${s.dipilih >= s.minimal ? "ok-text" : "bad-text"}">${s.dipilih >= s.minimal ? "batas terpenuhi" : "kurang " + (s.minimal - s.dipilih) + " fitur"}</span></div>
      <div class="actions"><button type="button" id="all-${cat}" class="primary">Centang semua fitur tab ini</button><button type="button" id="none-${cat}">Kosongkan tab ini</button></div>
      ${list.map(featureCard).join("")}</div>`;
    host.querySelectorAll("[data-feat]").forEach(cb => cb.addEventListener("change", () => toggleFeature(cb.dataset.feat, cb.checked)));
    host.querySelectorAll("[data-own]").forEach(sel => sel.addEventListener("change", () => { plan().fitur[sel.dataset.own].owner = Number(sel.value); safeSave(); refresh(); }));
    host.querySelectorAll("[data-wk]").forEach(sel => sel.addEventListener("change", () => { plan().fitur[sel.dataset.wk].minggu = Number(sel.value); safeSave(); refresh(); }));
    host.querySelectorAll("[data-cat]").forEach(t => t.addEventListener("input", () => { plan().fitur[t.dataset.cat].catatan = t.value; safeSave(); refresh(); }));
    $("all-" + cat).addEventListener("click", () => { const n = []; list.forEach(f => selectFeature(f.id, n)); afterToggle(cat, "Seluruh fitur tab ini dicentang."); });
    $("none-" + cat).addEventListener("click", () => {
      const blocked = list.filter(f => dependents(f.id).some(d => d.kategori !== cat));
      list.forEach(f => { if (!blocked.includes(f)) delete plan().fitur[f.id]; });
      afterToggle(cat, blocked.length ? `Sebagian fitur dipertahankan karena dibutuhkan tab lain (${blocked.map(f => f.id).join(", ")}).` : "Tab dikosongkan.");
    });
    if (keep && $(keep)) $(keep).focus();
  }

  function toggleFeature(id, on) {
    const f = C.byId[id];
    if (on) {
      const notes = [];
      selectFeature(id, notes);
      afterToggle(f.kategori, notes.length ? `Fitur ${notes.join(", ")} ikut dicentang karena diperlukan oleh Fitur ${id}.` : "", id);
    } else {
      const dep = dependents(id);
      if (dep.length) {
        showNotice(`Fitur ${id} tidak dapat dilepas karena diperlukan oleh Fitur ${dep.map(d => d.id).join(", ")}. Lepas fitur itu dahulu.`, "error");
        renderFeatureTab(f.kategori);
        return;
      }
      delete plan().fitur[id];
      afterToggle(f.kategori, "", id);
    }
  }

  function afterToggle(cat, msg, focusId) {
    safeSave();
    FEATURE_TABS.forEach(t => { if (t.cat === cat || $(t.panel).innerHTML) renderFeatureTab(t.cat); });
    if (focusId && $("fitur-" + focusId)) $("fitur-" + focusId).focus();
    if (msg) showNotice(msg, "info");
    refresh();
  }

  // ---------- Timeline ----------
  const fmtDate = d => d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  function weekDates(w) {
    const m = plan().timeline.mulai;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m) || Number.isNaN(Date.parse(m))) return "";
    const d = new Date(m + "T00:00:00");
    d.setDate(d.getDate() + 7 * (w - 10));
    const e = new Date(d);
    e.setDate(e.getDate() + 6);
    return `${fmtDate(d)} sampai ${fmtDate(e)}`;
  }
  const weekFeatures = w => R.chosen(plan()).filter(x => Number(x.st.minggu) === w);

  function kegiatanRow(w, k, i) {
    const feats = weekFeatures(w);
    const mem = R.members(plan());
    const fOpt = '<option value="">Kegiatan umum (tanpa fitur tertentu)</option>' + feats.map(x => `<option value="${x.f.id}" ${k.fitur === x.f.id ? "selected" : ""}>Fitur ${x.f.id} · ${esc(x.f.nama)}</option>`).join("");
    const pOpt = (mem.length ? mem : [{ idx: 0, nama: "", nim: "" }]).map(m => `<option value="${m.idx}" ${Number(k.pj) === m.idx ? "selected" : ""}>${esc(memberLabel(m))}</option>`).join("");
    return `<tr><td>${i + 1}</td>
      <td><label class="sr-only" for="kg-${w}-${i}-fitur">Terkait fitur, minggu ${w} kegiatan ${i + 1}</label><select id="kg-${w}-${i}-fitur" data-kg="${w}:${i}:fitur">${fOpt}</select></td>
      <td><label class="sr-only" for="kg-${w}-${i}-uraian">Uraian kegiatan, minggu ${w} kegiatan ${i + 1}</label><textarea id="kg-${w}-${i}-uraian" rows="2" data-kg="${w}:${i}:uraian">${esc(k.uraian)}</textarea></td>
      <td><label class="sr-only" for="kg-${w}-${i}-pj">Penanggung jawab, minggu ${w} kegiatan ${i + 1}</label><select id="kg-${w}-${i}-pj" data-kg="${w}:${i}:pj">${pOpt}</select></td>
      <td><label class="sr-only" for="kg-${w}-${i}-keluaran">Keluaran, minggu ${w} kegiatan ${i + 1}</label><textarea id="kg-${w}-${i}-keluaran" rows="2" data-kg="${w}:${i}:keluaran">${esc(k.keluaran)}</textarea></td>
      <td><button type="button" class="danger" data-kgdel="${w}:${i}" aria-label="Hapus kegiatan ${i + 1} minggu ${w}">Hapus</button></td></tr>`;
  }

  function weekCard(w) {
    const t = plan().timeline.minggu[w];
    const demo = w === 16;
    const feats = weekFeatures(w);
    const poin = feats.reduce((a, x) => a + x.f.poin, 0);
    const need = demo ? C.RULES.kegiatanDemoMin : C.RULES.kegiatanMin;
    return `<article class="feat-card week-card" id="week-${w}">
      <h3>Minggu ${w}${demo ? " · Demonstrasi akhir" : ""} <span class="muted">${weekDates(w) ? "· " + esc(weekDates(w)) : "· isi tanggal mulai di atas"}</span></h3>
      <p><strong>Fitur terjadwal (${feats.length} fitur, ${poin} poin):</strong> ${feats.length ? feats.map(x => `Fitur ${x.f.id}${x.f.poin >= 3 ? " (kompleks)" : ""}`).join(", ") : "belum ada fitur dijadwalkan pada minggu ini"}</p>
      <label for="tl-target-${w}">${demo ? "Skenario demonstrasi akhir (langkah demi langkah apa yang akan diperagakan)" : "Target minggu ini (hasil apa yang pasti selesai)"} · minimal ${demo ? C.RULES.targetDemoKataMin : C.RULES.targetKataMin} kata</label>
      <textarea id="tl-target-${w}" rows="3" data-tl="${w}:target">${esc(t.target)}</textarea>
      <h4>Kegiatan rinci (minimal ${need}; semua fitur kompleks pada minggu ini wajib punya kegiatan)</h4>
      <div class="table-wrap"><table class="report-table rows-table"><thead><tr><th scope="col">No</th><th scope="col">Terkait fitur</th><th scope="col">Uraian langkah (minimal ${C.RULES.kegiatanUraianKataMin} kata)</th><th scope="col">Penanggung jawab</th><th scope="col">Keluaran (minimal ${C.RULES.kegiatanKeluaranKataMin} kata)</th><th scope="col">Aksi</th></tr></thead><tbody>${t.kegiatan.map((k, i) => kegiatanRow(w, k, i)).join("") || '<tr><td colspan="6">Belum ada kegiatan. Tekan tombol di bawah.</td></tr>'}</tbody></table></div>
      <div class="actions"><button type="button" data-kgadd="${w}">Tambah kegiatan</button><button type="button" data-kgseed="${w}">Buat kerangka dari fitur kompleks minggu ini</button></div>
      <label for="tl-risiko-${w}">Risiko dan rencana mitigasi (apa yang bisa menghambat dan cara mengatasinya) · minimal ${C.RULES.risikoKataMin} kata</label>
      <textarea id="tl-risiko-${w}" rows="2" data-tl="${w}:risiko">${esc(t.risiko)}</textarea>
      <label for="tl-bukti-${w}">Bukti yang akan ditunjukkan pada demonstrasi minggu ini · minimal ${C.RULES.buktiKataMin} kata</label>
      <textarea id="tl-bukti-${w}" rows="2" data-tl="${w}:bukti">${esc(t.bukti)}</textarea></article>`;
  }

  function renderTimeline() {
    const host = $("timeline");
    host.innerHTML = `<div class="panel"><h2>Timeline Proyek</h2>
      <p>Susun rencana kerja tujuh minggu dengan rinci. Isi tanggal Senin minggu 10 lebih dulu; tanggal minggu berikutnya dihitung otomatis. Timeline ini ikut tercetak pada PDF beserta peta jadwal visualnya. Fitur dan minggu pengerjaan diambil dari tab fitur, jadi lengkapi tab fitur terlebih dahulu.</p>
      <label for="tl-mulai">Tanggal Senin minggu 10</label><input type="date" id="tl-mulai" value="${esc(plan().timeline.mulai)}">
      ${C.WEEKS.map(weekCard).join("")}</div>`;
    $("tl-mulai").addEventListener("input", e => {
      plan().timeline.mulai = e.target.value;
      safeSave();
      host.querySelectorAll(".week-card").forEach(card => {
        const w = Number(card.id.split("-")[1]);
        card.querySelector("h3 .muted").textContent = weekDates(w) ? "· " + weekDates(w) : "· isi tanggal mulai di atas";
      });
      refresh();
    });
    host.querySelectorAll("[data-tl]").forEach(el => el.addEventListener("input", () => { const [w, f] = el.dataset.tl.split(":"); plan().timeline.minggu[w][f] = el.value; safeSave(); refresh(); }));
    host.querySelectorAll("[data-kg]").forEach(el => {
      const upd = () => { const [w, i, f] = el.dataset.kg.split(":"); plan().timeline.minggu[w].kegiatan[Number(i)][f] = f === "pj" ? Number(el.value) : el.value; safeSave(); refresh(); };
      el.addEventListener("input", upd);
      el.addEventListener("change", upd);
    });
    host.querySelectorAll("[data-kgdel]").forEach(b => b.addEventListener("click", () => { const [w, i] = b.dataset.kgdel.split(":"); plan().timeline.minggu[w].kegiatan.splice(Number(i), 1); safeSave(); renderTimeline(); refresh(); }));
    host.querySelectorAll("[data-kgadd]").forEach(b => b.addEventListener("click", () => { plan().timeline.minggu[b.dataset.kgadd].kegiatan.push({ fitur: "", pj: 0, uraian: "", keluaran: "" }); safeSave(); renderTimeline(); refresh(); }));
    host.querySelectorAll("[data-kgseed]").forEach(b => b.addEventListener("click", () => {
      const w = Number(b.dataset.kgseed);
      const t = plan().timeline.minggu[w];
      const add = weekFeatures(w).filter(x => x.f.poin >= 3 && !t.kegiatan.some(k => k.fitur === x.f.id));
      add.forEach(x => t.kegiatan.push({ fitur: x.f.id, pj: Number(x.st.owner) || 0, uraian: "", keluaran: "" }));
      safeSave(); renderTimeline(); refresh();
      showNotice(add.length ? `${add.length} kerangka kegiatan ditambahkan; tulis uraian dan keluarannya dengan rinci.` : "Semua fitur kompleks minggu ini sudah punya kegiatan.", "info");
    }));
  }

  // ---------- Ringkasan ----------
  function renderSummary(v) {
    const s = v.summary;
    const sel = $("unggulanFitur");
    const kandidat = R.chosen(plan()).filter(x => x.f.poin >= 3);
    sel.innerHTML = '<option value="">Pilih fitur unggulan</option>' + kandidat.map(x => `<option value="${x.f.id}" ${plan().unggulan.fitur === x.f.id ? "selected" : ""}>Fitur ${x.f.id} · ${esc(x.f.nama)}</option>`).join("");
    $("unggulanDeskripsi").value = plan().unggulan.deskripsi || "";
    $("sumKartu").innerHTML = `<div class="stat"><strong>${s.jumlah}</strong><span>fitur dipilih</span></div><div class="stat"><strong>${s.poin}</strong><span>poin beban</span></div><div class="stat"><strong>${s.kompleks}</strong><span>fitur kompleks</span></div><div class="stat"><strong>${v.passed}/${v.total}</strong><span>aturan terpenuhi</span></div>`;
    $("sumTab").innerHTML = `<tbody>${C.CATEGORIES.map(c => { const k = s.perKategori[c.id]; const ok = k.dipilih >= k.minimal; return `<tr><th scope="row">${esc(c.nama)}</th><td>${k.dipilih} dari ${k.jumlah}</td><td>minimal ${k.minimal}</td><td>${k.poin} poin</td><td><span class="status-pill ${ok ? "done" : ""}">${ok ? "Terpenuhi" : "Kurang " + (k.minimal - k.dipilih)}</span></td></tr>`; }).join("")}</tbody>`;
    $("sumAnggota").innerHTML = s.perAnggota.length ? `<tbody>${s.perAnggota.map(a => `<tr><th scope="row">${esc(memberLabel(a))}</th><td>${a.fitur} fitur</td><td>${a.kompleks} kompleks</td><td>${a.poin} poin</td><td>${Math.round(a.bagian * 100)}% beban</td></tr>`).join("")}</tbody>` : "<tbody><tr><td>Isi anggota pada tab Identitas.</td></tr></tbody>";
    $("sumMinggu").innerHTML = `<tbody>${C.WEEKS.map(w => { const p = s.perMinggu[w]; const lim = w >= C.RULES.mingguPenuhMulai && w <= C.RULES.mingguPenuhAkhir; const ok = lim ? p >= C.RULES.mingguPoinMin && p <= C.RULES.mingguPoinMaks : p <= C.RULES.mingguDemoPoinMaks; return `<tr><th scope="row">Minggu ${w}${w === 16 ? " (demo)" : ""}</th><td>${p} poin</td><td>${lim ? C.RULES.mingguPoinMin + " sampai " + C.RULES.mingguPoinMaks : "maksimal " + C.RULES.mingguDemoPoinMaks}</td><td><span class="status-pill ${ok ? "done" : ""}">${ok ? "Seimbang" : "Perlu diatur"}</span></td></tr>`; }).join("")}</tbody>`;
    $("sumAturan").innerHTML = v.checks.map(c => `<li class="${c.passed ? "pass" : ""}"><strong>${c.passed ? "LULUS" : "BELUM"}:</strong> ${esc(c.label)} — ${esc(c.detail)}</li>`).join("");
  }

  // ---------- Laporan (PDF lewat cetak peramban) ----------
  const letterhead = () => `<header class="letterhead"><img src="assets/logo-pl.png" alt="Logo Politeknik Negeri Lampung"><div><h2>POLITEKNIK NEGERI LAMPUNG</h2><p>PROGRAM STUDI D-III MANAJEMEN INFORMATIKA</p><p>PEMROGRAMAN BASIS DATA · KONTRAK PROYEK PEMBELAJARAN BERBASIS PROYEK</p></div><img src="assets/logo-sdgs.jpg" alt="Logo SDG 4 dan SDG 9"></header>`;
  const page = (content, cls, banner) => `<section class="report-page ${cls || ""}">${letterhead()}<div class="report-body">${banner}${content}</div><footer class="page-footer"></footer></section>`;

  // Perkiraan jumlah baris cetak sebuah teks pada kolom selebar `perBaris` karakter.
  const lines = (txt, perBaris) => Math.max(1, Math.ceil(String(txt || "").length / perBaris));
  // Membagi butir ke beberapa halaman menurut bobot baris agar tiap lembar A4 tidak meluap.
  function paginate(items, weight, budget) {
    const out = [[]];
    let used = 0;
    items.forEach(it => {
      const w = weight(it);
      if (used + w > budget && out[out.length - 1].length) { out.push([]); used = 0; }
      out[out.length - 1].push(it);
      used += w;
    });
    return out;
  }
  // Seperti paginate, tetapi jumlah halaman yang sama dibagi rata agar tidak ada halaman hampir kosong.
  function paginateBalanced(items, weight, budget) {
    const first = paginate(items, weight, budget);
    const n = first.length;
    if (n === 1) return first;
    const total = items.reduce((a, it) => a + weight(it), 0);
    for (let b = Math.ceil(total / n); b < budget; b++) {
      const tryOut = paginate(items, weight, b);
      if (tryOut.length === n) return tryOut;
    }
    return first;
  }
  // Batas panjang isian bebas (karakter) agar halaman cetak tetap muat; diterapkan ke kolom isian.
  const LIMITS = { "[data-cat]": 300, "[data-kg$=':uraian']": 300, "[data-kg$=':keluaran']": 150, "[data-tl$=':target']": 300, "[data-tl$=':risiko']": 250, "[data-tl$=':bukti']": 200 };
  function applyLimits(root) {
    Object.keys(LIMITS).forEach(sel => root.querySelectorAll(sel).forEach(el => { el.maxLength = LIMITS[sel]; }));
  }

  function renderReport() {
    const host = $("reportPages");
    if (!host) return;
    const v = R.validate(plan());
    const p = plan();
    const id = p.identitas;
    const s = v.summary;
    const mem = s.anggota;
    const banner = v.final ? '<p class="status-final"><strong>KONTRAK LENGKAP</strong> · seluruh aturan terpenuhi</p>' : `<p class="draft-banner"><strong>DRAF</strong> · ${v.total - v.passed} aturan belum terpenuhi; dokumen ini belum berlaku sebagai kontrak.</p>`;
    const pages = [];

    pages.push(page(`<h1>KONTRAK PROYEK PEMROGRAMAN BASIS DATA</h1><p class="report-subtitle">Rencana Pengembangan dan Perancangan Web Kelas Enterprise · Minggu 10 sampai 16 · Versi: ${esc(id.versi === "revisi" ? "Revisi satu" : "Awal")}</p>
      <table class="report-table identity-table"><tbody>
        <tr><th scope="row">Kelompok</th><td>${empty(id.kelompok)}</td><th scope="row">Kelas</th><td>${empty(id.kelas)}</td></tr>
        <tr><th scope="row">Judul web</th><td colspan="3">${empty(id.judulWeb)}</td></tr>
        <tr><th scope="row">Pengguna web</th><td colspan="3">${empty(id.pengguna)}</td></tr>
        <tr><th scope="row">Dosen pengampu</th><td colspan="3">${empty(id.dosen)}</td></tr>
        ${[0, 1, 2].map(i => `<tr><th scope="row">${i === 0 ? "Ketua" : "Anggota " + i}</th><td>${i === 0 || filled(id.anggota[i].nama) ? empty(id.anggota[i].nama) : "-"}</td><th scope="row">Nomor Induk Mahasiswa</th><td>${i === 0 || filled(id.anggota[i].nim) ? empty(id.anggota[i].nim) : "-"}</td></tr>`).join("")}
      </tbody></table>
      <h2>Deskripsi Web</h2><p>${empty(id.deskripsiWeb)}</p><h2>Tujuan Web</h2><p>${empty(id.tujuanWeb)}</p>
      <h2>Ringkasan Kontrak</h2><table class="report-table"><tbody><tr><th scope="row">Fitur yang dijanjikan</th><td>${s.jumlah}</td><th scope="row">Total poin beban</th><td>${s.poin}</td></tr><tr><th scope="row">Fitur kompleks</th><td>${s.kompleks}</td><th scope="row">Aturan terpenuhi</th><td>${v.passed} dari ${v.total}</td></tr></tbody></table>`, "summary-page", banner));

    const halRows = p.rancangan.halaman.map((h, i) => ({ w: Math.max(lines(h.fungsi, 40), lines(h.nama, 26), lines(h.peran, 26)), html: `<tr><td>${i + 1}</td><td>${empty(h.nama)}</td><td>${empty(h.fungsi)}</td><td>${empty(h.peran)}</td></tr>` }));
    const tabRows = p.rancangan.tabel.map((t, i) => ({ w: Math.max(lines(t.deskripsi, 40), lines(t.nama, 26), lines(t.kolom, 26)), html: `<tr><td>${i + 1}</td><td>${empty(t.nama)}</td><td>${empty(t.deskripsi)}</td><td>${empty(t.kolom)}</td></tr>` }));
    [["Halaman", ["No", "Halaman", "Fungsi", "Peran yang boleh membuka"], halRows], ["Rencana Tabel Basis Data", ["No", "Tabel", "Isi dan fungsi", "Kolom utama"], tabRows]].forEach(([judul, kolom, rows]) => {
      const chunks = paginateBalanced(rows, x => x.w, 22);
      chunks.forEach((chunk, ci) => {
        pages.push(page(`<h1>Rancangan Web · ${judul}${chunks.length > 1 ? ` (${ci + 1}/${chunks.length})` : ""}</h1><table class="report-table"><thead><tr>${kolom.map(k => `<th scope="col">${k}</th>`).join("")}</tr></thead><tbody>${chunk.map(x => x.html).join("") || '<tr><td colspan="4"><span class="empty">Belum diisi</span></td></tr>'}</tbody></table>`, "", banner));
      });
    });

    C.CATEGORIES.forEach(c => {
      const feats = C.FEATURES.filter(f => f.kategori === c.id);
      const k = s.perKategori[c.id];
      const taken = feats.filter(f => p.fitur[f.id] && p.fitur[f.id].on).map(f => {
        const st = p.fitur[f.id];
        const owner = mem.find(m => m.idx === Number(st.owner));
        const who = owner ? memberLabel(owner) : "";
        return { w: Math.max(lines(f.nama, 26), lines(who, 16), lines(st.catatan, 40)), html: `<tr><td>${f.id}</td><td>${esc(f.nama)}</td><td>${f.poin}</td><td>${owner ? esc(who) : '<span class="empty">Belum diisi</span>'}</td><td>${esc(st.minggu)}</td><td>${filled(st.catatan) ? esc(st.catatan) : "-"}</td></tr>` };
      });
      const skipped = feats.filter(f => !(p.fitur[f.id] && p.fitur[f.id].on)).map(f => `Fitur ${f.id} ${esc(f.nama)}`);
      const chunks = paginateBalanced(taken, x => x.w, 14);
      chunks.forEach((chunk, ci) => {
        const last = ci === chunks.length - 1;
        pages.push(page(`<h1>Rencana Fitur · ${esc(c.nama)}${chunks.length > 1 ? ` (${ci + 1}/${chunks.length})` : ""}</h1><p><strong>Dipilih:</strong> ${k.dipilih} dari ${k.jumlah} fitur (batas minimal ${k.minimal}) · ${k.poin} poin beban</p>
        <table class="report-table"><thead><tr><th scope="col">No</th><th scope="col">Fitur</th><th scope="col">Poin</th><th scope="col">Penanggung jawab</th><th scope="col">Minggu</th><th scope="col">Rencana singkat</th></tr></thead><tbody>${chunk.map(x => x.html).join("") || '<tr><td colspan="6"><span class="empty">Belum diisi</span></td></tr>'}</tbody></table>
        ${last ? `<p class="muted"><strong>Tidak diambil:</strong> ${skipped.length ? skipped.join("; ") : "tidak ada"}.</p>` : ""}`, "", banner));
      });
    });

    // Timeline proyek: peta jadwal visual dan rencana mingguan rinci
    const maxP = Math.max(1, ...C.WEEKS.map(w => s.perMinggu[w]));
    const ganttHead = C.WEEKS.map(w => `<th scope="col">Minggu ${w}${w === 16 ? " (demo)" : ""}<br><span class="tiny">${weekDates(w) ? esc(weekDates(w).replace(/ sampai .*/, "")) : "tanggal belum diisi"}</span></th>`).join("");
    const ganttItems = C.CATEGORIES.map(c => {
      const cells = C.WEEKS.map(w => R.chosen(p).filter(x => x.f.kategori === c.id && Number(x.st.minggu) === w).map(x => x.f.id));
      return { w: Math.max(lines(c.nama, 20), ...cells.map(ids => Math.ceil(ids.join(" ").length / 11))), html: `<tr><th scope="row">${esc(c.nama)}</th>${cells.map(ids => `<td class="${ids.length ? "gantt-on" : ""}">${ids.join(" ")}</td>`).join("")}</tr>` };
    });
    const bars = C.WEEKS.map(w => `<td><div class="bar" style="width:${Math.round((s.perMinggu[w] / maxP) * 100)}%"></div><span>${s.perMinggu[w]} poin</span></td>`).join("");
    const barRow = { w: 3, tail: true, html: `<tr><th scope="row">Beban mingguan</th>${bars}</tr>` };
    const ganttChunks = paginateBalanced(ganttItems.concat([barRow]), x => x.w, 26);
    ganttChunks.forEach((chunk, ci) => {
      pages.push(page(`<h1>Timeline Proyek${ganttChunks.length > 1 ? ` (${ci + 1}/${ganttChunks.length})` : ""}</h1><p><strong>Mulai (Senin minggu 10):</strong> ${p.timeline.mulai ? esc(fmtDate(new Date(p.timeline.mulai + "T00:00:00"))) : '<span class="empty">Belum diisi</span>'}</p>
      <table class="report-table gantt-table"><thead><tr><th scope="col">Bagian web</th>${ganttHead}</tr></thead><tbody>${chunk.map(x => x.html).join("")}</tbody></table>
      ${ci === ganttChunks.length - 1 ? '<p class="muted">Angka pada sel adalah nomor fitur yang dikerjakan pada minggu itu; sel berwarna menandai ada pekerjaan.</p>' : ""}`, "", banner));
    });

    C.WEEKS.forEach(w => {
      const t = p.timeline.minggu[w];
      const feats = weekFeatures(w);
      const items = t.kegiatan.map((k, j) => { const o = mem.find(m => m.idx === Number(k.pj)); return { w: Math.max(lines(k.uraian, 38), lines(k.keluaran, 20), 1), html: `<tr><td>${j + 1}</td><td>${k.fitur ? "Fitur " + esc(k.fitur) : "Umum"}</td><td>${empty(k.uraian)}</td><td>${o ? esc(memberLabel(o)) : '<span class="empty">Belum diisi</span>'}</td><td>${empty(k.keluaran)}</td></tr>` }; });
      const fiturTeks = feats.length ? feats.map(x => `Fitur ${x.f.id} ${esc(x.f.nama)}`).join("; ") : "-";
      // Halaman pertama memuat target dan daftar fitur; butir penutup (risiko, bukti) dihitung sebagai bobot di halaman terakhir.
      const headW = lines(t.target, 90) + lines(fiturTeks, 90) + 2;
      const tailW = lines(t.risiko, 90) + lines(t.bukti, 90) + 2;
      const first = paginate(items.concat([{ w: tailW, tail: true, html: "" }]), x => x.w, Math.max(4, 22 - headW));
      const chunks = first.length > 1 ? [first[0]].concat(paginate(first.slice(1).flat(), x => x.w, 22)) : first;
      chunks.forEach((chunk, ci) => {
        const rows = chunk.filter(x => !x.tail).map(x => x.html).join("");
        const head = ci === 0
          ? `<p><strong>${w === 16 ? "Skenario demonstrasi" : "Target"}:</strong> ${empty(t.target)}</p><p><strong>Fitur terjadwal:</strong> ${fiturTeks}</p>`
          : "";
        const tail = ci === chunks.length - 1 ? `<p><strong>Risiko dan mitigasi:</strong> ${empty(t.risiko)}</p><p><strong>Bukti demonstrasi:</strong> ${empty(t.bukti)}</p>` : "";
        const table = rows || ci === 0
          ? `<table class="report-table"><thead><tr><th scope="col">No</th><th scope="col">Fitur</th><th scope="col">Kegiatan rinci</th><th scope="col">Penanggung jawab</th><th scope="col">Keluaran</th></tr></thead><tbody>${rows || '<tr><td colspan="5"><span class="empty">Belum diisi</span></td></tr>'}</tbody></table>`
          : "";
        pages.push(page(`<h1>Rencana Mingguan Rinci · Minggu ${w}${w === 16 ? " (demonstrasi akhir)" : ""}${chunks.length > 1 ? ` (${ci + 1}/${chunks.length})` : ""}</h1><p class="muted">${weekDates(w) ? esc(weekDates(w)) : '<span class="empty">Tanggal belum diisi</span>'}</p>${head}${table}${tail}`, "", banner));
      });
    });

    const perMingguRows = C.WEEKS.map(w => {
      const fs = R.chosen(p).filter(x => Number(x.st.minggu) === w).map(x => x.f.id).join(", ");
      return `<tr><th scope="row">Minggu ${w}${w === 16 ? " (demo)" : ""}</th><td>${fs || "-"}</td><td>${s.perMinggu[w]}</td></tr>`;
    }).join("");
    const u = p.unggulan;
    pages.push(page(`<h1>Jadwal dan Pembagian Beban</h1><table class="report-table"><thead><tr><th scope="col">Minggu</th><th scope="col">Nomor fitur yang dikerjakan</th><th scope="col">Poin</th></tr></thead><tbody>${perMingguRows}</tbody></table>
      <h2>Beban Anggota</h2><table class="report-table"><thead><tr><th scope="col">Anggota</th><th scope="col">Fitur</th><th scope="col">Kompleks</th><th scope="col">Poin</th><th scope="col">Bagian beban</th></tr></thead><tbody>${s.perAnggota.map(a => `<tr><td>${esc(memberLabel(a))}</td><td>${a.fitur}</td><td>${a.kompleks}</td><td>${a.poin}</td><td>${Math.round(a.bagian * 100)}%</td></tr>`).join("") || '<tr><td colspan="5"><span class="empty">Belum diisi</span></td></tr>'}</tbody></table>
      <h2>Fitur Unggulan</h2><p><strong>${u.fitur && C.byId[u.fitur] ? "Fitur " + u.fitur + " · " + esc(C.byId[u.fitur].nama) : '<span class="empty">Belum diisi</span>'}</strong></p><p>${empty(u.deskripsi)}</p>`, "", banner));

    pages.push(page(`<h1>Pernyataan Komitmen dan Pengesahan</h1><p>Kami menyatakan akan membangun fitur sebagaimana tercantum pada kontrak ini sesuai jadwal, membuktikan setiap fitur lewat uji penerimaan pada Lembar Verifikasi, dan menjawab pertanyaan individual saat demonstrasi akhir. Perubahan kontrak hanya dapat dilakukan satu kali dengan persetujuan dosen.</p>
      <p><strong>Deklarasi kelompok:</strong> ${p.deklarasi ? "Dicentang oleh kelompok" : '<span class="empty">Belum diisi</span>'}</p>
      <div class="signature-grid" style="grid-template-columns:repeat(${2 + [1, 2].filter(i => filled(id.anggota[i].nama)).length},minmax(0,1fr))"><div><p>${empty(id.tempat)}, ${empty(id.tanggal)}<br>Ketua,</p><div class="signature-space"></div><p><u>${empty(id.anggota[0].nama)}</u><br>Nomor Induk Mahasiswa ${empty(id.anggota[0].nim)}</p></div>
      ${[1, 2].filter(i => filled(id.anggota[i].nama)).map(i => `<div><p><br>Anggota ${i},</p><div class="signature-space"></div><p><u>${esc(id.anggota[i].nama)}</u><br>Nomor Induk Mahasiswa ${empty(id.anggota[i].nim)}</p></div>`).join("")}
      <div><p>Mengetahui dan menyetujui,<br>Dosen Pengampu,</p><div class="signature-space"></div><p><u>${empty(id.dosen)}</u><br>NIP. ${LECTURER_NIP}</p></div></div>
      <h2>Catatan dosen</h2><div class="note-box"></div>`, "signature-page", banner));

    // Lampiran: lembar verifikasi dosen
    const chosenFeats = R.chosen(p);
    const verifItems = chosenFeats.map(({ f, st }) => ({
      w: Math.max(2, f.uji.reduce((a, x) => a + lines(x, 48), 0)) + 1,
      html: `<tr><td>${f.id}</td><td><strong>${esc(f.nama)}</strong><br>Minggu ${esc(st.minggu)}</td><td><ul class="uji-list">${f.uji.map(x => `<li>☐ ${esc(x)}</li>`).join("")}</ul></td><td>Belum / Sebagian / Selesai</td></tr>`
    }));
    paginateBalanced(verifItems, x => x.w, 24).forEach(chunk => {
      pages.push(page(`<h1>Lampiran · Lembar Verifikasi Dosen</h1><p class="muted">Centang tiap butir uji penerimaan setelah dibuktikan kelompok pada demonstrasi mingguan.</p><table class="report-table verif-table"><thead><tr><th scope="col">No</th><th scope="col">Fitur</th><th scope="col">Uji penerimaan</th><th scope="col">Status</th></tr></thead><tbody>${chunk.map(x => x.html).join("") || '<tr><td colspan="4"><span class="empty">Belum diisi</span></td></tr>'}</tbody></table>`, "appendix", banner));
    });

    host.innerHTML = pages.join("");
    const all = host.querySelectorAll(".report-page");
    all.forEach((pg, i) => { const f = pg.querySelector(".page-footer"); if (f) f.textContent = `Halaman ${i + 1} dari ${all.length}`; });
  }

  // ---------- Cadangan, reset, cetak ----------
  function initActions() {
    ["halaman", "tabel"].forEach(k => $("add-" + k).addEventListener("click", () => {
      plan().rancangan[k].push(k === "halaman" ? { nama: "", fungsi: "", peran: "" } : { nama: "", deskripsi: "", kolom: "" });
      safeSave(); renderRows(k); refresh();
    }));
    $("btnCetak").addEventListener("click", () => {
      refresh();
      renderReport();
      window.print();
    });
    $("buildReport").addEventListener("click", () => { renderReport(); showNotice("Pratinjau kontrak diperbarui.", "success"); });
    if ($("loadBustripDefault")) {
      $("loadBustripDefault").addEventListener("click", () => {
        state = normalize(root.PBDDefaultState || null);
        safeSave();
        renderAll();
        showNotice("Seluruh isian Kontrak BusTrip Polinela (10/10) berhasil dimuat otomatis.", "success");
      });
    }
    window.addEventListener("beforeprint", renderReport);
    $("backupData").addEventListener("click", () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `kontrak_proyek_${(plan().identitas.kelompok || "kelompok").replace(/\W+/g, "_")}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    $("restoreData").addEventListener("change", e => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const loaded = JSON.parse(ev.target.result);
          if (!loaded || !loaded.plan) throw new Error("format cadangan tidak valid");
          state = normalize(loaded);
          safeSave();
          renderAll();
          showNotice("Cadangan berhasil dipulihkan.", "success");
        } catch (err) { showNotice("Gagal memulihkan cadangan: " + err.message, "error"); }
      };
      reader.readAsText(file);
    });
    const reset = $("resetAll");
    let armed = null;
    reset.addEventListener("click", () => {
      if (!armed) {
        reset.textContent = "Klik sekali lagi untuk menghapus SEMUA isian";
        armed = setTimeout(() => { armed = null; reset.textContent = "Kosongkan Seluruh Isian"; }, 5000);
        return;
      }
      clearTimeout(armed); armed = null;
      reset.textContent = "Kosongkan Seluruh Isian";
      try { localStorage.removeItem(KEY); } catch (e) { /* penyimpanan diblokir: isian memori tetap dikosongkan */ }
      state = normalize(null);
      renderAll();
      showNotice("Seluruh isian dikosongkan.", "info");
    });
    $("unggulanFitur").addEventListener("change", e => { plan().unggulan.fitur = e.target.value; safeSave(); refresh(); });
    $("unggulanDeskripsi").addEventListener("input", e => { plan().unggulan.deskripsi = e.target.value; safeSave(); refresh(); });
    $("deklarasi").addEventListener("change", e => { plan().deklarasi = e.target.checked; safeSave(); refresh(); });
  }

  function renderAll() {
    document.querySelectorAll("[data-bound]").forEach(el => { delete el.dataset.bound; });
    bindInputs(document);
    renderRows("halaman");
    renderRows("tabel");
    $("deklarasi").checked = plan().deklarasi;
    FEATURE_TABS.forEach(t => { $(t.panel).innerHTML = ""; });
    const ft = FEATURE_TABS.find(t => t.panel === state.activeTab);
    if (ft) renderFeatureTab(ft.cat);
    refresh();
    renderReport();
  }

  function initBrowser() {
    initTabs();
    bindInputs(document);
    renderRows("halaman");
    renderRows("tabel");
    initActions();
    $("deklarasi").checked = plan().deklarasi;
    refresh();
    renderReport();
  }

  if (hasDom) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initBrowser);
    else initBrowser();
  }

  return { KEY, getState: () => state, validate: () => R.validate(plan()), renderReport };
});
