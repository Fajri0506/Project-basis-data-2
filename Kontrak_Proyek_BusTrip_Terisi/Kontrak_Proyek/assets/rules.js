// Pemeriksa aturan kontrak proyek: fungsi murni atas objek rencana. Dipakai aplikasi dan tes.
// Bentuk rencana:
//   identitas {kelompok, kelas, dosen, judulWeb, deskripsiWeb, tujuanWeb, pengguna, versi, tempat, tanggal, anggota:[{nama,nim}]}  (anggota[0] = ketua)
//   rancangan {halaman:[{nama,fungsi,peran}], tabel:[{nama,deskripsi,kolom}]}
//   fitur {"01": {on, owner, minggu, catatan}}   unggulan {fitur, deskripsi}   deklarasi boolean
(function (root, factory) {
  const catalog = (typeof module === "object" && module.exports) ? require("./catalog.js") : root.PBDCatalog;
  const api = factory(catalog);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PBDRules = api;
})(typeof window !== "undefined" ? window : globalThis, function (C) {
  "use strict";

  const R = C.RULES;
  const words = s => String(s == null ? "" : s).trim().split(/\s+/).filter(Boolean).length;
  const filled = s => String(s == null ? "" : s).trim().length > 0;
  const res = (id, label, passed, detail) => ({ id, label, passed: Boolean(passed), detail });

  function emptyPlan() {
    return {
      identitas: { kelompok: "", kelas: "", dosen: "Muhammad Reza Redo Islami, S.Kom., M.T.I.", judulWeb: "", deskripsiWeb: "", tujuanWeb: "", pengguna: "", versi: "awal", tempat: "Bandar Lampung", tanggal: "", anggota: [{ nama: "", nim: "" }, { nama: "", nim: "" }, { nama: "", nim: "" }] },
      rancangan: { halaman: Array.from({ length: R.halamanMin }, () => ({ nama: "", fungsi: "", peran: "" })), tabel: Array.from({ length: R.tabelMin }, () => ({ nama: "", deskripsi: "", kolom: "" })) },
      fitur: {},
      timeline: { mulai: "", minggu: Object.fromEntries(C.WEEKS.map(w => [w, { target: "", risiko: "", bukti: "", kegiatan: [] }])) },
      unggulan: { fitur: "", deskripsi: "" },
      deklarasi: false
    };
  }

  const members = plan => plan.identitas.anggota.map((m, i) => ({ idx: i, nama: String(m.nama || "").trim(), nim: String(m.nim || "").trim() })).filter(m => m.nama || m.nim);
  const chosen = plan => C.FEATURES.filter(f => plan.fitur[f.id] && plan.fitur[f.id].on).map(f => ({ f, st: plan.fitur[f.id] }));

  function summarize(plan) {
    const sel = chosen(plan);
    const mem = members(plan);
    const poin = sel.reduce((a, x) => a + x.f.poin, 0);
    const perKategori = Object.fromEntries(C.CATEGORIES.map(c => {
      const all = C.FEATURES.filter(f => f.kategori === c.id);
      const pick = sel.filter(x => x.f.kategori === c.id);
      return [c.id, { dipilih: pick.length, jumlah: all.length, minimal: C.minPerTab(c.id), poin: pick.reduce((a, x) => a + x.f.poin, 0) }];
    }));
    const perMinggu = Object.fromEntries(C.WEEKS.map(w => [w, sel.filter(x => Number(x.st.minggu) === w).reduce((a, x) => a + x.f.poin, 0)]));
    const perAnggota = mem.map(m => {
      const own = sel.filter(x => Number(x.st.owner) === m.idx);
      const p = own.reduce((a, x) => a + x.f.poin, 0);
      return { idx: m.idx, nama: m.nama, fitur: own.length, kompleks: own.filter(x => x.f.poin >= 3).length, poin: p, bagian: poin ? p / poin : 0 };
    });
    return { poin, jumlah: sel.length, kompleks: sel.filter(x => x.f.poin >= 3).length, perKategori, perMinggu, perAnggota, anggota: mem };
  }

  function validate(plan) {
    const id = plan.identitas;
    const sel = chosen(plan);
    const sum = summarize(plan);
    const mem = sum.anggota;
    const checks = [];

    // 1 identitas
    const nimOk = m => /^\d{6,15}$/.test(m.nim || "");
    const idBad = [];
    if (!filled(id.kelompok)) idBad.push("nama kelompok");
    if (!filled(id.kelas)) idBad.push("kelas");
    if (!filled(id.judulWeb)) idBad.push("judul web");
    if (words(id.deskripsiWeb) < R.deskripsiWebKataMin) idBad.push(`deskripsi web (minimal ${R.deskripsiWebKataMin} kata)`);
    const ketua = mem.find(m => m.idx === 0);
    if (!ketua || !ketua.nama || !nimOk(ketua)) idBad.push("ketua (nama dan Nomor Induk Mahasiswa 6 sampai 15 digit)");
    if (mem.length < 2) idBad.push("minimal satu anggota");
    mem.filter(m => m.idx > 0).forEach(m => { if (!m.nama || !nimOk(m)) idBad.push(`anggota ${m.idx} (nama dan Nomor Induk Mahasiswa)`); });
    const nims = mem.map(m => m.nim);
    if (new Set(nims).size !== nims.length) idBad.push("Nomor Induk Mahasiswa ganda");
    checks.push(res("identitas", "Identitas kelompok, ketua, anggota, dan deskripsi web lengkap", !idBad.length, idBad.length ? `Belum lengkap: ${idBad.join("; ")}.` : `${mem.length} anggota terdaftar.`));

    // 2 rancangan
    const hal = plan.rancangan.halaman.filter(h => filled(h.nama) && filled(h.fungsi)).length;
    const tab = plan.rancangan.tabel.filter(t => filled(t.nama) && filled(t.deskripsi)).length;
    checks.push(res("rancangan", `Rancangan web: minimal ${R.halamanMin} halaman dan ${R.tabelMin} tabel terisi`, hal >= R.halamanMin && tab >= R.tabelMin, `${hal} halaman dan ${tab} tabel terisi.`));

    // 3 minimal persentase fitur per tab
    const lack = C.CATEGORIES.filter(c => sum.perKategori[c.id].dipilih < sum.perKategori[c.id].minimal).map(c => `${c.nama} (${sum.perKategori[c.id].dipilih} dari minimal ${sum.perKategori[c.id].minimal})`);
    checks.push(res("tab", `Tiap tab web: minimal ${Math.round(R.tabPersenMin * 100)}% fitur dicentang`, !lack.length, lack.length ? `Belum memenuhi: ${lack.join("; ")}.` : "Semua tab memenuhi batas minimal."));

    // 4 prasyarat
    const missReq = [];
    sel.forEach(({ f }) => f.prasyarat.forEach(p => { if (!(plan.fitur[p] && plan.fitur[p].on)) missReq.push(`Fitur ${f.id} memerlukan Fitur ${p}`); }));
    checks.push(res("prasyarat", "Prasyarat setiap fitur terpenuhi", !missReq.length, missReq.length ? `${missReq.slice(0, 4).join("; ")}${missReq.length > 4 ? `; dan ${missReq.length - 4} lainnya` : ""}.` : "Semua prasyarat terpenuhi."));

    // 5 kelengkapan fitur
    const badFit = [];
    sel.forEach(({ f, st }) => {
      const o = Number(st.owner);
      if (!mem.some(m => m.idx === o)) badFit.push(`Fitur ${f.id}: penanggung jawab`);
      const w = Number(st.minggu);
      if (!(w >= f.minggu[0] && w <= f.minggu[1])) badFit.push(`Fitur ${f.id}: minggu (${f.minggu[0]} sampai ${f.minggu[1]})`);
      if (f.poin >= 3 && words(st.catatan) < R.catatanKataMin) badFit.push(`Fitur ${f.id}: rencana singkat (minimal ${R.catatanKataMin} kata untuk fitur kompleks)`);
    });
    checks.push(res("kelengkapan", "Tiap fitur terpilih punya penanggung jawab dan minggu; fitur kompleks punya rencana singkat", !badFit.length, badFit.length ? `Belum lengkap: ${badFit.slice(0, 4).join("; ")}${badFit.length > 4 ? `; dan ${badFit.length - 4} lainnya` : ""}.` : "Semua fitur terpilih lengkap."));

    // 6 pembagian beban antaranggota
    const minShare = mem.length ? R.perAnggotaBagianMin / mem.length : 1;
    const badMem = sum.perAnggota.filter(a => a.bagian < minShare || a.kompleks < R.perAnggotaKompleksMin).map(a => `${a.nama || "anggota " + a.idx} (${Math.round(a.bagian * 100)}% beban, ${a.kompleks} fitur kompleks)`);
    checks.push(res("anggota", `Beban terbagi adil: tiap anggota minimal ${Math.round(minShare * 100)}% beban dan ${R.perAnggotaKompleksMin} fitur kompleks`, mem.length >= 2 && sel.length > 0 && !badMem.length, badMem.length ? `Belum memenuhi: ${badMem.join("; ")}.` : (sel.length ? "Pembagian beban memenuhi syarat." : "Belum ada fitur terpilih.")));

    // 7 beban mingguan
    const badWeek = [];
    C.WEEKS.forEach(w => {
      const p = sum.perMinggu[w];
      if (w >= R.mingguPenuhMulai && w <= R.mingguPenuhAkhir) { if (p < R.mingguPoinMin || p > R.mingguPoinMaks) badWeek.push(`minggu ${w}: ${p} poin`); }
      else if (p > R.mingguDemoPoinMaks) badWeek.push(`minggu ${w}: ${p} poin (maksimal ${R.mingguDemoPoinMaks})`);
    });
    checks.push(res("minggu", `Beban tiap minggu 10 sampai 15 antara ${R.mingguPoinMin} dan ${R.mingguPoinMaks} poin`, !badWeek.length, badWeek.length ? `Tidak seimbang: ${badWeek.join("; ")}.` : "Beban mingguan seimbang."));

    // 8 timeline rinci minggu 10 sampai 16
    const tl = plan.timeline || { mulai: "", minggu: {} };
    const tlBad = [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tl.mulai || "") || Number.isNaN(Date.parse(tl.mulai))) tlBad.push("tanggal Senin minggu 10");
    C.WEEKS.forEach(w => {
      const demo = w === 16;
      const t = (tl.minggu && tl.minggu[w]) || { target: "", risiko: "", bukti: "", kegiatan: [] };
      const gap = [];
      if (words(t.target) < (demo ? R.targetDemoKataMin : R.targetKataMin)) gap.push(demo ? "skenario demo" : "target");
      if (words(t.risiko) < R.risikoKataMin) gap.push("risiko dan mitigasi");
      if (words(t.bukti) < R.buktiKataMin) gap.push("bukti");
      const keg = t.kegiatan || [];
      if (keg.length < (demo ? R.kegiatanDemoMin : R.kegiatanMin)) gap.push(`kegiatan (${keg.length} dari minimal ${demo ? R.kegiatanDemoMin : R.kegiatanMin})`);
      const kurang = keg.filter(k => words(k.uraian) < R.kegiatanUraianKataMin || words(k.keluaran) < R.kegiatanKeluaranKataMin || !mem.some(m => m.idx === Number(k.pj))).length;
      if (kurang) gap.push(`${kurang} kegiatan belum rinci (uraian, keluaran, penanggung jawab)`);
      const ungCov = sel.filter(x => x.f.poin >= 3 && Number(x.st.minggu) === w && !keg.some(k => k.fitur === x.f.id)).map(x => x.f.id);
      if (ungCov.length) gap.push(`fitur kompleks ${ungCov.join(", ")} belum punya kegiatan`);
      if (gap.length) tlBad.push(`minggu ${w}: ${gap.join(", ")}`);
    });
    checks.push(res("timeline", "Timeline minggu 10 sampai 16 terisi rinci: tanggal, target, kegiatan, risiko, dan bukti", !tlBad.length, tlBad.length ? `Belum lengkap: ${tlBad.slice(0, 3).join("; ")}${tlBad.length > 3 ? `; dan ${tlBad.length - 3} lainnya` : ""}.` : "Timeline lengkap untuk tujuh minggu."));

    // 9 unggulan
    const u = plan.unggulan;
    const uf = u.fitur && C.byId[u.fitur];
    const uOk = uf && uf.poin >= 3 && plan.fitur[u.fitur] && plan.fitur[u.fitur].on && words(u.deskripsi) >= R.unggulanKataMin;
    checks.push(res("unggulan", `Fitur unggulan: satu fitur kompleks terpilih dengan uraian minimal ${R.unggulanKataMin} kata`, uOk, uOk ? `Fitur unggulan: Fitur ${u.fitur}.` : "Pilih satu fitur kompleks sebagai unggulan dan uraikan alasannya."));

    // 9 deklarasi
    checks.push(res("deklarasi", "Deklarasi komitmen kelompok dicentang", plan.deklarasi === true, plan.deklarasi ? "Dicentang." : "Belum dicentang."));

    const passed = checks.filter(c => c.passed).length;
    return { checks, passed, total: checks.length, final: passed === checks.length, summary: sum };
  }

  return { emptyPlan, validate, summarize, members, chosen, words };
});
