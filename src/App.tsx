import React, { useState, useMemo, useEffect, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import { Navbar } from './components/Navbar';
import { StatsCards } from './components/StatsCards';
import { SpmFilterBar } from './components/SpmFilterBar';
import { SpmTable } from './components/SpmTable';
import { AddSpmModal } from './components/AddSpmModal';
import { UploadSpjModal } from './components/UploadSpjModal';
import { SpmDetailDrawer } from './components/SpmDetailDrawer';
import { EditSpmModal } from './components/EditSpmModal';
import { SpmRekapModal } from './components/SpmRekapModal';
import { AdminAuthModal } from './components/AdminAuthModal';
import { SpreadsheetSourceModal } from './components/SpreadsheetSourceModal';
import { FiscalYearModal } from './components/FiscalYearModal';
import { SpmRecord, SpmFilterState, SpmSummaryStats, InstitutionSettings } from './types/spm';
import {
  loadSpmRecords,
  saveSpmRecords,
  exportSpmToCsv,
  recordLocalAddedSpm,
  recordLocalEditedSpm,
  clearLocalOverrides,
  mergeRemoteWithLocalOverrides,
  loadAvailableFiscalYears,
  saveAvailableFiscalYears,
  loadActiveFiscalYear,
  saveActiveFiscalYear,
  normalizeFiscalYears,
  loadInstitutionSettings,
  saveInstitutionSettings,
} from './services/spmStorage';
import { InstitutionSettingsModal } from './components/InstitutionSettingsModal';
import {
  checkUserIsAdmin,
  loadSpreadsheetFromFirestore,
  saveSpreadsheetDataToFirestore,
  subscribeToSpreadsheetSource,
  loadFiscalYearsFromFirestore,
  subscribeToFiscalYears,
  saveFiscalYearsToFirestore,
  SpreadsheetSourceConfig,
} from './services/firestoreSync';
import {
  FileSpreadsheet,
  CheckCircle2,
  Plus,
  Database,
  CalendarRange,
  Download,
} from 'lucide-react';
import {
  isEmbedMode,
  sendIframeHeight,
  ParentAuthRole,
  getSyncedParentRole,
  isParentAdminRole,
  subscribeParentAuthSync,
} from './utils/embedMode';

export default function App() {
  const isEmbed = useMemo(() => isEmbedMode(), []);
  const [fiscalYear, setFiscalYear] = useState<number>(() => loadActiveFiscalYear());
  const [availableFiscalYears, setAvailableFiscalYears] = useState<number[]>(() =>
    loadAvailableFiscalYears()
  );
  const [records, setRecords] = useState<SpmRecord[]>([]);
  const [sourceConfig, setSourceConfig] = useState<SpreadsheetSourceConfig | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [institutionSettings, setInstitutionSettings] = useState<InstitutionSettings>(() => loadInstitutionSettings());
  const [isInstitutionModalOpen, setIsInstitutionModalOpen] = useState(false);

  const handleSaveInstitutionSettings = (newSettings: InstitutionSettings) => {
    saveInstitutionSettings(newSettings);
    setInstitutionSettings(newSettings);
    showToast('Pengaturan identitas instansi berhasil disimpan.');
  };

  // Auth & RBAC state (Firebase Auth + SI-PANTAU AUTH_SYNC in embed mode)
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [syncedParentRole, setSyncedParentRole] = useState<ParentAuthRole>(() =>
    isEmbed ? getSyncedParentRole() : null
  );
  const effectiveIsAdmin = isAdmin || (isEmbed && isParentAdminRole(syncedParentRole));
  const accessStatusLabel = effectiveIsAdmin
    ? isEmbed && isParentAdminRole(syncedParentRole)
      ? `Akses Terverifikasi: ${syncedParentRole}`
      : 'Akses Terverifikasi: Administrator'
    : 'Mode Lihat (Read-Only)';

  // Modals & Drawers state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [isFiscalYearModalOpen, setIsFiscalYearModalOpen] = useState(false);
  const [selectedForUpload, setSelectedForUpload] = useState<SpmRecord | null>(null);
  const [selectedForDetail, setSelectedForDetail] = useState<SpmRecord | null>(null);
  const [selectedForEdit, setSelectedForEdit] = useState<SpmRecord | null>(null);
  const [selectedForRekap, setSelectedForRekap] = useState<SpmRecord | null>(null);

  // Toast Notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const currentVersionRef = useRef<number>(0);

  // Filter & Search state
  const [filter, setFilter] = useState<SpmFilterState>({
    searchQuery: '',
    jenisSpm: 'all',
    statusSp2d: 'all',
    statusSpj: 'all',
    bulan: 'all',
    sortBy: 'no',
    sortOrder: 'asc',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Monitor Firebase Auth state & Admin role
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const adminStatus = await checkUserIsAdmin(user);
        setIsAdmin(adminStatus);
      } else {
        setIsAdmin(false);
      }
    });
    return () => unsub();
  }, []);

  // Listen to AUTH_SYNC role messages from parent SI-PANTAU dashboard in embed mode
  useEffect(() => {
    if (!isEmbed) return;

    const applyRole = (role: ParentAuthRole) => {
      setSyncedParentRole((prev) => {
        if (!isParentAdminRole(prev) && isParentAdminRole(role)) {
          showToast(`Akses Terverifikasi: ${role}`);
        } else if (isParentAdminRole(prev) && !isParentAdminRole(role)) {
          showToast('Beralih ke Mode Lihat (Read-Only).');
        }
        return role;
      });
    };

    const initialRole = getSyncedParentRole();
    if (initialRole) {
      applyRole(initialRole);
    }

    return subscribeParentAuthSync(applyRole);
  }, [isEmbed]);

  // Sync available fiscal years registry from Firestore
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const remoteYears = await loadFiscalYearsFromFirestore();
        if (!active || !remoteYears) return;
        const merged = saveAvailableFiscalYears([
          ...loadAvailableFiscalYears(),
          ...remoteYears,
        ]);
        setAvailableFiscalYears(merged);
      } catch (err) {
        console.warn('Menggunakan daftar tahun anggaran lokal:', err);
      }
    })();

    const unsubYears = subscribeToFiscalYears((remoteYears) => {
      if (!active) return;
      const merged = saveAvailableFiscalYears([
        ...loadAvailableFiscalYears(),
        ...remoteYears,
      ]);
      setAvailableFiscalYears(merged);
    });

    return () => {
      active = false;
      unsubYears();
    };
  }, []);

  // Load & sync active fiscal year dataset
  useEffect(() => {
    saveActiveFiscalYear(fiscalYear);
    if (typeof document !== 'undefined') {
      document.title = `Pengelolaan SPM ${fiscalYear} - Pangkalan PSDKP Batam Kelas II Batam`;
    }

    currentVersionRef.current = 0;
    setSourceConfig(null);
    setSelectedForDetail(null);
    setSelectedForUpload(null);
    setSelectedForEdit(null);

    const localData = loadSpmRecords(fiscalYear);
    setRecords(localData);

    let active = true;
    (async () => {
      try {
        const { source, records: remoteRecords } =
          await loadSpreadsheetFromFirestore(fiscalYear);
        if (!active) return;
        if (source && remoteRecords && remoteRecords.length > 0) {
          currentVersionRef.current = source.version;
          setSourceConfig(source);
          const merged = mergeRemoteWithLocalOverrides(remoteRecords, fiscalYear);
          setRecords(merged);
          saveSpmRecords(merged, fiscalYear);
        } else if (source) {
          currentVersionRef.current = source.version;
          setSourceConfig(source);
        }
      } catch (err) {
        console.warn(`Menggunakan data lokal sementara untuk TA ${fiscalYear}:`, err);
      }
    })();

    const unsubSource = subscribeToSpreadsheetSource(
      fiscalYear,
      async (remoteSource) => {
        if (!active) return;
        setSourceConfig(remoteSource);
        if (remoteSource.version > currentVersionRef.current) {
          try {
            const { records: remoteRecords } =
              await loadSpreadsheetFromFirestore(fiscalYear);
            if (!active) return;
            if (remoteRecords) {
              currentVersionRef.current = remoteSource.version;
              const merged = mergeRemoteWithLocalOverrides(
                remoteRecords,
                fiscalYear
              );
              setRecords(merged);
              saveSpmRecords(merged, fiscalYear);
            }
          } catch (err) {
            console.warn('Gagal menyinkronkan pembaruan spreadsheet:', err);
          }
        }
      }
    );

    return () => {
      active = false;
      unsubSource();
    };
  }, [fiscalYear]);

  // Persist changes by Admin to both local cache and Firestore for active fiscalYear
  const persistAdminChanges = async (
    updatedRecords: SpmRecord[],
    overrideMeta?: {
      sourceName: string;
      sourceType: 'default' | 'google_sheets' | 'csv_upload';
      spreadsheetUrl: string;
    }
  ) => {
    setRecords(updatedRecords);
    saveSpmRecords(updatedRecords, fiscalYear);

    if (isAdmin && currentUser) {
      setIsSyncing(true);
      try {
        const savedSource = await saveSpreadsheetDataToFirestore(
          updatedRecords,
          {
            sourceName:
              overrideMeta?.sourceName ||
              sourceConfig?.sourceName ||
              `Spreadsheet Master SPM`,
            sourceType:
              overrideMeta?.sourceType || sourceConfig?.sourceType || 'default',
            spreadsheetUrl:
              overrideMeta?.spreadsheetUrl ?? sourceConfig?.spreadsheetUrl ?? '',
            currentVersion: sourceConfig?.version || currentVersionRef.current || 0,
            prevTotalChunks: sourceConfig?.totalChunks || 0,
          },
          currentUser,
          fiscalYear
        );
        currentVersionRef.current = savedSource.version;
        setSourceConfig(savedSource);
      } catch (err) {
        console.error('Gagal menyinkronkan ke Firestore:', err);
        showToast('Perubahan tersimpan lokal, namun gagal sinkron ke server database.');
      } finally {
        setIsSyncing(false);
      }
    } else if (overrideMeta) {
      setSourceConfig({
        fiscalYear,
        sourceName: overrideMeta.sourceName,
        sourceType: overrideMeta.sourceType,
        spreadsheetUrl: overrideMeta.spreadsheetUrl,
        totalRecords: updatedRecords.length,
        totalChunks: sourceConfig?.totalChunks || 0,
        version: (sourceConfig?.version || currentVersionRef.current || 0) + 1,
        updatedAt: new Date().toISOString(),
        updatedByUid: 'sipantau-sync',
        updatedByEmail: 'admin@sipantau',
        updatedByName: syncedParentRole || 'Admin SI-PANTAU',
      });
    }
  };

  // Distinct Jenis SPM for dropdown
  const availableJenisList = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.jenisSpm && r.jenisSpm.trim() !== '-') {
        set.add(r.jenisSpm.trim());
      }
    });
    return Array.from(set).sort();
  }, [records]);

  // Overall summary statistics
  const summaryStats: SpmSummaryStats = useMemo(() => {
    let totalPengeluaran = 0;
    let totalPotongan = 0;
    let totalPembayaran = 0;
    let countWithDriveLink = 0;
    let countWithRekapLink = 0;
    let countWithUploadedFile = 0;
    let countFisikLengkap = 0;
    let countRekapLengkap = 0;
    let countSp2dConfirmed = 0;

    records.forEach((r) => {
      totalPengeluaran += r.jumlahPengeluaran || 0;
      totalPotongan += r.jumlahPotongan || 0;
      totalPembayaran += r.jumlahPembayaran || 0;

      if (r.linkGoogleDrive && r.linkGoogleDrive.trim()) {
        countWithDriveLink += 1;
      }
      if (r.linkRekapGup && r.linkRekapGup.trim()) {
        countWithRekapLink += 1;
      }
      if (r.uploadedFiles && r.uploadedFiles.length > 0) {
        countWithUploadedFile += 1;
      }
      if (r.fisik) {
        countFisikLengkap += 1;
      }
      if (r.rekap) {
        countRekapLengkap += 1;
      }
      if (
        r.statusSp2d &&
        r.statusSp2d.toLowerCase().includes('dikonfirmasi')
      ) {
        countSp2dConfirmed += 1;
      }
    });

    return {
      totalCount: records.length,
      totalPengeluaran,
      totalPotongan,
      totalPembayaran,
      countWithDriveLink,
      countWithRekapLink,
      countWithUploadedFile,
      countFisikLengkap,
      countRekapLengkap,
      countSp2dConfirmed,
    };
  }, [records]);

  // Filtered & Sorted records
  const filteredRecords = useMemo(() => {
    return records
      .filter((r) => {
        if (filter.searchQuery.trim()) {
          const q = filter.searchQuery.toLowerCase().trim();
          const matchNoSpm = (r.noSpm || '').toLowerCase().includes(q);
          const matchUraian = (r.uraian || '').toLowerCase().includes(q);
          const matchSp2d = (r.noSp2d || '').toLowerCase().includes(q);
          const matchPpk = (r.ppk || '').toLowerCase().includes(q);
          const matchPpspm = (r.ppspm || '').toLowerCase().includes(q);
          const matchJenis = (r.jenisSpm || '').toLowerCase().includes(q);
          if (!matchNoSpm && !matchUraian && !matchSp2d && !matchPpk && !matchPpspm && !matchJenis) {
            return false;
          }
        }

        if (filter.jenisSpm !== 'all') {
          if (r.jenisSpm !== filter.jenisSpm) return false;
        }

        if (filter.statusSp2d !== 'all') {
          if (r.statusSp2d !== filter.statusSp2d) return false;
        }

        if (filter.bulan !== 'all') {
          const spmDate = r.tanggalSpm || '';
          const matchMonth =
            spmDate.includes(`-${filter.bulan}-`) ||
            spmDate.includes(`/${filter.bulan}/`);
          if (!matchMonth) return false;
        }

        if (filter.statusSpj === 'has_link') {
          if (!r.linkGoogleDrive || !r.linkGoogleDrive.trim()) return false;
        } else if (filter.statusSpj === 'no_link') {
          if (r.linkGoogleDrive && r.linkGoogleDrive.trim()) return false;
        } else if (filter.statusSpj === 'has_file') {
          if (!r.uploadedFiles || r.uploadedFiles.length === 0) return false;
        } else if (filter.statusSpj === 'fisik_lengkap') {
          if (!r.fisik) return false;
        } else if (filter.statusSpj === 'rekap_lengkap') {
          if (!r.rekap) return false;
        }

        return true;
      })
      .sort((a, b) => {
        let diff = 0;
        if (filter.sortBy === 'no') {
          diff = a.no - b.no;
        } else if (filter.sortBy === 'tanggalSpm') {
          diff = (a.tanggalSpm || '').localeCompare(b.tanggalSpm || '');
        } else if (filter.sortBy === 'tanggalSp2d') {
          diff = (a.tanggalSp2d || '').localeCompare(b.tanggalSp2d || '');
        } else if (filter.sortBy === 'jumlahPembayaran') {
          diff = a.jumlahPembayaran - b.jumlahPembayaran;
        } else if (filter.sortBy === 'noSpm') {
          diff = (a.noSpm || '').localeCompare(b.noSpm || '');
        }
        return filter.sortOrder === 'desc' ? -diff : diff;
      });
  }, [records, filter]);

  // Sync iframe height when data, filters, fiscal year, or modals change in embed mode
  useEffect(() => {
    if (!isEmbed) return;
    const rafId = window.requestAnimationFrame(() => {
      sendIframeHeight();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [
    isEmbed,
    records.length,
    filteredRecords.length,
    fiscalYear,
    filter,
    isAddModalOpen,
    isAdminModalOpen,
    isSourceModalOpen,
    isFiscalYearModalOpen,
    selectedForUpload,
    selectedForDetail,
    selectedForEdit,
  ]);

  const handleSelectOrAddFiscalYear = async (targetYear: number) => {
    const isNewYear = !availableFiscalYears.includes(targetYear);
    const nextYears = saveAvailableFiscalYears(
      normalizeFiscalYears([...availableFiscalYears, targetYear])
    );
    setAvailableFiscalYears(nextYears);

    if (isNewYear && isAdmin && currentUser) {
      try {
        await saveFiscalYearsToFirestore(nextYears, currentUser);
      } catch (err) {
        console.warn('Gagal menyinkronkan daftar tahun anggaran ke server:', err);
      }
    }

    setFiscalYear(targetYear);
    setFilter((prev) => ({
      ...prev,
      bulan: 'all',
      jenisSpm: 'all',
      statusSpj: 'all',
      searchQuery: '',
    }));
    showToast(
      isNewYear
        ? `Tahun Anggaran ${targetYear} berhasil dibuka.`
        : `Beralih ke Tahun Anggaran ${targetYear}.`
    );
  };

  // Admin / Verified SI-PANTAU Handlers (Firebase Admin syncs to Firestore, SI-PANTAU synced Admin persists locally)
  const handleAddSpm = async (newFields: Omit<SpmRecord, 'id' | 'no'>) => {
    if (!effectiveIsAdmin) {
      setIsAdminModalOpen(true);
      return;
    }
    const nextNo = records.length > 0 ? Math.max(...records.map((r) => r.no)) + 1 : 1;
    const newRecord: SpmRecord = {
      ...newFields,
      id: `spm-${fiscalYear}-${Date.now()}`,
      no: nextNo,
    };
    const updated = [newRecord, ...records];
    if (isAdmin && currentUser) {
      await persistAdminChanges(updated);
    } else {
      setRecords(updated);
      saveSpmRecords(updated, fiscalYear);
      recordLocalAddedSpm(newRecord, fiscalYear);
    }
    showToast(`SPM ${newRecord.noSpm} (TA ${fiscalYear}) berhasil ditambahkan!`);
  };

  const handleSaveSpj = async (updatedSpm: SpmRecord) => {
    if (!effectiveIsAdmin) {
      setIsAdminModalOpen(true);
      return;
    }
    const updated = records.map((r) => (r.id === updatedSpm.id ? updatedSpm : r));
    if (isAdmin && currentUser) {
      await persistAdminChanges(updated);
    } else {
      setRecords(updated);
      saveSpmRecords(updated, fiscalYear);
      recordLocalEditedSpm(updatedSpm, fiscalYear);
    }
    if (selectedForDetail && selectedForDetail.id === updatedSpm.id) {
      setSelectedForDetail(updatedSpm);
    }
    showToast(`Dokumen & link SPJ untuk SPM ${updatedSpm.noSpm} berhasil diperbarui.`);
  };

  const handleSaveEdit = async (updatedSpm: SpmRecord) => {
    if (!effectiveIsAdmin) {
      setIsAdminModalOpen(true);
      return;
    }
    const updated = records.map((r) => (r.id === updatedSpm.id ? updatedSpm : r));
    if (isAdmin && currentUser) {
      await persistAdminChanges(updated);
    } else {
      setRecords(updated);
      saveSpmRecords(updated, fiscalYear);
      recordLocalEditedSpm(updatedSpm, fiscalYear);
    }
    if (selectedForDetail && selectedForDetail.id === updatedSpm.id) {
      setSelectedForDetail(updatedSpm);
    }
    showToast(`Data SPM ${updatedSpm.noSpm} berhasil diperbarui.`);
  };

  const handleSaveRekap = async (updatedSpm: SpmRecord) => {
    const updated = records.map((r) => (r.id === updatedSpm.id ? updatedSpm : r));
    if (isAdmin && currentUser) {
      await persistAdminChanges(updated);
    } else {
      setRecords(updated);
      saveSpmRecords(updated, fiscalYear);
      recordLocalEditedSpm(updatedSpm, fiscalYear);
    }
    if (selectedForRekap && selectedForRekap.id === updatedSpm.id) {
      setSelectedForRekap(updatedSpm);
    }
    showToast(`Daftar rekap untuk SPM ${updatedSpm.noSpm} berhasil diperbarui.`);
  };

  const handleDeleteSpm = async (id: string, noSpm: string) => {
    if (!effectiveIsAdmin) {
      setIsAdminModalOpen(true);
      return;
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus SPM No: ${noSpm}?`)) return;
    const updated = records.filter((r) => r.id !== id);
    await persistAdminChanges(updated);
    if (selectedForDetail && selectedForDetail.id === id) {
      setSelectedForDetail(null);
    }
    showToast(`SPM ${noSpm} telah dihapus.`);
  };

  const handleApplySpreadsheetUpdate = async (
    newRecords: SpmRecord[],
    meta: {
      sourceName: string;
      sourceType: 'google_sheets' | 'csv_upload' | 'default';
      spreadsheetUrl: string;
    }
  ) => {
    if (!effectiveIsAdmin) {
      throw new Error('Hanya Administrator yang dapat mengupdate data spreadsheet.');
    }
    clearLocalOverrides(fiscalYear);
    await persistAdminChanges(newRecords, meta);
    if (currentUser) {
      const nextYears = saveAvailableFiscalYears([
        ...availableFiscalYears,
        fiscalYear,
      ]);
      setAvailableFiscalYears(nextYears);
      try {
        await saveFiscalYearsToFirestore(nextYears, currentUser);
      } catch (err) {
        console.warn('Gagal memperbarui daftar tahun anggaran:', err);
      }
    }
    showToast(
      `Data spreadsheet TA ${fiscalYear} berhasil diperbarui (${newRecords.length} data SPM dipublikasikan).`
    );
  };

  const handleExportCsv = () => {
    exportSpmToCsv(filteredRecords, fiscalYear);
    showToast(`Mengekspor ${filteredRecords.length} data SPM TA ${fiscalYear} ke file CSV.`);
  };

  return (
    <div
      className={`${
        isEmbed ? '' : 'min-h-screen '
      }bg-white text-slate-900 flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900`}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white text-xs font-semibold rounded-xl shadow-2xl border border-slate-700 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header Navbar (hidden in ?embed=true mode) */}
      {!isEmbed && (
        <Navbar
          totalRecords={records.length}
          fiscalYear={fiscalYear}
          availableFiscalYears={availableFiscalYears}
          onChangeFiscalYear={(yr) => handleSelectOrAddFiscalYear(yr)}
          onOpenFiscalYearModal={() => setIsFiscalYearModalOpen(true)}
          isAdmin={effectiveIsAdmin}
          adminEmail={currentUser?.email}
          onOpenAddModal={() => (effectiveIsAdmin ? setIsAddModalOpen(true) : setIsAdminModalOpen(true))}
          onExportCsv={handleExportCsv}
          onOpenSpreadsheetSource={() =>
            effectiveIsAdmin ? setIsSourceModalOpen(true) : setIsAdminModalOpen(true)
          }
          onOpenAdminLogin={() => setIsAdminModalOpen(true)}
          institutionSettings={institutionSettings}
          onOpenInstitutionSettings={() => setIsInstitutionModalOpen(true)}
        />
      )}

      {/* Main Content Area with Clean White Canvas */}
      <main
        className={
          isEmbed
            ? 'w-full min-w-0 max-w-7xl mx-auto px-2 sm:px-4 pt-0 pb-3'
            : 'flex-1 min-w-0 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6'
        }
      >
        {isEmbed ? (
          /* Streamlined Embed Utility Strip (no duplicate title, no TA 2026 dropdown, dynamic AUTH_SYNC status) */
          <div className="mb-2.5 px-3 py-1.5 rounded-lg border border-blue-100 bg-blue-50/40 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs flex items-center gap-2 min-w-0">
              <span
                className={
                  effectiveIsAdmin
                    ? 'font-semibold text-emerald-700'
                    : 'font-medium text-slate-600'
                }
              >
                {accessStatusLabel}
              </span>
              {isSyncing && (
                <span className="text-blue-700 font-medium">(Menyinkronkan...)</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {effectiveIsAdmin && (
                <button
                  onClick={() => setIsSourceModalOpen(true)}
                  title={`Kelola sumber spreadsheet SPM ${fiscalYear}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-blue-900 bg-white hover:bg-blue-50 border border-blue-200 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5 text-blue-700" />
                  <span>Sumber Spreadsheet</span>
                </button>
              )}
              <button
                onClick={handleExportCsv}
                title="Unduh semua data SPM saat ini ke CSV"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors shadow-2xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Ekspor CSV</span>
              </button>
              {effectiveIsAdmin && (
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg shadow-2xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah SPM Baru</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Satker Information Banner (Functional summary without redundant agency name) */
          <div className="mb-4 px-4 py-3 rounded-xl border border-blue-100 bg-blue-50/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-800 text-white flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4 text-blue-100" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Rekapitulasi Penatausahaan SPM, SP2D &amp; Arsip Digital SPJ
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Tahun Anggaran {fiscalYear} &bull; Sumber Data:{' '}
                  <strong className="text-slate-800">
                    {sourceConfig?.sourceName || 'Spreadsheet Master SPM'}
                  </strong>
                  {' '}&bull;{' '}
                  <span
                    className={
                      effectiveIsAdmin
                        ? 'font-semibold text-emerald-700'
                        : 'text-slate-600 font-semibold'
                    }
                  >
                    {accessStatusLabel}
                  </span>
                  {isSyncing && (
                    <span className="ml-2 text-blue-700 font-medium">(Menyinkronkan...)</span>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Quick KPI Stats Cards */}
        <StatsCards
          stats={summaryStats}
          fiscalYear={fiscalYear}
          currentFilter={filter.statusSpj}
          onSelectFilter={(newStatusSpj) =>
            setFilter((prev) => ({ ...prev, statusSpj: newStatusSpj }))
          }
        />

        {/* Filter and Search Bar */}
        <SpmFilterBar
          filter={filter}
          fiscalYear={fiscalYear}
          onChangeFilter={setFilter}
          onResetFilter={() =>
            setFilter({
              searchQuery: '',
              jenisSpm: 'all',
              statusSp2d: 'all',
              statusSpj: 'all',
              bulan: 'all',
              sortBy: 'no',
              sortOrder: 'asc',
            })
          }
          availableJenisList={availableJenisList}
          totalMatches={filteredRecords.length}
          totalRecords={records.length}
        />

        {/* Empty Year Prompt when switching to a brand new fiscal year with 0 records */}
        {records.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-slate-300 bg-white text-center space-y-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 flex items-center justify-center mx-auto">
              <CalendarRange className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-lg mx-auto">
              <h3 className="text-base font-bold text-slate-900">
                Tahun Anggaran {fiscalYear} {effectiveIsAdmin ? 'Siap Digunakan' : 'Belum Memiliki Data'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {effectiveIsAdmin
                  ? `Belum ada data SPM tercatat untuk TA ${fiscalYear}. Anda dapat langsung menambahkan SPM baru atau mengunggah data spreadsheet TA ${fiscalYear}.`
                  : `Belum ada data SPM tercatat untuk TA ${fiscalYear}. Saat ini aplikasi dalam Mode Lihat (Read-Only); silakan tunggu Administrator mempublikasikan data.`}
              </p>
            </div>
            {effectiveIsAdmin && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg shadow-2xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah SPM Pertama TA {fiscalYear}</span>
                </button>
                <button
                  onClick={() => setIsSourceModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-blue-900 bg-white border border-blue-200 hover:bg-blue-50 rounded-lg shadow-2xs cursor-pointer"
                >
                  <Database className="w-4 h-4 text-blue-700" />
                  <span>Upload Spreadsheet TA {fiscalYear}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <SpmTable
            records={filteredRecords}
            isAdmin={effectiveIsAdmin}
            onOpenUploadSpj={(spm) =>
              effectiveIsAdmin ? setSelectedForUpload(spm) : setIsAdminModalOpen(true)
            }
            onOpenDetail={(spm) => setSelectedForDetail(spm)}
            onOpenEdit={(spm) =>
              effectiveIsAdmin ? setSelectedForEdit(spm) : setIsAdminModalOpen(true)
            }
            onOpenRekap={(spm) => setSelectedForRekap(spm)}
            onDeleteSpm={handleDeleteSpm}
          />
        )}
      </main>

      {/* Footer (hidden in ?embed=true mode) */}
      {!isEmbed && (
        <footer className="mt-auto border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <p>
              Sistem Informasi Pengelolaan SPM &amp; Arsip Digital SPJ TA {fiscalYear} &bull; {institutionSettings.namaSatker} &bull; Satker {institutionSettings.kodeSatker}
            </p>
            <p className="font-mono text-[11px] text-slate-400">
              Total {records.length} Arsip SPM (TA {fiscalYear}) &bull; {institutionSettings.kppn}
            </p>
          </div>
        </footer>
      )}

      {/* Modals & Drawers */}
      <InstitutionSettingsModal
        isOpen={isInstitutionModalOpen}
        onClose={() => setIsInstitutionModalOpen(false)}
        currentSettings={institutionSettings}
        fiscalYear={fiscalYear}
        onSave={handleSaveInstitutionSettings}
      />

      {/* Modals & Drawers */}
      <FiscalYearModal
        isOpen={isFiscalYearModalOpen}
        onClose={() => setIsFiscalYearModalOpen(false)}
        availableYears={availableFiscalYears}
        activeYear={fiscalYear}
        isAdmin={effectiveIsAdmin}
        onSelectOrAddYear={handleSelectOrAddFiscalYear}
      />

      <AdminAuthModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        currentUser={currentUser}
        isAdmin={effectiveIsAdmin}
        onToast={showToast}
      />

      {effectiveIsAdmin && (
        <SpreadsheetSourceModal
          isOpen={isSourceModalOpen}
          onClose={() => setIsSourceModalOpen(false)}
          fiscalYear={fiscalYear}
          isAdmin={effectiveIsAdmin}
          onOpenAdminLogin={() => setIsAdminModalOpen(true)}
          currentSource={sourceConfig}
          currentRecords={records}
          onApplySpreadsheetUpdate={handleApplySpreadsheetUpdate}
        />
      )}

      {effectiveIsAdmin && (
        <>
          <AddSpmModal
            isOpen={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
            onAdd={handleAddSpm}
            nextNo={records.length > 0 ? Math.max(...records.map((r) => r.no)) + 1 : 1}
            fiscalYear={fiscalYear}
            availableJenisList={availableJenisList}
          />

          <UploadSpjModal
            spm={selectedForUpload}
            isOpen={Boolean(selectedForUpload)}
            onClose={() => setSelectedForUpload(null)}
            onSave={handleSaveSpj}
          />

          <EditSpmModal
            spm={selectedForEdit}
            isOpen={Boolean(selectedForEdit)}
            onClose={() => setSelectedForEdit(null)}
            onSave={handleSaveEdit}
            availableJenisList={availableJenisList}
          />
        </>
      )}

      <SpmDetailDrawer
        spm={selectedForDetail}
        isOpen={Boolean(selectedForDetail)}
        isAdmin={effectiveIsAdmin}
        onClose={() => setSelectedForDetail(null)}
        onOpenUploadSpj={(spm) => {
          if (!effectiveIsAdmin) {
            setIsAdminModalOpen(true);
            return;
          }
          setSelectedForDetail(null);
          setSelectedForUpload(spm);
        }}
        onEditSpm={(spm) => {
          if (!effectiveIsAdmin) {
            setIsAdminModalOpen(true);
            return;
          }
          setSelectedForDetail(null);
          setSelectedForEdit(spm);
        }}
      />

      <SpmRekapModal
        spm={selectedForRekap}
        isOpen={Boolean(selectedForRekap)}
        isAdmin={effectiveIsAdmin}
        onClose={() => setSelectedForRekap(null)}
        onSave={handleSaveRekap}
        onOpenAdminLogin={() => setIsAdminModalOpen(true)}
      />
    </div>
  );
}
