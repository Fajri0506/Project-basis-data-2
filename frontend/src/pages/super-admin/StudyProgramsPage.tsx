import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { Department, StudyProgram } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { ConfirmModal, LoadingSkeleton, Modal } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function StudyProgramsPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudyProgram | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudyProgram | null>(null);

  const [departmentId, setDepartmentId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [degreeLevel, setDegreeLevel] = useState('D4');
  const [accreditation, setAccreditation] = useState('Baik Sekali');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['study-programs'],
    queryFn: async () => (await api.get('/study-programs')).data.data as StudyProgram[],
  });

  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => (await api.get('/departments')).data.data as Department[],
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        departmentId: Number(departmentId),
        code,
        name,
        degreeLevel,
        accreditation: accreditation || null,
      };
      if (editing) {
        await api.patch(`/study-programs/${editing.id}`, payload);
      } else {
        await api.post('/study-programs', payload);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['study-programs'] });
      toast.success(editing ? 'Program studi diperbarui' : 'Program studi ditambahkan');
      setModalOpen(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/study-programs/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['study-programs'] });
      toast.success('Program studi dihapus');
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const openCreate = () => {
    setEditing(null);
    setDepartmentId(departments[0]?.id ? String(departments[0].id) : '');
    setCode('');
    setName('');
    setDegreeLevel('D4');
    setAccreditation('Baik Sekali');
    setModalOpen(true);
  };

  const openEdit = (sp: StudyProgram) => {
    setEditing(sp);
    setDepartmentId(String(sp.departmentId));
    setCode(sp.code);
    setName(sp.name);
    setDegreeLevel(sp.degreeLevel);
    setAccreditation(sp.accreditation || '');
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Manajemen Program Studi</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Daftar program studi di bawah jurusan yang dapat di-onboarding sebagai tenant.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Prodi
        </button>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <DataTable
          data={items}
          searchPlaceholder="Cari kode atau nama prodi..."
          searchFilter={(row, q) =>
            row.code.toLowerCase().includes(q) || row.name.toLowerCase().includes(q)
          }
          columns={[
            {
              key: 'code',
              header: 'Kode',
              render: (sp) => <span className="font-bold text-emerald-700">{sp.code}</span>,
            },
            {
              key: 'name',
              header: 'Program Studi',
              render: (sp) => (
                <div>
                  <p className="font-semibold text-slate-900">
                    {sp.degreeLevel} {sp.name}
                  </p>
                  <p className="text-xs text-slate-500">{sp.department?.name}</p>
                </div>
              ),
            },
            {
              key: 'accreditation',
              header: 'Akreditasi',
              render: (sp) => <span>{sp.accreditation || '-'}</span>,
            },
            {
              key: 'tenant',
              header: 'Status Tenant',
              render: (sp) =>
                sp.tenant ? (
                  <StatusBadge status={sp.tenant.status} />
                ) : (
                  <span className="text-xs text-slate-400">Belum di-onboarding</span>
                ),
            },
            {
              key: 'actions',
              header: 'Aksi',
              render: (sp) => (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(sp)}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(sp)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Program Studi' : 'Tambah Program Studi'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jurusan</label>
            <select
              required
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              <option value="">Pilih Jurusan...</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Prodi</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jenjang</label>
              <select
                value={degreeLevel}
                onChange={(e) => setDegreeLevel(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="D2">D2</option>
                <option value="D3">D3</option>
                <option value="D4">D4</option>
                <option value="S1">S1</option>
                <option value="S2">S2</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Program Studi
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Akreditasi</label>
            <input
              type="text"
              value={accreditation}
              onChange={(e) => setAccreditation(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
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
              disabled={saveMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        isLoading={deleteMutation.isPending}
        danger
        title="Hapus Program Studi"
        message={`Hapus program studi "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
