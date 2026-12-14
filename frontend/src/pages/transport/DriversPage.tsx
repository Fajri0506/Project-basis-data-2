import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { DriverProfile, DriverStatus } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton, Modal } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateOnly } from '../../utils/format';

export function DriversPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DriverProfile | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseType, setLicenseType] = useState('B2 Umum');
  const [licenseExpiry, setLicenseExpiry] = useState('2028-12-31');
  const [experienceYears, setExperienceYears] = useState(3);
  const [status, setStatus] = useState<DriverStatus>('AVAILABLE');

  const { data: drivers = [], isLoading } = useQuery({
    queryKey: ['drivers'],
    queryFn: async () => (await api.get('/drivers')).data.data as DriverProfile[],
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        await api.patch(`/drivers/${editing.id}`, {
          fullName,
          phone,
          licenseNumber,
          licenseType,
          licenseExpiry: new Date(licenseExpiry).toISOString(),
          experienceYears: Number(experienceYears),
          status,
        });
      } else {
        await api.post('/drivers', {
          fullName,
          email,
          phone,
          employeeCode,
          licenseNumber,
          licenseType,
          licenseExpiry: new Date(licenseExpiry).toISOString(),
          experienceYears: Number(experienceYears),
          status,
          password: 'Password123!',
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['drivers'] });
      toast.success(editing ? 'Data sopir diperbarui' : 'Sopir baru ditambahkan');
      setModalOpen(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const openCreate = () => {
    setEditing(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setEmployeeCode('');
    setLicenseNumber('');
    setLicenseType('B2 Umum');
    setLicenseExpiry('2028-12-31');
    setExperienceYears(3);
    setStatus('AVAILABLE');
    setModalOpen(true);
  };

  const openEdit = (d: DriverProfile) => {
    setEditing(d);
    setFullName(d.user?.fullName || '');
    setEmail(d.user?.email || '');
    setPhone(d.user?.phone || '');
    setEmployeeCode(d.employeeCode);
    setLicenseNumber(d.licenseNumber);
    setLicenseType(d.licenseType);
    setLicenseExpiry(new Date(d.licenseExpiry).toISOString().slice(0, 10));
    setExperienceYears(d.experienceYears);
    setStatus(d.status);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Data Sopir Bus Kampus</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola data pengemudi, nomor SIM, masa berlaku, dan kesiapan penugasan.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Sopir
        </button>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <DataTable
          data={drivers}
          searchPlaceholder="Cari nama sopir, kode pegawai, atau nomor SIM..."
          searchFilter={(d, q) =>
            (d.user?.fullName || '').toLowerCase().includes(q) ||
            d.employeeCode.toLowerCase().includes(q) ||
            d.licenseNumber.toLowerCase().includes(q)
          }
          columns={[
            {
              key: 'code',
              header: 'Kode',
              render: (d) => <span className="font-bold text-emerald-700">{d.employeeCode}</span>,
            },
            {
              key: 'name',
              header: 'Nama & Kontak',
              render: (d) => (
                <div>
                  <p className="font-semibold text-slate-900">{d.user?.fullName}</p>
                  <p className="text-xs text-slate-500">
                    {d.user?.email} &bull; {d.user?.phone || '-'}
                  </p>
                </div>
              ),
            },
            {
              key: 'license',
              header: 'SIM & Masa Berlaku',
              render: (d) => (
                <div className="text-xs">
                  <p className="font-semibold">
                    {d.licenseType} ({d.licenseNumber})
                  </p>
                  <p className="text-slate-500">Berlaku s.d. {formatDateOnly(d.licenseExpiry)}</p>
                </div>
              ),
            },
            {
              key: 'trips',
              header: 'Pengalaman / Tugas',
              render: (d) => (
                <span className="text-xs">
                  {d.experienceYears} thn &bull; {d._count?.tripLogs ?? 0} trip
                </span>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (d) => <StatusBadge status={d.status} />,
            },
            {
              key: 'actions',
              header: 'Aksi',
              render: (d) => (
                <button
                  type="button"
                  onClick={() => openEdit(d)}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Data Sopir' : 'Tambah Sopir Baru (Password: Password123!)'}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">No. HP/WA</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            {!editing && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Login
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kode Sopir
                  </label>
                  <input
                    type="text"
                    required
                    value={employeeCode}
                    onChange={(e) => setEmployeeCode(e.target.value.toUpperCase())}
                    placeholder="DRV-005"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor SIM</label>
              <input
                type="text"
                required
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis SIM</label>
              <input
                type="text"
                required
                value={licenseType}
                onChange={(e) => setLicenseType(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Masa Berlaku SIM
              </label>
              <input
                type="date"
                required
                value={licenseExpiry}
                onChange={(e) => setLicenseExpiry(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DriverStatus)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="AVAILABLE">Tersedia</option>
                <option value="ON_DUTY">Sedang Bertugas</option>
                <option value="OFF_DUTY">Libur / Off</option>
                <option value="INACTIVE">Tidak Aktif</option>
              </select>
            </div>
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
              Simpan Data Sopir
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
