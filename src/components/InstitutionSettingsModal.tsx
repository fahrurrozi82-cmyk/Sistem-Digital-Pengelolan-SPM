import React, { useState, useEffect } from 'react';
import { X, Building2, Save, ShieldCheck } from 'lucide-react';
import { InstitutionSettings } from '../types/spm';

interface InstitutionSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: InstitutionSettings;
  fiscalYear: number;
  onSave: (settings: InstitutionSettings) => void;
}

export const InstitutionSettingsModal: React.FC<InstitutionSettingsModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  fiscalYear,
  onSave,
}) => {
  const [namaSatker, setNamaSatker] = useState(currentSettings.namaSatker);
  const [kodeSatker, setKodeSatker] = useState(currentSettings.kodeSatker);
  const [kppn, setKppn] = useState(currentSettings.kppn);

  useEffect(() => {
    if (isOpen) {
      setNamaSatker(currentSettings.namaSatker);
      setKodeSatker(currentSettings.kodeSatker);
      setKppn(currentSettings.kppn);
    }
  }, [isOpen, currentSettings]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      namaSatker: namaSatker.trim() || 'SATUAN KERJA PERCONTOHAN',
      kodeSatker: kodeSatker.trim() || '123456',
      kppn: kppn.trim() || '000 - KPPN PERCONTOHAN',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-900 text-white flex items-center justify-center shadow-2xs">
              <Building2 className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Pengaturan Identitas Instansi</h3>
              <p className="text-xs text-slate-500">Sesuaikan Nama Satker, Kode, &amp; KPPN untuk TA {fiscalYear}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-3 text-blue-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Pengaturan ini berlaku instan untuk seluruh tampilan header, footer, laporan rekapitulasi, dan dokumen ekspor CSV pada aplikasi white-label ini.
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Nama Satuan Kerja (Satker)
            </label>
            <input
              type="text"
              value={namaSatker}
              onChange={(e) => setNamaSatker(e.target.value)}
              placeholder="Contoh: SATUAN KERJA PERCONTOHAN"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Kode Satker (6 Digit)
              </label>
              <input
                type="text"
                value={kodeSatker}
                onChange={(e) => setKodeSatker(e.target.value)}
                placeholder="Contoh: 123456"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                KPPN Mitra
              </label>
              <input
                type="text"
                value={kppn}
                onChange={(e) => setKppn(e.target.value)}
                placeholder="Contoh: 000 - KPPN PERCONTOHAN"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                required
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-800 hover:bg-blue-900 text-white rounded-lg font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Pengaturan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
