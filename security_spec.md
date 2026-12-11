# Security Specification: Pengelolaan SPM Multi-Tahun Anggaran

## 1. Data Invariants
1. Hanya Administrator tunggal terverifikasi (`request.auth.token.email_verified == true && request.auth.token.email == 'fahrurrozi82@gmail.com'`) yang dapat membuat, memperbarui, atau menghapus `/app_config/{configId}` (`fiscal_years`, `spreadsheet_source`, `spreadsheet_source_{YYYY}`) dan `/spm_chunks/{chunkId}` (`chunk_{N}`, `y{YYYY}_chunk_{N}`).
2. Pengguna umum (belum login atau bukan Administrator) hanya memiliki akses baca terbatas (`get`) ke dokumen spesifik `/app_config/{configId}` dan `/spm_chunks/{chunkId}` yang valid dan dilarang melakukan `list` atau penulisan apa pun.
3. Semua ID dokumen wajib memenuhi `^[a-zA-Z0-9_\-]+$` dengan panjang maksimal 128 karakter.
4. Semua field `updatedAt` wajib sama dengan `request.time` (server timestamp).
5. `SpreadsheetSource.spreadsheetUrl` dibatasi maksimal 1000 karakter, `sourceName` maksimal 200 karakter, `sourceType` hanya boleh `'default' | 'google_sheets' | 'csv_upload'`, dan `fiscalYear` (bila ada) berupa integer 2000..2099.
6. `FiscalYearsConfig.years` berupa array non-kosong maksimal 50 elemen dengan elemen pertama integer 2000..2099.
7. `SpmChunk.records` dibatasi maksimal 200 item per batch dan elemen pertama (bila tidak kosong) wajib berupa `map`.

## 2. Adversarial Test Vectors ("Dirty Dozen")
1. Unauthenticated write to `/app_config/spreadsheet_source_2027` -> PERMISSION_DENIED.
2. Signed-in non-admin user write to `/app_config/fiscal_years` -> PERMISSION_DENIED.
3. Unverified email spoofing (`email == 'fahrurrozi82@gmail.com'`, `email_verified == false`) write -> PERMISSION_DENIED.
4. Non-admin write to `/spm_chunks/y2027_chunk_0` -> PERMISSION_DENIED.
5. Non-admin delete `/spm_chunks/y2027_chunk_0` -> PERMISSION_DENIED.
6. Self-promotion by non-admin creating `/admins/{ownUid}` -> PERMISSION_DENIED.
7. Non-admin listing `/app_config` or `/spm_chunks` collection -> PERMISSION_DENIED.
8. Non-admin reading `/admins/{uid}` -> PERMISSION_DENIED.
9. Shadow field injection (`extraField: true`) on `/app_config/fiscal_years` or `/app_config/spreadsheet_source_2027` by admin -> PERMISSION_DENIED.
10. Client-forged timestamp (`updatedAt != request.time`) on `/spm_chunks/y2027_chunk_0` -> PERMISSION_DENIED.
11. Oversized `sourceName` (> 200 chars), `years` (> 50 items), or `records` (> 200 items) -> PERMISSION_DENIED.
12. Invalid document ID (`configId` = `spreadsheet_source_99999` or `chunkId` not matching `^(y20[0-9]{2}_)?chunk_[0-9]+$`) -> PERMISSION_DENIED.
