import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Info, Shield } from 'lucide-react';
import { api } from '../services/api';
import { Bus, CalendarEvent } from '../types';
import { LoadingSkeleton, Modal } from './ui/CommonUi';
import { formatDateTime } from '../utils/format';

type CalendarView = 'month' | 'week' | 'day';

const EVENT_COLORS: Record<string, string> = {
  APPROVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  IN_USE: 'bg-[#0A1128] text-white border-[#0A1128]',
  COMPLETED: 'bg-slate-100 text-[#0A1128] border-slate-300',
  MAINTENANCE: 'bg-orange-50 text-orange-800 border-orange-200',
  UNAVAILABLE: 'bg-slate-200/80 text-slate-700 border-slate-300',
};

export function ReservationCalendar({ title = 'Kalender Ketersediaan Armada Bus' }: { title?: string }) {
  const [view, setView] = useState<CalendarView>('month');
  const [cursorDate, setCursorDate] = useState<Date>(new Date());
  const [selectedBusId, setSelectedBusId] = useState<string>('');
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const { data: buses } = useQuery({
    queryKey: ['buses-filter'],
    queryFn: async () => {
      const res = await api.get('/buses');
      return res.data.data as Bus[];
    },
  });

  const range = useMemo(() => {
    if (view === 'month') {
      const mStart = startOfMonth(cursorDate);
      const mEnd = endOfMonth(cursorDate);
      return {
        start: startOfWeek(mStart, { weekStartsOn: 1 }),
        end: endOfWeek(mEnd, { weekStartsOn: 1 }),
      };
    }
    if (view === 'week') {
      return {
        start: startOfWeek(cursorDate, { weekStartsOn: 1 }),
        end: endOfWeek(cursorDate, { weekStartsOn: 1 }),
      };
    }
    const dayStart = new Date(cursorDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(cursorDate);
    dayEnd.setHours(23, 59, 59, 999);
    return { start: dayStart, end: dayEnd };
  }, [view, cursorDate]);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['calendar-events', range.start.toISOString(), range.end.toISOString(), selectedBusId],
    queryFn: async () => {
      const params: Record<string, string> = {
        start: range.start.toISOString(),
        end: range.end.toISOString(),
      };
      if (selectedBusId) params.busId = selectedBusId;
      const res = await api.get('/reservations/calendar', { params });
      return res.data.data as CalendarEvent[];
    },
  });

  const daysList = useMemo(() => {
    const days: Date[] = [];
    let d = new Date(range.start);
    while (d <= range.end) {
      days.push(new Date(d));
      d = addDays(d, 1);
    }
    return days;
  }, [range]);

  const navigatePeriod = (dir: -1 | 1) => {
    if (view === 'month') {
      setCursorDate((d) => (dir === 1 ? addMonths(d, 1) : subMonths(d, 1)));
    } else if (view === 'week') {
      setCursorDate((d) => (dir === 1 ? addWeeks(d, 1) : subWeeks(d, 1)));
    } else {
      setCursorDate((d) => (dir === 1 ? addDays(d, 1) : subDays(d, 1)));
    }
  };

  const getEventsForDay = (day: Date) => {
    const dayStart = new Date(day);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(day);
    dayEnd.setHours(23, 59, 59, 999);
    return events.filter((ev) => {
      const s = new Date(ev.start);
      const e = new Date(ev.end);
      return s <= dayEnd && e >= dayStart;
    });
  };

  const getBadgeStyle = (ev: CalendarEvent) => {
    if (ev.kind === 'UNAVAILABLE_SLOT') return EVENT_COLORS.UNAVAILABLE;
    if (ev.kind === 'MAINTENANCE') return EVENT_COLORS.MAINTENANCE;
    return EVENT_COLORS[ev.statusCategory] || EVENT_COLORS.APPROVED;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#0A1128]">{title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pantau jadwal terkonfirmasi, armada aktif digunakan, dan jadwal perawatan bus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedBusId}
            onChange={(e) => setSelectedBusId(e.target.value)}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-[#0A1128] focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
          >
            <option value="">Semua Armada Bus</option>
            {(buses || []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-sm">
            {(['month', 'week', 'day'] as CalendarView[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition ${
                  view === v
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-[#0A1128]/70 hover:bg-slate-50'
                }`}
              >
                {v === 'month' ? 'Bulanan' : v === 'week' ? 'Mingguan' : 'Harian'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Legenda Status */}
      <div className="saas-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#0A1128]/80">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-500" />
            Reservasi Terkonfirmasi
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#0A1128]" />
            Bus Sedang Digunakan
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-orange-500" />
            Jadwal Perawatan
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-slate-400" />
            Slot Terpakai Tenant Lain (Anonim)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigatePeriod(-1)}
            className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 text-[#0A1128]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCursorDate(new Date())}
            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-50 border border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 text-[#0A1128]"
          >
            Hari Ini
          </button>
          <span className="text-sm font-extrabold text-[#0A1128] min-w-[150px] text-center">
            {format(cursorDate, view === 'day' ? 'dd MMMM yyyy' : 'MMMM yyyy', { locale: localeId })}
          </span>
          <button
            type="button"
            onClick={() => navigatePeriod(1)}
            className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 text-[#0A1128]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : view === 'day' ? (
        <div className="saas-card rounded-2xl p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#0A1128] flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-emerald-600" />
            Jadwal Tanggal {format(cursorDate, 'EEEE, dd MMMM yyyy', { locale: localeId })}
          </h3>
          {getEventsForDay(cursorDate).length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Seluruh armada aktif tersedia pada tanggal ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {getEventsForDay(cursorDate).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedEvent(ev)}
                  className={`w-full text-left p-4 rounded-xl border transition hover:shadow-sm ${getBadgeStyle(ev)}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm">{ev.title}</span>
                    <span className="text-xs font-semibold">
                      {ev.buses.map((b) => b.code).join(', ') || 'Armada'}
                    </span>
                  </div>
                  <p className="text-xs mt-1 opacity-85">
                    {formatDateTime(ev.start)} — {formatDateTime(ev.end)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="saas-card rounded-2xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-[#0A1128]/[0.03]">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => (
              <div
                key={day}
                className="py-3 text-center text-[11px] font-bold uppercase tracking-wider text-[#0A1128]/70"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {daysList.map((day) => {
              const dayEvents = getEventsForDay(day);
              const isToday = isSameDay(day, new Date());
              const inMonth = view === 'week' || isSameMonth(day, cursorDate);
              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-[115px] p-2 ${inMonth ? 'bg-white' : 'bg-slate-50/70 text-slate-400'}`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${
                        isToday ? 'bg-emerald-600 text-white shadow-sm' : 'text-[#0A1128]'
                      }`}
                    >
                      {format(day, 'd')}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[10px] font-semibold text-slate-400">
                        {dayEvents.length} jadwal
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className={`w-full text-left px-2 py-1 rounded-lg border text-[11px] font-semibold truncate block ${getBadgeStyle(ev)}`}
                      >
                        {ev.buses[0]?.code ? `[${ev.buses[0].code}] ` : ''}
                        {ev.title}
                      </button>
                    ))}
                    {dayEvents.length > 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCursorDate(day);
                          setView('day');
                        }}
                        className="text-[11px] font-bold text-emerald-700 hover:underline px-1"
                      >
                        +{dayEvents.length - 3} lainnya
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Modal
        open={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        title="Detail Jadwal Kalender"
      >
        {selectedEvent && (
          <div className="space-y-4 text-sm">
            {selectedEvent.kind === 'UNAVAILABLE_SLOT' ? (
              <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 flex items-start gap-3">
                <Shield className="w-5 h-5 text-[#0A1128] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#0A1128]">Slot Ketidaktersediaan (Tenant Lain)</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Sesuai kebijakan isolasi multi-tenant, detail kegiatan, nama peserta, dan
                    dokumen program studi lain disembunyikan. Hanya status ketersediaan armada
                    yang ditampilkan.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-3">
                <Info className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#0A1128]">{selectedEvent.title}</p>
                  {selectedEvent.reservationCode && (
                    <p className="text-xs text-emerald-700 font-bold mt-0.5">
                      Kode: {selectedEvent.reservationCode}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-slate-500">Waktu Mulai</p>
                <p className="font-bold text-[#0A1128] mt-0.5">
                  {formatDateTime(selectedEvent.start)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-slate-500">Waktu Selesai</p>
                <p className="font-bold text-[#0A1128] mt-0.5">
                  {formatDateTime(selectedEvent.end)}
                </p>
              </div>
              {selectedEvent.tenantName && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-slate-500">Program Studi</p>
                  <p className="font-bold text-[#0A1128] mt-0.5">{selectedEvent.tenantName}</p>
                </div>
              )}
              {selectedEvent.destination && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-slate-500">Tujuan</p>
                  <p className="font-bold text-[#0A1128] mt-0.5">{selectedEvent.destination}</p>
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2">Armada Terkait</p>
              <div className="space-y-1.5">
                {selectedEvent.buses.map((b) => (
                  <div
                    key={b.id}
                    className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between"
                  >
                    <span className="font-bold text-[#0A1128]">
                      {b.code} — {b.name}
                    </span>
                    {b.driverName && <span className="text-slate-500">Sopir: {b.driverName}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
