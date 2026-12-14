import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { SystemSetting } from '../../types';
import { LoadingSkeleton } from '../../components/ui/CommonUi';

export function SettingsPage() {
  const qc = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});

  const { data: settings = [], isLoading } = useQuery({
    queryKey: ['system-settings'],
    queryFn: async () => (await api.get('/settings')).data.data as SystemSetting[],
  });

  useEffect(() => {
    const map: Record<string, string> = {};
    settings.forEach((s) => {
      map[s.settingKey] = s.settingValue;
    });
    setValues(map);
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = Object.entries(values).map(([settingKey, settingValue]) => ({
        settingKey,
        settingValue,
      }));
      await api.patch('/settings', { settings: payload });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['system-settings'] });
      toast.success('Pengaturan aplikasi berhasil diperbarui');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pengaturan Aplikasi</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Konfigurasi parameter operasional termasuk buffer waktu antarperjalanan.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate();
        }}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5"
      >
        {settings.map((s) => (
          <div key={s.id} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0">
            <label className="block text-sm font-bold text-slate-900">{s.settingKey}</label>
            {s.description && <p className="text-xs text-slate-500 mt-0.5 mb-2">{s.description}</p>}
            <input
              type="text"
              value={values[s.settingKey] ?? ''}
              onChange={(e) =>
                setValues((prev) => ({
                  ...prev,
                  [s.settingKey]: e.target.value,
                }))
              }
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
        ))}

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" />
            {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>
    </div>
  );
}
