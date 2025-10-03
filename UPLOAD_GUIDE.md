# 📤 Fungsionalitas Upload Data

## 🎯 Overview

Aplikasi Sistem Absensi BKD Kabupaten Intan Jaya dilengkapi dengan fungsionalitas upload data yang robust dan user-friendly untuk mengimpor data karyawan dan data absensi dari file eksternal.

## 📋 Fitur Upload

### 1. Upload Data Karyawan
- **Format File**: Excel (.xlsx, .xls) atau CSV (.csv)
- **Maksimal Ukuran**: 5MB
- **Kolom Wajib**: ID Finger, Nama, NIP, Instansi
- **Otomatis**: Membuat data instansi jika belum ada

### 2. Upload Data Absensi
- **Format File**: attlog.dat dari mesin fingerprint
- **Maksimal Ukuran**: 10MB
- **Format**: Tab-separated atau space-separated
- **Otomatis**: Mengabaikan data duplikat

## 🔧 Cara Penggunaan

### Upload Data Karyawan

1. **Persiapkan File Excel/CSV**
   ```
   ID Finger    Nama            NIP                    Instansi
   ID0211       Ahmad Budi      198501012010011001    Dinas Pendidikan
   ID0212       Siti Nurhaliza  198702152012022002    Dinas Kesehatan
   ```

2. **Upload File**
   - Buka tab "Upload Data"
   - Pilih file Excel/CSV pada "Upload Data Karyawan"
   - Sistem akan memproses dan menampilkan progress

3. **Hasil Upload**
   - ✅ Success: Jumlah data berhasil diimport
   - ❌ Error: Data gagal dengan pesan error detail
   - 📊 Summary: Total data diproses

### Upload Data Absensi

1. **Persiapkan File attlog.dat**
   ```
   ID0211	2025-09-29 08:00:04	1	0	1	0	0	0	0	0	0
   ID0211	2025-09-29 17:30:15	1	1	1	0	0	0	0	0	0
   ```

2. **Upload File**
   - Pilih file .dat pada "Upload Data Absensi"
   - Sistem akan memvalidasi format dan memproses data

3. **Validasi Otomatis**
   - ✅ ID Finger harus ada di database karyawan
   - ✅ Status harus 0 (masuk) atau 1 (pulang)
   - ✅ Format waktu harus valid
   - ✅ Data duplikat akan diabaikan

## 🛡️ Validasi & Error Handling

### Validasi File
- **Tipe File**: Hanya format yang diizinkan
- **Ukuran File**: Maksimal sesuai limit
- **Format Data**: Struktur kolom harus benar

### Validasi Data
- **Data Wajib**: Semua kolom harus terisi
- **Format**: ID Finger, NIP, waktu harus valid
- **Duplikasi**: NIP unik, absensi duplikat diabaikan
- **Relasi**: ID Finger harus terdaftar sebagai karyawan

### Error Messages
- 📝 **Detail Error**: Baris dan penyebab error spesifik
- 📊 **Summary**: Jumlah success, error, dan skipped
- 🔍 **Debug**: Log detail untuk troubleshooting

## 📊 Progress Indicator

### Visual Feedback
- **Progress Bar**: Menunjukkan proses upload
- **Status Card**: Informasi real-time
- **Loading States**: Indikator proses berjalan
- **Toast Notifications**: Notifikasi sukses/error

### Status Types
- 🔄 **Uploading**: Sedang memproses file
- ✅ **Success**: Upload berhasil
- ❌ **Error**: Upload gagal
- ⚠️ **Warning**: Ada data yang gagal diproses

## 🎮 User Interface

### Komponen Upload
- **File Input**: Drag & support atau klik untuk pilih file
- **Format Guide**: Panduan format file
- **Download Sample**: Contoh file untuk testing
- **Real-time Feedback**: Progress dan hasil

### Informasi Detail
- **Panduan Upload**: Tips dan requirements
- **Format File**: Contoh struktur kolom
- **Limitations**: Batasan ukuran dan format
- **Error Details**: Pesan error yang jelas

## 📁 File Contoh

### Sample Data Karyawan
- 📥 [`contoh-data-karyawan.csv`](/contoh-data-karyawan.csv)
- Berisi 10 sample data karyawan
- Format: ID Finger, Nama, NIP, Instansi

### Sample Attlog
- 📥 [`contoh-attlog.dat`](/contoh-attlog.dat)
- Berisi 20 sample record absensi
- Format: ID Finger, Waktu, Status

## 🔍 Logging & Debug

### Server Logs
- **Processing Info**: Jumlah data diproses
- **Error Details**: Stack trace dan pesan error
- **Performance**: Waktu proses dan statistik
- **Database**: Query logs untuk monitoring

### Client Logs
- **Upload Progress**: Step-by-step progress
- **Network Requests**: API call details
- **Error Tracking**: Client-side error handling
- **User Actions**: Interaction tracking

## 🚀 Best Practices

### Preparation
1. ✅ **Validasi Data**: Pastikan data lengkap dan valid
2. ✅ **Backup**: Backup database sebelum upload besar
3. ✅ **Format**: Ikuti format file yang disarankan
4. ✅ **Test**: Gunakan file sample untuk testing

### During Upload
1. 🔄 **Monitor**: Pantau progress dan notifikasi
2. 📊 **Review**: Periksa hasil upload
3. 🔍 **Debug**: Investigate errors jika ada
4. 💾 **Save**: Simpan log hasil untuk dokumentasi

### Post Upload
1. ✅ **Verify**: Cek data di monitoring/laporan
2. 🔄 **Sync**: Pastikan data tersinkronisasi
3. 📊 **Analyze**: Review statistik upload
4. 🗂️ **Archive**: Simpan file sumber untuk audit

## 🛠️ Technical Implementation

### API Endpoints
- `POST /api/upload/karyawan` - Upload data karyawan
- `POST /api/upload/absensi` - Upload data absensi

### Processing Pipeline
1. **File Validation**: Type, size, format check
2. **Data Parsing**: Excel/CSV/TXT parsing
3. **Data Validation**: Required fields, format check
4. **Database Operations**: Create/update records
5. **Error Handling**: Collect and report errors
6. **Response**: Summary and statistics

### Database Operations
- **Upsert**: Create or update karyawan
- **Relations**: Auto-create instansi
- **Duplicates**: Skip duplicate absensi
- **Transactions**: Atomic operations

---

## 📞 Support

Untuk bantuan teknis atau pertanyaan mengenai fungsionalitas upload, hubungi:
- **BKD Kabupaten Intan Jaya**
- **IT Support Team**
- **Documentation**: Lihat README.md

---

© 2024 BKD Kabupaten Intan Jaya - Sistem Informasi Absensi