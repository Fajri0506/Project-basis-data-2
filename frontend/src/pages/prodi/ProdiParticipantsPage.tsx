import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { ParticipantRole, Reservation, ReservationParticipant } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton, Modal } from '../../components/ui/CommonUi';

export function ProdiParticipantsPage() {
  const qc = useQueryClient();
  const [selectedResId, setSelectedResId] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [identifierNumber, setIdentifierNumber] = useState('');
  const [participantRole, setParticipantRole] = useState<ParticipantRole>('MAHASISWA');
  const [phone, setPhone] = useState('');

  const { data: reservations = [], isLoading: loadingRes } = useQuery({
    queryKey: ['prodi-reservations-select'],
    queryFn: async () => (await api.get('/reservations', { params: { limit: 100 } })).data.data as Reservation[],
  });

  useEffect(() => {
    if (!selectedResId && reservations.length > 0) {
      setSelectedResId(String(reservations[0].id));
    }
  }, [reservations, selectedResId]);

  const { data: participants = [], isLoading: loadingPart } = useQuery({
    queryKey: ['reservation-participants', selectedResId],
    queryFn: async () =>
      (await api.get(`/reservations/${selectedResId}/participants`)).data
        .data as ReservationParticipant[],
    enabled: !!selectedResId,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/reservations/${selectedResId}/participants`, {
        fullName,
        identifierNumber,
        participantRole,
        phone: phone || null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservation-participants', selectedResId] });
      toast.success('Peserta berhasil ditambahkan');
      setFullName('');
      setIdentifierNumber('');
      setPhone('');
      setModalOpen(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (participantId: number) => {
      await api.delete(`/reservations/${selectedResId}/participants/${participantId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservation-participants', selectedResId] });
      toast.success('Peserta dihapus dari daftar');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Daftar Peserta Kegiatan</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola mahasiswa, dosen pembimbing, dan teknisi peserta per reservasi program studi.
          </p>
        </div>
        {selectedResId && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Tambah Peserta
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
          Pilih Reservasi Kegiatan Program Studi
        </label>
        {loadingRes ? (
          <LoadingSkeleton rows={1} />
        ) : (
          <select
            value={selectedResId}
            onChange={(e) => setSelectedResId(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
          >
            {reservations.map((r) => (
              <option key={r.id} value={r.id}>
                {r.reservationCode} — {r.activityName} ({r.participantCount} Kuota)
              </option>
            ))}
          </select>
        )}
      </div>

      {loadingPart ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <DataTable
          data={participants}
          searchPlaceholder="Cari nama atau NIM/NIP peserta..."
          searchFilter={(p, q) =>
            p.fullName.toLowerCase().includes(q) || p.identifierNumber.toLowerCase().includes(q)
          }
          emptyTitle="Belum ada peserta terdaftar"
          emptyDescription="Tambahkan daftar mahasiswa dan dosen pembimbing untuk kegiatan ini."
          columns={[
            {
              key: 'name',
              header: 'Nama Peserta',
              render: (p) => <span className="font-semibold text-slate-900">{p.fullName}</span>,
            },
            {
              key: 'idNum',
              header: 'NIM / NIP',
              render: (p) => <span className="text-xs font-mono">{p.identifierNumber}</span>,
            },
            {
              key: 'role',
              header: 'Peran',
              render: (p) => (
                <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700">
                  {p.participantRole}
                </span>
              ),
            },
            {
              key: 'phone',
              header: 'Kontak',
              render: (p) => <span className="text-xs">{p.phone || '-'}</span>,
            },
            {
              key: 'actions',
              header: 'Aksi',
              render: (p) => (
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(p.id)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              ),
            },
          ]}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Peserta Baru">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NIM / NIP</label>
              <input
                type="text"
                required
                value={identifierNumber}
                onChange={(e) => setIdentifierNumber(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Peran</label>
              <select
                value={participantRole}
                onChange={(e) => setParticipantRole(e.target.value as ParticipantRole)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="MAHASISWA">Mahasiswa</option>
                <option value="DOSEN_PEMBIMBING">Dosen Pembimbing</option>
                <option value="TEKNISI">Teknisi</option>
                <option value="TAMU">Tamu</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">No. HP/WA</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={addMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold"
            >
              Simpan Peserta
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
