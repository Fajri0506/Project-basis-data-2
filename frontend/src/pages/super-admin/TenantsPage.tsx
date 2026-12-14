import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Power } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { StudyProgram, Tenant } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton, Modal } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function TenantsPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);

  const [studyProgramId, setStudyProgramId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [createAdmin, setCreateAdmin] = useState(true);
  const [adminFullName, setAdminFullName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('Password123!');

  const { data: tenants = [], isLoading } = useQuery({
    queryKey: ['tenants'],
    queryFn: async () => (await api.get('/tenants')).data.data as Tenant[],
  });

  const { data: studyPrograms = [] } = useQuery({
    queryKey: ['study-programs'],
    queryFn: async () => (await api.get('/study-programs')).data.data as StudyProgram[],
  });

  const unboardedPrograms = studyPrograms.filter((sp) => !sp.tenant);

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/tenants', {
        studyProgramId: Number(studyProgramId),
        code,
        name,
        slug,
        contactEmail,
        contactPhone: contactPhone || null,
        ...(createAdmin
          ? {
              adminUser: {
                fullName: adminFullName,
                email: adminEmail,
                password: adminPassword,
              },
            }
          : {}),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tenants'] });
      qc.invalidateQueries({ queryKey: ['study-programs'] });
      toast.success('Tenant program studi berhasil di-onboarding');
      setModalOpen(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (t: Tenant) => {
      const nextStatus = t.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await api.patch(`/tenants/${t.id}`, { status: nextStatus });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tenants'] });
      toast.success('Status tenant berhasil diperbarui');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const openOnboarding = () => {
    const first = unboardedPrograms[0];
    setStudyProgramId(first ? String(first.id) : '');
    setCode(first ? `TENANT-${first.code}` : '');
    setName(first ? `Prodi ${first.degreeLevel} ${first.name}` : '');
    setSlug(first ? `${first.degreeLevel}-${first.code}`.toLowerCase() : '');
    setContactEmail('');
    setContactPhone('');
    setAdminFullName('');
    setAdminEmail('');
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Manajemen & Onboarding Tenant</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Setiap program studi dikelola sebagai tenant terisolasi pada satu database bersama.
          </p>
        </div>
        <button
          type="button"
          onClick={openOnboarding}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Onboarding Tenant Baru
        </button>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <DataTable
          data={tenants}
          searchPlaceholder="Cari kode, nama tenant, atau email..."
          searchFilter={(row, q) =>
            row.code.toLowerCase().includes(q) ||
            row.name.toLowerCase().includes(q) ||
            row.contactEmail.toLowerCase().includes(q)
          }
          columns={[
            {
              key: 'code',
              header: 'Kode Tenant',
              render: (t) => <span className="font-bold text-emerald-700">{t.code}</span>,
            },
            {
              key: 'name',
              header: 'Nama Tenant / Program Studi',
              render: (t) => (
                <div>
                  <p className="font-semibold text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.contactEmail}</p>
                </div>
              ),
            },
            {
              key: 'stats',
              header: 'Pengguna & Reservasi',
              render: (t) => (
                <div className="text-xs text-slate-600">
                  <p>{t._count?.users ?? 0} Akun</p>
                  <p>{t._count?.reservations ?? 0} Reservasi</p>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (t) => <StatusBadge status={t.status} />,
            },
            {
              key: 'actions',
              header: 'Aktivasi',
              render: (t) => (
                <button
                  type="button"
                  onClick={() => toggleStatusMutation.mutate(t)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    t.status === 'ACTIVE'
                      ? 'border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100'
                      : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {t.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Onboarding Tenant Program Studi"
        maxWidth="max-w-2xl"
      >
        {unboardedPrograms.length === 0 ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
            Seluruh Program Studi yang ada sudah memiliki Tenant. Silakan tambahkan Program Studi
            baru terlebih dahulu di menu Program Studi.
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Program Studi
              </label>
              <select
                required
                value={studyProgramId}
                onChange={(e) => {
                  setStudyProgramId(e.target.value);
                  const sp = unboardedPrograms.find((x) => String(x.id) === e.target.value);
                  if (sp) {
                    setCode(`TENANT-${sp.code}`);
                    setName(`Prodi ${sp.degreeLevel} ${sp.name}`);
                    setSlug(`${sp.degreeLevel}-${sp.code}`.toLowerCase());
                  }
                }}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {unboardedPrograms.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.code} — {sp.degreeLevel} {sp.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Tenant</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Slug URL</label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Tenant</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Kontak Prodi
                </label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  No. Telepon
                </label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 mb-3">
                <input
                  type="checkbox"
                  checked={createAdmin}
                  onChange={(e) => setCreateAdmin(e.target.checked)}
                />
                Sekaligus Buat Akun Admin Program Studi Awal
              </label>

              {createAdmin && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nama Admin Prodi
                    </label>
                    <input
                      type="text"
                      required
                      value={adminFullName}
                      onChange={(e) => setAdminFullName(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Email Login
                    </label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Password Awal
                    </label>
                    <input
                      type="text"
                      required
                      minLength={8}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700 font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold"
              >
                {createMutation.isPending ? 'Memproses...' : 'Onboarding Tenant'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
