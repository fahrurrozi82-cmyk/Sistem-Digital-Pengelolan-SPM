import React from 'react';
import {
  FileText,
  Coins,
  FolderGit2,
  FolderX,
  CheckSquare,
} from 'lucide-react';
import { SpmSummaryStats } from '../types/spm';
import { formatRupiah, formatNumberIndo } from '../services/spmStorage';

interface StatsCardsProps {
  stats: SpmSummaryStats;
  fiscalYear: number;
  currentFilter: string;
  onSelectFilter: (filter: 'all' | 'has_link' | 'no_link' | 'fisik_lengkap') => void;
}

export const StatsCards: React.FC<StatsCardsProps> = ({
  stats,
  fiscalYear,
  currentFilter,
  onSelectFilter,
}) => {
  const countWithoutDriveLink = Math.max(0, stats.totalCount - stats.countWithDriveLink);
  const pctWithDrive =
    stats.totalCount > 0
      ? Math.round((stats.countWithDriveLink / stats.totalCount) * 100)
      : 0;
  const pctWithoutDrive =
    stats.totalCount > 0
      ? Math.round((countWithoutDriveLink / stats.totalCount) * 100)
      : 0;
  const pctFisik =
    stats.totalCount > 0
      ? Math.round((stats.countFisikLengkap / stats.totalCount) * 100)
      : 0;

  const handleToggleSpjFilter = (target: 'has_link' | 'no_link' | 'fisik_lengkap') => {
    onSelectFilter(currentFilter === target ? 'all' : target);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
      {/* 1. Total SPM */}
      <button
        type="button"
        onClick={() => onSelectFilter('all')}
        className={`text-left p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer bg-white hover:shadow-xs ${
          currentFilter === 'all'
            ? 'border-blue-700 ring-2 ring-blue-700/10 shadow-2xs'
            : 'border-slate-200 hover:border-blue-300'
        }`}
      >
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-xs font-semibold tracking-wide text-slate-600">
            Total SPM
          </span>
          <FileText className="w-4 h-4 text-blue-700 shrink-0" />
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono text-slate-900 tabular-nums leading-tight">
          {formatNumberIndo(stats.totalCount)}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          Dokumen SPM terbit TA {fiscalYear}
        </p>
      </button>

      {/* 2. Total Pembayaran (No truncate, single-line full digits) */}
      <div className="p-3 sm:p-3.5 rounded-xl border border-slate-200 bg-white min-w-0">
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-xs font-semibold tracking-wide text-slate-600">
            Total Pembayaran
          </span>
          <Coins className="w-4 h-4 text-emerald-700 shrink-0" />
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono text-emerald-800 tabular-nums whitespace-nowrap leading-tight">
          {formatRupiah(stats.totalPembayaran)}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          Netto seluruh jenis SPM (termasuk UP/TUP)
        </p>
      </div>

      {/* 3. Total Potongan (No truncate, single-line full digits) */}
      <div className="p-3 sm:p-3.5 rounded-xl border border-slate-200 bg-white min-w-0">
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-xs font-semibold tracking-wide text-slate-600">
            Total Potongan
          </span>
          <Coins className="w-4 h-4 text-amber-700 shrink-0" />
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono text-amber-800 tabular-nums whitespace-nowrap leading-tight">
          {formatRupiah(stats.totalPotongan)}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          Pajak, iuran &amp; potongan SPM
        </p>
      </div>

      {/* 4. Link Drive SPJ (Interactive Quick Filter) */}
      <button
        type="button"
        onClick={() => handleToggleSpjFilter('has_link')}
        aria-pressed={currentFilter === 'has_link'}
        title="Klik untuk menyaring SPM yang sudah memiliki Link Drive SPJ"
        className={`group text-left p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer hover:shadow-sm ${
          currentFilter === 'has_link'
            ? 'bg-indigo-50/40 border-indigo-700 ring-2 ring-indigo-700/15 shadow-xs'
            : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/20'
        }`}
      >
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-xs font-semibold tracking-wide text-slate-700 group-hover:text-indigo-900 transition-colors">
            Link Drive SPJ
          </span>
          <FolderGit2 className="w-4 h-4 text-indigo-700 shrink-0" />
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono text-slate-900 tabular-nums leading-tight">
          {formatNumberIndo(stats.countWithDriveLink)}
        </div>
        <div className="flex items-center justify-between gap-2 mt-1 text-[11px]">
          <span className="text-slate-500">{pctWithDrive}% SPM berlink Drive</span>
          <span
            className={`font-semibold whitespace-nowrap ${
              currentFilter === 'has_link'
                ? 'text-indigo-700'
                : 'text-indigo-600/80 group-hover:text-indigo-800'
            }`}
          >
            {currentFilter === 'has_link' ? 'Filter aktif · Reset' : 'Filter →'}
          </span>
        </div>
      </button>

      {/* 5. Belum Link Drive (Interactive Quick Filter) */}
      <button
        type="button"
        onClick={() => handleToggleSpjFilter('no_link')}
        aria-pressed={currentFilter === 'no_link'}
        title="Klik untuk menyaring SPM yang belum memiliki Link Drive SPJ"
        className={`group text-left p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer hover:shadow-sm ${
          currentFilter === 'no_link'
            ? 'bg-amber-50/50 border-amber-600 ring-2 ring-amber-600/15 shadow-xs'
            : 'bg-white border-slate-200 hover:border-amber-300 hover:bg-amber-50/20'
        }`}
      >
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-xs font-semibold tracking-wide text-slate-700 group-hover:text-amber-900 transition-colors">
            Belum Link Drive
          </span>
          <FolderX className="w-4 h-4 text-amber-700 shrink-0" />
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono text-amber-800 tabular-nums leading-tight">
          {formatNumberIndo(countWithoutDriveLink)}
        </div>
        <div className="flex items-center justify-between gap-2 mt-1 text-[11px]">
          <span className="text-slate-500">{pctWithoutDrive}% belum berlink Drive</span>
          <span
            className={`font-semibold whitespace-nowrap ${
              currentFilter === 'no_link'
                ? 'text-amber-800'
                : 'text-amber-700/80 group-hover:text-amber-900'
            }`}
          >
            {currentFilter === 'no_link' ? 'Filter aktif · Reset' : 'Filter →'}
          </span>
        </div>
      </button>

      {/* 6. SPJ Fisik (Interactive Quick Filter) */}
      <button
        type="button"
        onClick={() => handleToggleSpjFilter('fisik_lengkap')}
        aria-pressed={currentFilter === 'fisik_lengkap'}
        title="Klik untuk menyaring SPM dengan berkas SPJ fisik lengkap"
        className={`group text-left p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer hover:shadow-sm ${
          currentFilter === 'fisik_lengkap'
            ? 'bg-teal-50/40 border-teal-700 ring-2 ring-teal-700/15 shadow-xs'
            : 'bg-white border-slate-200 hover:border-teal-300 hover:bg-teal-50/20'
        }`}
      >
        <div className="flex items-center justify-between text-slate-500 mb-1">
          <span className="text-xs font-semibold tracking-wide text-slate-700 group-hover:text-teal-900 transition-colors">
            SPJ Fisik
          </span>
          <CheckSquare className="w-4 h-4 text-teal-700 shrink-0" />
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono text-slate-900 tabular-nums leading-tight">
          {formatNumberIndo(stats.countFisikLengkap)}
        </div>
        <div className="flex items-center justify-between gap-2 mt-1 text-[11px]">
          <span className="text-slate-500">{pctFisik}% berkas fisik ada</span>
          <span
            className={`font-semibold whitespace-nowrap ${
              currentFilter === 'fisik_lengkap'
                ? 'text-teal-700'
                : 'text-teal-700/80 group-hover:text-teal-900'
            }`}
          >
            {currentFilter === 'fisik_lengkap' ? 'Filter aktif · Reset' : 'Filter →'}
          </span>
        </div>
      </button>
    </div>
  );
};
