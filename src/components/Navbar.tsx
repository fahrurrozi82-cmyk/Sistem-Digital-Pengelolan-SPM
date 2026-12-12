import React from 'react';
import {
  FileSpreadsheet,
  Plus,
  Download,
  Upload,
  ShieldCheck,
  Lock,
  UserCheck,
  Calendar,
  Building2,
} from 'lucide-react';
import { InstitutionSettings } from '../types/spm';

interface NavbarProps {
  totalRecords: number;
  fiscalYear: number;
  availableFiscalYears: number[];
  onChangeFiscalYear: (year: number) => void;
  onOpenFiscalYearModal: () => void;
  isAdmin: boolean;
  adminEmail?: string | null;
  onOpenAddModal: () => void;
  onExportCsv: () => void;
  onOpenSpreadsheetSource: () => void;
  onOpenAdminLogin: () => void;
  institutionSettings: InstitutionSettings;
  onOpenInstitutionSettings: () => void;
}

const ADD_YEAR_OPTION = '__ADD_YEAR__';

export const Navbar: React.FC<NavbarProps> = ({
  fiscalYear,
  availableFiscalYears,
  onChangeFiscalYear,
  onOpenFiscalYearModal,
  isAdmin,
  adminEmail,
  onOpenAddModal,
  onExportCsv,
  onOpenSpreadsheetSource,
  onOpenAdminLogin,
  institutionSettings,
  onOpenInstitutionSettings,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 py-3">
          {/* Brand & Satker Info */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-blue-900 text-white flex items-center justify-center shadow-sm shrink-0">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-blue-200" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
                  Pengelolaan SPM
                </h1>
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 shrink-0">
                  <Calendar className="w-3 h-3 text-blue-700 shrink-0" />
                  <select
                    aria-label="Pilih Tahun Anggaran"
                    value={String(fiscalYear)}
                    onChange={(e) => {
                      if (e.target.value === ADD_YEAR_OPTION) {
                        onOpenFiscalYearModal();
                      } else {
                        onChangeFiscalYear(Number(e.target.value));
                      }
                    }}
                    className="bg-transparent text-xs font-bold text-blue-800 focus:outline-none cursor-pointer pr-1"
                  >
                    {availableFiscalYears.map((yr) => (
                      <option key={yr} value={String(yr)}>
                        TA {yr}
                      </option>
                    ))}
                    <option value={ADD_YEAR_OPTION}>+ Tambah TA...</option>
                  </select>
                </div>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium leading-snug mt-0.5 truncate max-w-[420px]" title={`${institutionSettings.namaSatker} • Satker ${institutionSettings.kodeSatker} • ${institutionSettings.kppn}`}>
                {institutionSettings.namaSatker} &bull; Satker {institutionSettings.kodeSatker} &bull; {institutionSettings.kppn}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end">
            {isAdmin && (
              <button
                onClick={onOpenInstitutionSettings}
                title="Atur Nama Satker, Kode Satker & KPPN"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors shadow-2xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <Building2 className="w-4 h-4 text-blue-700 shrink-0" />
                <span>Pengaturan Instansi</span>
              </button>
            )}

            {isAdmin && (
              <button
                onClick={onOpenSpreadsheetSource}
                title={`Lihat & kelola sumber spreadsheet SPM ${fiscalYear}`}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-900 bg-blue-50/70 hover:bg-blue-100/80 border border-blue-200 rounded-lg transition-colors shadow-2xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4 text-blue-700 shrink-0" />
                <span>Sumber Spreadsheet</span>
              </button>
            )}

            <button
              onClick={onExportCsv}
              title="Unduh semua data SPM saat ini ke CSV"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors shadow-2xs cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 text-slate-500 shrink-0" />
              <span>Ekspor CSV</span>
            </button>

            <button
              onClick={onOpenSpreadsheetSource}
              title="Impor daftar SPM dari file CSV SAKTI atau Excel"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-900 bg-blue-50/70 hover:bg-blue-100/80 border border-blue-200 rounded-lg transition-colors shadow-2xs cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 text-blue-700 shrink-0" />
              <span>Impor CSV / Excel</span>
            </button>

            {isAdmin && (
              <button
                onClick={onOpenAddModal}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 active:bg-blue-950 rounded-lg transition-colors shadow-2xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Tambah SPM Baru</span>
              </button>
            )}

            <button
              onClick={onOpenAdminLogin}
              title={isAdmin ? `Administrator aktif: ${adminEmail}` : 'Login Administrator untuk akses update data'}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors shadow-2xs cursor-pointer whitespace-nowrap shrink-0 ${
                isAdmin
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isAdmin ? (
                <>
                  <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Admin Aktif</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Login Admin</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
