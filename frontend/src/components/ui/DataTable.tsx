import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { EmptyState } from './CommonUi';

export interface ColumnDef<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  data,
  columns,
  searchPlaceholder = 'Cari data...',
  searchFilter,
  pageSize = 8,
  filterSlot,
  emptyTitle = 'Data belum tersedia',
  emptyDescription = 'Belum ada entri yang cocok dengan pencarian Anda.',
}: {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  pageSize?: number;
  filterSlot?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || !searchFilter) return data;
    return data.filter((row) => searchFilter(row, q));
  }, [data, search, searchFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="saas-card rounded-3xl overflow-hidden">
      {(searchFilter || filterSlot) && (
        <div className="p-4 sm:px-6 border-b border-slate-100/90 bg-gradient-to-b from-white to-slate-50/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {searchFilter ? (
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm bg-slate-50/80 border border-slate-200/90 rounded-2xl focus:bg-white transition placeholder:text-slate-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Bersihkan pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div />
          )}
          {filterSlot && <div className="flex flex-wrap items-center gap-2">{filterSlot}</div>}
        </div>
      )}

      {paged.length === 0 ? (
        <div className="p-8">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/75">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className="px-5 sm:px-6 py-3.5 text-[11px] font-extrabold uppercase tracking-[0.07em] text-slate-500 whitespace-nowrap"
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/90 text-sm bg-white">
              {paged.map((row, idx) => (
                <tr
                  key={idx}
                  className="group hover:bg-gradient-to-r hover:from-emerald-50/45 hover:to-transparent transition-colors"
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-5 sm:px-6 py-4 text-slate-700 align-middle">
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > pageSize && (
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Menampilkan{' '}
            <strong className="text-[#0A1128] font-bold">{(currentPage - 1) * pageSize + 1}</strong>
            {' – '}
            <strong className="text-[#0A1128] font-bold">
              {Math.min(currentPage * pageSize, filtered.length)}
            </strong>{' '}
            dari <strong className="text-[#0A1128] font-bold">{filtered.length}</strong> data
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="p-1.5 rounded-xl bg-white border border-slate-200/90 hover:border-emerald-300 hover:bg-emerald-50/40 disabled:opacity-40 transition shadow-sm"
            >
              <ChevronLeft className="w-4 h-4 text-[#0A1128]" />
            </button>
            <span className="px-3 py-1 rounded-xl bg-[#0A1128] text-white font-bold tabular-nums shadow-sm">
              {currentPage} <span className="text-slate-400 font-normal">/</span> {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-xl bg-white border border-slate-200/90 hover:border-emerald-300 hover:bg-emerald-50/40 disabled:opacity-40 transition shadow-sm"
            >
              <ChevronRight className="w-4 h-4 text-[#0A1128]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
