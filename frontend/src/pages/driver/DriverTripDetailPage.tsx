import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bus, MapPin, Phone, User, Users } from 'lucide-react';
import { api } from '../../services/api';
import { TripLog } from '../../types';
import { LoadingSkeleton } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime } from '../../utils/format';

export function DriverTripDetailPage() {
  const { id } = useParams();

  const { data: trips = [], isLoading } = useQuery({
    queryKey: ['driver-assignments'],
    queryFn: async () => (await api.get('/driver/assignments')).data.data as TripLog[],
  });

  if (isLoading) return <LoadingSkeleton rows={4} />;

  const trip = trips.find((t) => String(t.id) === id);

  if (!trip) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <p className="text-sm font-semibold text-slate-700">Data perjalanan tidak ditemukan.</p>
        <Link
          to="/driver/assignments"
          className="inline-block mt-4 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
        >
          Kembali ke Jadwal Tugas
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/driver/assignments"
          className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              {trip.reservation?.reservationCode}
            </h1>
            <StatusBadge status={trip.status} />
          </div>
          <p className="text-sm text-slate-500">{trip.reservation?.activityName}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-50">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-emerald-600" />
              Program Studi Pemesan
            </p>
            <p className="font-bold text-slate-900 mt-1">{trip.reservation?.tenant?.name}</p>
            <p className="text-xs text-slate-600 mt-1 flex items-center gap-1">
              <Phone className="w-3 h-3" />
              PIC: {trip.reservation?.picName} ({trip.reservation?.picPhone})
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Bus className="w-3.5 h-3.5 text-emerald-600" />
              Armada Ditugaskan
            </p>
            <p className="font-bold text-slate-900 mt-1">
              {trip.bus?.code} — {trip.bus?.name}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Nopol: {trip.bus?.plateNumber} &bull; Kapasitas {trip.bus?.capacity} Kursi
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              Titik Berangkat & Tujuan
            </p>
            <p className="font-semibold text-slate-900 mt-1">
              {trip.reservation?.departurePoint} &rarr; {trip.reservation?.destination}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              Jadwal & Peserta
            </p>
            <p className="font-semibold text-slate-900 mt-1">
              {trip.reservation?.departureTime
                ? formatDateTime(trip.reservation.departureTime)
                : '-'}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              {trip.reservation?.participantCount} Orang Peserta
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Link
            to="/driver/checklist"
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
          >
            Buka Checklist Kendaraan
          </Link>
          <Link
            to="/driver/assignments"
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
          >
            Kelola Status Trip
          </Link>
        </div>
      </div>
    </div>
  );
}
