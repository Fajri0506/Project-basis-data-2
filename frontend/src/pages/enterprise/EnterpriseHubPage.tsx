import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Bot,
  CloudSun,
  Database,
  Key,
  Lock,
  Mail,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Webhook,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { formatDateTime } from '../../utils/format';

type HubTab = 'ai' | 'analytics' | 'security' | 'integrations';

export function EnterpriseHubPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isSuper = user?.role === 'SUPER_ADMIN';
  const isGlobal = isSuper || user?.role === 'TRANSPORT_MANAGER';

  const [tab, setTab] = useState<HubTab>('ai');

  // AI State
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState<{
    answer: string;
    toolCalled: string;
    promptMasked: string;
    requiresApproval: boolean;
  } | null>(null);
  const [sqlQuestion, setSqlQuestion] = useState('Tampilkan rekap pemakaian armada bus');
  const [sqlResult, setSqlResult] = useState<{
    generatedSql: string;
    rowCount: number;
    rows: Array<Record<string, unknown>>;
  } | null>(null);
  const [semanticQuery, setSemanticQuery] = useState('');
  const [semanticResults, setSemanticResults] = useState<Array<{
    id: number;
    reservationCode: string;
    activityName: string;
    destination: string;
    similarityScore: number;
  }>>([]);

  // FULLTEXT Search State
  const [ftQuery, setFtQuery] = useState('');
  const [ftResults, setFtResults] = useState<Array<{
    id: number;
    reservation_code: string;
    activity_name: string;
    destination: string;
    status: string;
    relevance: number;
  }>>([]);

  // API Key / Webhook / Period Lock State
  const [newKeyName, setNewKeyName] = useState('');
  const [createdPlainKey, setCreatedPlainKey] = useState<string | null>(null);
  const [lockPeriodKey, setLockPeriodKey] = useState('2026-11');

  // Queries
  const { data: aiData } = useQuery({
    queryKey: ['ai-logs-quota'],
    queryFn: async () => (await api.get('/enterprise/ai/logs')).data.data,
  });

  const { data: viewAnalytics } = useQuery({
    queryKey: ['enterprise-view-analytics'],
    queryFn: async () => (await api.get('/enterprise/analytics/views')).data.data,
    enabled: tab === 'analytics',
  });

  const { data: advAnalytics } = useQuery({
    queryKey: ['enterprise-adv-analytics'],
    queryFn: async () => (await api.get('/enterprise/analytics/advanced')).data.data,
    enabled: tab === 'analytics',
  });

  const { data: weather } = useQuery({
    queryKey: ['public-weather'],
    queryFn: async () => (await api.get('/enterprise/public-weather')).data.data,
  });

  const { data: healthData, refetch: refetchHealth } = useQuery({
    queryKey: ['system-health'],
    queryFn: async () => (await api.get('/enterprise/health-status')).data.data,
    enabled: tab === 'integrations' && isGlobal,
  });

  const { data: apiKeys = [] } = useQuery({
    queryKey: ['api-keys'],
    queryFn: async () => (await api.get('/enterprise/api-keys')).data.data,
    enabled: tab === 'integrations',
  });

  const { data: webhooks = [] } = useQuery({
    queryKey: ['webhooks'],
    queryFn: async () => (await api.get('/enterprise/webhooks')).data.data,
    enabled: tab === 'integrations' && isGlobal,
  });

  const { data: periodLocks = [] } = useQuery({
    queryKey: ['period-locks'],
    queryFn: async () => (await api.get('/enterprise/periods')).data.data,
    enabled: tab === 'integrations' && isGlobal,
  });

  const { data: chainReport, refetch: verifyChain } = useQuery({
    queryKey: ['audit-hash-chain'],
    queryFn: async () => (await api.get('/enterprise/audit/verify-chain')).data.data,
    enabled: tab === 'security' && isSuper,
  });

  const { data: accessReview = [] } = useQuery({
    queryKey: ['access-review'],
    queryFn: async () => (await api.get('/enterprise/rbac/access-review')).data.data,
    enabled: tab === 'security' && isSuper,
  });

  const { data: errorLogs = [] } = useQuery({
    queryKey: ['error-logs'],
    queryFn: async () => (await api.get('/enterprise/error-logs')).data.data,
    enabled: tab === 'security' && isSuper,
  });

  // Mutations
  const askAiMutation = useMutation({
    mutationFn: async () => (await api.post('/enterprise/ai/assistant', { question: aiQuestion })).data.data,
    onSuccess: (data) => {
      setAiAnswer(data);
      qc.invalidateQueries({ queryKey: ['ai-logs-quota'] });
      toast.success('Asisten AI menjawab dengan penyamaran PII aktif');
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const textToSqlMutation = useMutation({
    mutationFn: async () => (await api.post('/enterprise/ai/text-to-sql', { question: sqlQuestion })).data.data,
    onSuccess: (data) => {
      setSqlResult(data);
      qc.invalidateQueries({ queryKey: ['ai-logs-quota'] });
      toast.success(`Kueri baca-saja aman dijalankan (${data.rowCount} baris)`);
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const runEvalMutation = useMutation({
    mutationFn: async () => (await api.post('/enterprise/ai/evaluate', { versionTag: 'v1.0-pbd' })).data,
    onSuccess: (res) => toast.success(res.message),
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const createKeyMutation = useMutation({
    mutationFn: async () => (await api.post('/enterprise/api-keys', { name: newKeyName })).data.data,
    onSuccess: (data) => {
      setCreatedPlainKey(data.plainKeyOnce);
      setNewKeyName('');
      qc.invalidateQueries({ queryKey: ['api-keys'] });
      toast.success('Kunci API dibuat! Simpan kunci sekali tampil ini.');
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const rotateKeyMutation = useMutation({
    mutationFn: async () => (await api.post('/enterprise/security/rotate-keys', { targetVersion: 2 })).data,
    onSuccess: (res) => toast.success(res.message),
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const lockPeriodMutation = useMutation({
    mutationFn: async () => (await api.post('/enterprise/periods/lock', { periodKey: lockPeriodKey })).data,
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['period-locks'] });
      toast.success(res.message);
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const processOutboxMutation = useMutation({
    mutationFn: async () => (await api.post('/enterprise/email-outbox/process')).data,
    onSuccess: (res) => toast.success(res.message),
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const runJobMutation = useMutation({
    mutationFn: async () => (await api.post('/enterprise/jobs', { jobType: 'DAILY_SUMMARY_REBUILD' })).data,
    onSuccess: (res) => {
      refetchHealth();
      toast.success(res.message);
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const handleSemanticSearch = async () => {
    try {
      const res = await api.post('/enterprise/ai/semantic-search', { query: semanticQuery });
      setSemanticResults(res.data.data.results || []);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  const handleFulltextSearch = async () => {
    try {
      const res = await api.get('/enterprise/search/fulltext', { params: { q: ftQuery } });
      setFtResults(res.data.data || []);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-3xl navy-hero-gradient text-white p-6 sm:p-7 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full emerald-pill text-[11px] font-bold">
            <Sparkles className="w-3.5 h-3.5" /> Pusat Enterprise & Kecerdasan Buatan (Kontrak PBD)
          </span>
          <h1 className="text-2xl font-extrabold mt-2">Enterprise Command Center</h1>
          <p className="text-xs text-slate-300 mt-1">
            Asisten AI, Text-to-SQL Aman, Analitik SQL View & Window Function, Audit Hash-Chain, API Keys, Webhook HMAC, dan Pemantauan Kesehatan DB.
          </p>
        </div>

        {/* Public Weather API Cache Widget (F134) */}
        {weather && (
          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md flex items-center gap-3 shrink-0">
            <CloudSun className="w-8 h-8 text-emerald-400" />
            <div className="text-xs">
              <p className="font-bold text-white">{weather.temperatureC}°C &bull; {weather.condition}</p>
              <p className="text-[11px] text-slate-300">{weather.location}</p>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        {[
          { id: 'ai', label: 'Asisten AI & Text-to-SQL', icon: Bot, show: true },
          { id: 'analytics', label: 'Analitik SQL View & FULLTEXT', icon: BarChart3, show: true },
          { id: 'security', label: 'RBAC, Audit Hash & Enkripsi', icon: ShieldCheck, show: isSuper },
          { id: 'integrations', label: 'API Keys, Webhook, Jobs & Health', icon: Activity, show: true },
        ]
          .filter((t) => t.show)
          .map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as HubTab)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
                  tab === t.id ? 'bg-[#0A1128] text-white shadow' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-emerald-500" />
                {t.label}
              </button>
            );
          })}
      </div>

      {/* TAB 1: AI ASSISTANT, TEXT-TO-SQL, SEMANTIC SEARCH, QUOTA & EVAL */}
      {tab === 'ai' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Assistant */}
          <div className="saas-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
                <Bot className="w-4 h-4 text-emerald-600" /> Asisten AI Konteks Data & Masking PII
              </h2>
              {aiData?.quota && (
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Kuota: {aiData.quota.usedToday}/{aiData.quota.limit} hari ini
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder="Tanya tentang ketersediaan bus atau status reservasi..."
                className="flex-1 px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl"
              />
              <button
                type="button"
                onClick={() => askAiMutation.mutate()}
                disabled={askAiMutation.isPending}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Tanya AI
              </button>
            </div>
            {aiAnswer && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <p className="text-[11px] text-slate-500">
                  Tool: <strong>{aiAnswer.toolCalled}</strong> &bull; Prompt tersamarkan: <code>{aiAnswer.promptMasked}</code>
                </p>
                <p className="text-slate-800 leading-relaxed font-medium">{aiAnswer.answer}</p>
              </div>
            )}

            {/* Semantic Search */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <h3 className="text-xs font-extrabold text-[#0A1128]">Pencarian Semantik (Vektor Kosinus)</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={semanticQuery}
                  onChange={(e) => setSemanticQuery(e.target.value)}
                  placeholder="Contoh: kunjungan pabrik agroindustri kopi..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <button
                  type="button"
                  onClick={handleSemanticSearch}
                  className="px-3.5 py-2 rounded-xl bg-[#0A1128] text-white text-xs font-bold"
                >
                  Cari Makna
                </button>
              </div>
              {semanticResults.length > 0 && (
                <div className="space-y-1.5">
                  {semanticResults.map((r) => (
                    <div key={r.id} className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs flex justify-between">
                      <span>
                        <strong>{r.reservationCode}</strong> — {r.activityName} ({r.destination})
                      </span>
                      <span className="font-mono font-bold text-emerald-700">Skor: {r.similarityScore}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Safe Text-to-SQL & 20-case Evaluation */}
          <div className="saas-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" /> Text-to-SQL Baca-Saja (Whitelist VIEW)
              </h2>
              {isSuper && (
                <button
                  type="button"
                  onClick={() => runEvalMutation.mutate()}
                  className="px-3 py-1.5 rounded-lg bg-[#0A1128] text-white text-[11px] font-bold hover:bg-[#162242]"
                >
                  Uji Evaluasi 20 Soal
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={sqlQuestion}
                onChange={(e) => setSqlQuestion(e.target.value)}
                className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-xl"
              />
              <button
                type="button"
                onClick={() => textToSqlMutation.mutate()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Jalankan
              </button>
            </div>
            {sqlResult && (
              <div className="space-y-2">
                <pre className="p-3 rounded-xl bg-[#0A1128] text-emerald-300 text-[11px] overflow-x-auto">
                  {sqlResult.generatedSql}
                </pre>
                <p className="text-xs text-slate-500">Hasil: {sqlResult.rowCount} baris dari SQL VIEW.</p>
                <div className="max-h-48 overflow-auto border border-slate-200 rounded-xl">
                  <pre className="p-3 text-[11px] text-slate-700">
                    {JSON.stringify(sqlResult.rows.slice(0, 5), null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ANALYTICS FROM SQL VIEWS, WINDOW FUNCTIONS, PIVOT & FULLTEXT */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          {/* FULLTEXT Search */}
          <div className="saas-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
              <Search className="w-4 h-4 text-emerald-600" /> Pencarian Teks Penuh MySQL (FULLTEXT Relevansi)
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={ftQuery}
                onChange={(e) => setFtQuery(e.target.value)}
                placeholder="Ketik kata kunci kegiatan atau tujuan (misal: Lampung, Industri, Hortikultura)..."
                className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-xl"
              />
              <button
                type="button"
                onClick={handleFulltextSearch}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Cari FULLTEXT
              </button>
            </div>
            {ftResults.length > 0 && (
              <div className="space-y-1.5">
                {ftResults.map((r) => (
                  <div key={r.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between">
                    <span>
                      <strong>{r.reservation_code}</strong> — {r.activity_name} ({r.destination})
                    </span>
                    <span className="font-mono text-emerald-700 font-bold">
                      Relevansi: {Number(r.relevance).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Window Function Trend + Moving Average */}
            <div className="saas-card rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-[#0A1128]">
                Tren Bulanan (Window Function + Moving Average 3M)
              </h2>
              {advAnalytics?.forecastNextPeriod && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  <strong>Perkiraan Periode Berikutnya:</strong> ~{advAnalytics.forecastNextPeriod.predictedReservations} reservasi
                  <p className="text-[11px] text-emerald-700 mt-0.5">{advAnalytics.forecastNextPeriod.note}</p>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Bulan</th>
                      <th className="px-3 py-2">Jumlah</th>
                      <th className="px-3 py-2">Running Total</th>
                      <th className="px-3 py-2">Selisih</th>
                      <th className="px-3 py-2">MA 3M</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(advAnalytics?.monthlyTrend || []).map((m: Record<string, unknown>) => (
                      <tr key={String(m.periodMonth)}>
                        <td className="px-3 py-2 font-bold">{String(m.periodMonth)}</td>
                        <td className="px-3 py-2">{String(m.totalReservations)}</td>
                        <td className="px-3 py-2 font-semibold text-emerald-700">{String(m.runningTotal)}</td>
                        <td className="px-3 py-2">{String(m.diffFromPrev)} ({String(m.pctChange)}%)</td>
                        <td className="px-3 py-2">{String(m.movingAverage3M)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pivot Table & SQL View Summary */}
            <div className="saas-card rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-[#0A1128]">
                Tabel Silang (Pivot Kategori × Status dari SQL VIEW)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Kategori</th>
                      <th className="px-3 py-2">Pending</th>
                      <th className="px-3 py-2">Disetujui</th>
                      <th className="px-3 py-2">Selesai</th>
                      <th className="px-3 py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(advAnalytics?.pivotTable || []).map((p: Record<string, unknown>) => (
                      <tr key={String(p.activityType)}>
                        <td className="px-3 py-2 font-bold">{String(p.activityType)}</td>
                        <td className="px-3 py-2">{String(p.pending)}</td>
                        <td className="px-3 py-2">{String(p.approved)}</td>
                        <td className="px-3 py-2">{String(p.completed)}</td>
                        <td className="px-3 py-2 font-bold text-emerald-700">{String(p.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {viewAnalytics?.tenantSummary && (
                <p className="text-[11px] text-slate-500 pt-2">
                  Sumber: <code>vw_dashboard_tenant_summary</code> ({viewAnalytics.tenantSummary.length} tenant aktif).
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SECURITY, HASH CHAIN, ACCESS REVIEW & ENCRYPTION ROTATION */}
      {tab === 'security' && isSuper && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="saas-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Integritas Rantai Hash Audit
                </h2>
                <button
                  type="button"
                  onClick={() => verifyChain()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0A1128] text-white text-xs font-bold"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Verifikasi
                </button>
              </div>
              {chainReport && (
                <div
                  className={`p-3.5 rounded-xl border text-xs ${
                    chainReport.isIntact
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <p className="font-bold">
                    {chainReport.isIntact
                      ? 'UTUH — Tidak ditemukan manipulasi pada rantai hash log audit.'
                      : `TERDETEKSI PERUBAHAN pada ID: ${chainReport.brokenIds.join(', ')}`}
                  </p>
                  <p className="text-[11px] mt-1">Baris diperiksa: {chainReport.checkedCount}</p>
                </div>
              )}
            </div>

            <div className="saas-card rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600" /> Rotasi Kunci Enkripsi Kolom PII
              </h2>
              <p className="text-xs text-slate-600">
                Enkripsi ulang kolom data pribadi (nomor telepon & NIP/NIM) menggunakan kunci AES-256-GCM versi terbaru tanpa kehilangan data lama.
              </p>
              <button
                type="button"
                onClick={() => rotateKeyMutation.mutate()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Jalankan Rotasi Kunci (v1 → v2)
              </button>
            </div>
          </div>

          {/* Periodic Access Review Table (with Masked PII F149) */}
          <div className="saas-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-[#0A1128]">
              Tinjauan Hak Akses Berkala & Penyamaran Data (Masking PII)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Pengguna</th>
                    <th className="px-3 py-2">Peran & Tenant</th>
                    <th className="px-3 py-2">NIP/NIM (Tersamar)</th>
                    <th className="px-3 py-2">Telepon (Tersamar)</th>
                    <th className="px-3 py-2">2FA</th>
                    <th className="px-3 py-2">Terakhir Masuk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accessReview.map((u: Record<string, unknown>) => (
                    <tr key={String(u.id)}>
                      <td className="px-3 py-2 font-bold">{String(u.fullName)}</td>
                      <td className="px-3 py-2">{String(u.role)} &bull; {String(u.tenantName)}</td>
                      <td className="px-3 py-2 font-mono">{String(u.maskedNipNim)}</td>
                      <td className="px-3 py-2 font-mono">{String(u.maskedPhone)}</td>
                      <td className="px-3 py-2">{u.twoFactorEnabled ? 'Aktif' : 'Nonaktif'}</td>
                      <td className="px-3 py-2 text-slate-500">
                        {u.lastLoginAt ? formatDateTime(String(u.lastLoginAt)) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Structured Error Logs */}
          <div className="saas-card rounded-2xl p-5 space-y-2">
            <h2 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600" /> Log Kesalahan Terstruktur ({errorLogs.length})
            </h2>
            {errorLogs.length === 0 ? (
              <p className="text-xs text-slate-500">Tidak ada catatan kesalahan sistem.</p>
            ) : (
              <div className="space-y-1.5">
                {errorLogs.slice(0, 8).map((er: Record<string, unknown>) => (
                  <div key={String(er.id)} className="p-2.5 rounded-xl bg-rose-50/50 border border-rose-200 text-xs">
                    <span className="font-bold text-rose-700">[{String(er.level)}] {String(er.code)}</span> — {String(er.message)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: API KEYS, WEBHOOKS, PERIOD LOCKS, OUTBOX, JOBS & HEALTH */}
      {tab === 'integrations' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* API Keys */}
          <div className="saas-card rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
              <Key className="w-4 h-4 text-emerald-600" /> Manajemen Kunci API (Hash) & API v1/v2
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Nama integrasi / aplikasi klien..."
                className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
              <button
                type="button"
                onClick={() => createKeyMutation.mutate()}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Buat Kunci
              </button>
            </div>
            {createdPlainKey && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs">
                <p className="font-bold text-amber-900">Salin Kunci API Anda (hanya tampil sekali):</p>
                <code className="block mt-1 p-2 rounded bg-white border font-mono break-all text-[#0A1128]">
                  {createdPlainKey}
                </code>
              </div>
            )}
            <div className="space-y-1.5">
              {apiKeys.map((k: Record<string, unknown>) => (
                <div key={String(k.id)} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between">
                  <span>
                    <strong>{String(k.name)}</strong> (<code>{String(k.keyPrefix)}...</code>)
                  </span>
                  <span className={k.revokedAt ? 'text-rose-600 font-bold' : 'text-emerald-700 font-bold'}>
                    {k.revokedAt ? 'Dicabut' : 'Aktif'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* System Health & Operations */}
          {isGlobal && (
            <div className="saas-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#0A1128] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-600" /> Pemeriksaan Kesehatan & Operasional
                </h2>
                <button
                  type="button"
                  onClick={() => refetchHealth()}
                  className="text-xs font-bold text-emerald-700 hover:underline"
                >
                  Segarkan
                </button>
              </div>
              {healthData && (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="text-slate-500">Status Sistem</p>
                    <p className="font-extrabold text-emerald-800">{healthData.status}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Basis Data MySQL</p>
                    <p className="font-extrabold text-[#0A1128]">
                      {healthData.database.tableCount} Tabel ({healthData.database.latencyMs} ms)
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Memori & Uptime</p>
                    <p className="font-bold text-[#0A1128]">
                      {healthData.server.memoryUsedMb} MB &bull; {healthData.server.uptimeSeconds} dtk
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Antrean Email & Galat 24j</p>
                    <p className="font-bold text-[#0A1128]">
                      {healthData.operations.pendingEmails} email &bull; {healthData.operations.errorCount24h} galat
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => runJobMutation.mutate()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A1128] text-white text-xs font-bold"
                >
                  <Play className="w-3.5 h-3.5 text-emerald-400" /> Jalankan Job Rekap Harian
                </button>
                {isSuper && (
                  <button
                    type="button"
                    onClick={() => processOutboxMutation.mutate()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    <Mail className="w-3.5 h-3.5" /> Proses Email Outbox
                  </button>
                )}
              </div>

              {/* Period Lock Control (F44) */}
              {isSuper && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-[#0A1128] flex items-center gap-1.5">
                    <Webhook className="w-3.5 h-3.5 text-emerald-600" /> Penguncian Periode Transaksi ({periodLocks.length} periode, {webhooks.length} webhook)
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={lockPeriodKey}
                      onChange={(e) => setLockPeriodKey(e.target.value)}
                      placeholder="YYYY-MM"
                      className="w-36 px-3 py-1.5 text-xs border border-slate-200 rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => lockPeriodMutation.mutate()}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold"
                    >
                      Tutup & Kunci Periode
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
