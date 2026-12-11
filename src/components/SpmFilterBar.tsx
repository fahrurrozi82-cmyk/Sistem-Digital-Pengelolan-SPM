import React from 'react';
import { Search, X, Filter, ArrowUpDown } from 'lucide-react';
import { SpmFilterState } from '../types/spm';

interface SpmFilterBarProps {
  filter: SpmFilterState;
  fiscalYear: number;
  onChangeFilter: (newFilter: SpmFilterState) => void;
  onResetFilter: () => void;
  availableJenisList: string[];
  totalMatches: number;
  totalRecords: number;
}

export const SpmFilterBar: React.FC<SpmFilterBarProps> = ({
  filter,
  fiscalYear,
  onChangeFilter,
  onResetFilter,
  availableJenisList,
  totalMatches,
  totalRecords,
}) => {
  const hasActiveFilters =
    filter.searchQuery.trim() !== '' ||
    filter.jenisSpm !== 'all' ||
    filter.statusSp2d !== 'all' ||
    filter.statusSpj !== 'all' ||
    filter.bulan !== 'all';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 mb-4 shadow-2xs">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        {/* Search Bar */}
        <div className="w-full md:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filter.searchQuery}
            onChange={(e) => onChangeFilter({ ...filter, searchQuery: e.target.value })}
            placeholder="Cari No SPM, No SP2D, uraian kegiatan, atau nama PPK..."
            className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
          />
          {filter.searchQuery && (
            <button
              type="button"
              onClick={() => onChangeFilter({ ...filter, searchQuery: '' })}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Jenis SPM */}
        <div className="w-full md:col-span-3">
          <select
            aria-label="Filter Jenis SPM"
            value={filter.jenisSpm}
            onChange={(e) => onChangeFilter({ ...filter, jenisSpm: e.target.value })}
            className="w-full py-2 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer"
          >
            <option value="all">Semua Jenis SPM</option>
            {availableJenisList.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>
        </div>

        {/* Filter Bulan */}
        <div className="w-full md:col-span-2">
          <select
            aria-label="Filter Bulan"
            value={filter.bulan}
            onChange={(e) => onChangeFilter({ ...filter, bulan: e.target.value })}
            className="w-full py-2 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer"
          >
            <option value="all">Semua Bulan ({fiscalYear})</option>
            <option value="01">Januari {fiscalYear}</option>
            <option value="02">Februari {fiscalYear}</option>
            <option value="03">Maret {fiscalYear}</option>
            <option value="04">April {fiscalYear}</option>
            <option value="05">Mei {fiscalYear}</option>
            <option value="06">Juni {fiscalYear}</option>
            <option value="07">Juli {fiscalYear}</option>
            <option value="08">Agustus {fiscalYear}</option>
            <option value="09">September {fiscalYear}</option>
            <option value="10">Oktober {fiscalYear}</option>
            <option value="11">November {fiscalYear}</option>
            <option value="12">Desember {fiscalYear}</option>
          </select>
        </div>

        {/* Filter Status SPJ & Dokumen */}
        <div className="w-full md:col-span-3">
          <select
            aria-label="Filter Status SPJ"
            value={filter.statusSpj}
            onChange={(e) =>
              onChangeFilter({ ...filter, statusSpj: e.target.value as SpmFilterState['statusSpj'] })
            }
            className="w-full py-2 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer"
          >
            <option value="all">Status SPJ: Semua</option>
            <option value="has_link">Memiliki Link Google Drive</option>
            <option value="no_link">Belum Ada Link Drive</option>
            <option value="has_file">Ada Dokumen Upload Lokal</option>
            <option value="fisik_lengkap">Dokumen Fisik Lengkap</option>
            <option value="rekap_lengkap">Rekap GUP Selesai</option>
          </select>
        </div>
      </div>

      {/* Secondary Bar: Sorting, Counts & Clear button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-slate-700">
            Menampilkan <strong className="text-slate-900 font-mono tabular-nums">{totalMatches}</strong> dari{' '}
            <span className="font-mono tabular-nums">{totalRecords}</span> SPM
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilter}
              className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-medium cursor-pointer"
            >
              <X className="w-3 h-3" />
              Reset Filter
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-slate-500 flex items-center gap-1 shrink-0 whitespace-nowrap">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" /> Urutkan:
          </span>
          <select
            aria-label="Urutkan SPM"
            value={`${filter.sortBy}-${filter.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split('-') as [
                SpmFilterState['sortBy'],
                SpmFilterState['sortOrder']
              ];
              onChangeFilter({ ...filter, sortBy, sortOrder });
            }}
            className="flex-1 sm:flex-initial py-1.5 sm:py-1 px-2.5 bg-white border border-slate-200 rounded-md text-slate-700 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-700 cursor-pointer"
          >
            <option value="no-asc">No Urut (1 &rarr; {totalRecords || 1})</option>
            <option value="no-desc">No Urut (Terbaru &rarr; 1)</option>
            <option value="tanggalSpm-desc">Tanggal SPM (Terbaru)</option>
            <option value="tanggalSpm-asc">Tanggal SPM (Terlama)</option>
            <option value="jumlahPembayaran-desc">Nilai Pembayaran (Terbesar)</option>
            <option value="jumlahPembayaran-asc">Nilai Pembayaran (Terkecil)</option>
            <option value="noSpm-asc">No SPM (A-Z)</option>
          </select>
        </div>
      </div>
    </div>
  );
};
