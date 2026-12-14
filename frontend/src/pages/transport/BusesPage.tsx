import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { Bus, BusStatus } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { ConfirmModal, LoadingSkeleton, Modal } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { BusIllustration } from '../../components/ui/BusIllustration';

export function BusesPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Bus | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Bus | null>(null);

  const [code, setCode] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [name, setName] = useState('');
  const [brandModel, setBrandModel] = useState('');
  const [capacity, setCapacity] = useState(40);
  const [year, setYear] = useState(2022);
  const [status, setStatus] = useState<BusStatus>('ACTIVE');
  const [lastOdometerKm, setLastOdometerKm] = useState(0);
  const [facilitiesText, setFacilitiesText] = useState('AC Sentral, Audio, P3K');
  const [notes, setNotes] = useState('');

  const { data: buses = [], isLoading } = useQuery({
    queryKey: ['buses'],
    queryFn: async () => (await api.get('/buses')).data.data as Bus[],
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        code,
        plateNumber,
        name,
        brandModel,
        capacity: Number(capacity),
        year: Number(year),
        status,
        lastOdometerKm: Number(lastOdometerKm),
        facilities: facilitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        notes: notes || null,
      };
      if (editing) {
        await api.patch(`/buses/${editing.id}`, payload);
      } else {
        await api.post('/buses', payload);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['buses'] });
      toast.success(editing ? 'Data armada diperbarui' : 'Armada bus ditambahkan');
      setModalOpen(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/buses/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['buses'] });
      toast.success('Armada bus dihapus');
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const openCreate = () => {
    setEditing(null);
    setCode('');
    setPlateNumber('');
    setName('');
    setBrandModel('');
    setCapacity(40);
    setYear(2023);
    setStatus('ACTIVE');
    setLastOdometerKm(0);
    setFacilitiesText('AC Sentral, Audio, Bagasi, P3K');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (b: Bus) => {
    setEditing(b);
    setCode(b.code);
    setPlateNumber(b.plateNumber);
    setName(b.name);
    setBrandModel(b.brandModel);
    setCapacity(b.capacity);
    setYear(b.year);
    setStatus(b.status);
    setLastOdometerKm(b.lastOdometerKm);
    setFacilitiesText(Array.isArray(b.facilities) ? b.facilities.join(', ') : '');
    setNotes(b.notes || '');
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Manajemen Armada Bus Kampus</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Sumber daya armada bersama yang dapat dipesan seluruh program studi. Status operasional
            dihitung secara dinamis.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Armada
        </button>
      </div>

      {/* Visual Fleet Cards Gallery */}
      {!isLoading && buses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {buses.map((b) => (
            <div key={b.id} className="saas-card rounded-2xl p-4 space-y-3 hover:shadow-md transition">
              <BusIllustration
                variant="card"
                code={b.code}
                name={b.name}
                plateNumber={b.plateNumber}
                capacity={b.capacity}
                photoUrl={b.photoUrl}
              />
              <div className="flex items-center justify-between text-xs pt-1">
                <StatusBadge status={b.operationalStatus || b.status} />
                <button
                  type="button"
                  onClick={() => openEdit(b)}
                  className="font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  Edit Armada &rarr;
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <DataTable
          data={buses}
          searchPlaceholder="Cari kode bus, nama, atau nomor polisi..."
          searchFilter={(b, q) =>
            b.code.toLowerCase().includes(q) ||
            b.name.toLowerCase().includes(q) ||
            b.plateNumber.toLowerCase().includes(q)
          }
          columns={[
            {
              key: 'code',
              header: 'Kode & Nopol',
              render: (b) => (
                <div>
                  <span className="font-bold text-emerald-700">{b.code}</span>
                  <p className="text-xs text-slate-500">{b.plateNumber}</p>
                </div>
              ),
            },
            {
              key: 'name',
              header: 'Armada & Tipe',
              render: (b) => (
                <div>
                  <p className="font-semibold text-slate-900">{b.name}</p>
                  <p className="text-xs text-slate-500">
                    {b.brandModel} ({b.year})
                  </p>
                </div>
              ),
            },
            {
              key: 'capacity',
              header: 'Kapasitas',
              render: (b) => <span className="font-semibold">{b.capacity} Kursi</span>,
            },
            {
              key: 'odo',
              header: 'Odometer',
              render: (b) => (
                <span className="text-xs">{b.lastOdometerKm.toLocaleString('id-ID')} km</span>
              ),
            },
            {
              key: 'status',
              header: 'Status Operasional',
              render: (b) => <StatusBadge status={b.operationalStatus || b.status} />,
            },
            {
              key: 'actions',
              header: 'Aksi',
              render: (b) => (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(b)}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(b)}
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
        title={editing ? 'Edit Data Armada Bus' : 'Tambah Armada Bus Baru'}
        maxWidth="max-w-2xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Armada</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="BUS-05"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Polisi
              </label>
              <input
                type="text"
                required
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                placeholder="BE 7005 PL"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Bus</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Merek / Model
              </label>
              <input
                type="text"
                required
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kapasitas Kursi
              </label>
              <input
                type="number"
                required
                min={10}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tahun</label>
              <input
                type="number"
                required
                min={1995}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status Kendaraan
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BusStatus)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="ACTIVE">Aktif</option>
                <option value="MAINTENANCE">Perawatan</option>
                <option value="INACTIVE">Tidak Aktif</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kilometer Terakhir
              </label>
              <input
                type="number"
                min={0}
                value={lastOdometerKm}
                onChange={(e) => setLastOdometerKm(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Fasilitas (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={facilitiesText}
              onChange={(e) => setFacilitiesText(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              disabled={saveMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold"
            >
              Simpan Armada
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
        title="Hapus Armada Bus"
        message={`Nonaktifkan armada "${deleteTarget?.code} — ${deleteTarget?.name}"?`}
      />
    </div>
  );
}
