# Sistem Absensi BKD Kabupaten Intan Jaya

Aplikasi Sistem Informasi Absensi yang dikembangkan khusus untuk Badan Kepegawaian Daerah (BKD) Kabupaten Intan Jaya. Aplikasi ini memungkinkan pengelolaan data absensi karyawan dengan integrasi data dari mesin fingerprint dan file Excel.

## Fitur Utama

### 📊 Upload Data
- **Upload Data Karyawan**: Import data karyawan dari file Excel (ID Finger, Nama, NIP, Instansi)
- **Upload Data Absensi**: Import data absensi dari file attlog.dat mesin fingerprint
- **Otomatis Pembuatan Instansi**: Instansi dibuat otomatis saat upload data karyawan

### 📈 Monitoring Real-Time
- Pantau aktivitas absensi karyawan per instansi
- Filter berdasarkan instansi dan tanggal
- Status real-time (Sudah Masuk, Sedang Bekerja, Belum Absen)
- Statistik ringkasan per hari

### 📋 Laporan Absensi
- Generate laporan per periode tanggal
- Filter berdasarkan instansi
- Export ke CSV/Excel
- Statistik kehadiran (Hadir, Tidak Hadir, Belum Pulang, Absen Tidak Lengkap)

### 👥 Manajemen Data Karyawan
- Data lengkap karyawan per instansi
- Pencarian berdasarkan nama, NIP, atau ID Finger
- Filter per instansi

## Cara Penggunaan

### 1. Upload Data Karyawan
1. Siapkan file Excel dengan format:
   - Kolom A: ID Finger
   - Kolom B: Nama  
   - Kolom C: NIP
   - Kolom D: Instansi
2. Pilih tab "Upload Data"
3. Upload file Excel melalui form "Upload Data Karyawan"
4. Sistem akan otomatis membuat data karyawan dan instansi

### 2. Upload Data Absensi
1. Siapkan file attlog.dat dari mesin fingerprint
2. Format file: `ID0211	2025-09-29 08:00:04	1	0	1	0	0	0	0	0	0`
   - Kolom 1: ID Finger
   - Kolom 2: Waktu Absensi
   - Kolom 4: Status (0=Masuk, 1=Pulang)
3. Upload file melalui form "Upload Data Absensi"
4. Sistem akan memproses dan menyimpan data absensi

### 3. Monitoring Absensi
1. Pilih tab "Monitoring"
2. Filter berdasarkan instansi dan tanggal
3. Lihat status real-time karyawan
4. Analisis statistik kehadiran

### 4. Laporan
1. Pilih tab "Laporan"
2. Pilih rentang tanggal dan instansi
3. Klik "Filter" untuk menampilkan data
4. Klik "Export CSV" untuk download laporan

## Teknologi

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Next.js API Routes, Prisma ORM
- **Database**: SQLite
- **UI Components**: shadcn/ui dengan Lucide icons
- **File Processing**: xlsx untuk parsing Excel

## Struktur Database

### Instansi
- `id`: Primary key
- `nama`: Nama instansi (unique)
- `kode`: Kode instansi (unique)

### Karyawan  
- `id`: Primary key
- `fingerId`: ID Finger (unique)
- `nama`: Nama karyawan
- `nip`: NIP (unique)
- `instansiId`: Foreign key ke Instansi

### Absensi
- `id`: Primary key
- `karyawanId`: Foreign key ke Karyawan
- `fingerId`: ID Finger
- `waktu`: Waktu absensi
- `status`: Status ('masuk' atau 'pulang')

## Instalasi

```bash
# Install dependencies
npm install

# Setup database
npm run db:push

# Run development server
npm run dev
```

Aplikasi akan berjalan di `http://localhost:3000`

## Format File

### Format Excel Data Karyawan
| Kolom A | Kolom B | Kolom C | Kolom D |
|---------|---------|---------|---------|
| ID Finger | Nama | NIP | Instansi |
| ID0211 | Ahmad Budi | 198501012010011001 | Dinas Pendidikan |

### Format attlog.dat
```
ID0211	2025-09-29 08:00:04	1	0	1	0	0	0	0	0	0
ID0211	2025-09-29 17:30:15	1	1	1	0	0	0	0	0	0
```

## API Endpoints

- `POST /api/upload/karyawan` - Upload data karyawan dari Excel
- `POST /api/upload/absensi` - Upload data absensi dari attlog.dat
- `GET /api/monitoring` - Get data monitoring absensi
- `GET /api/karyawan` - Get data karyawan
- `GET /api/laporan` - Get data laporan absensi

## Dikembangkan oleh

BKD Kabupaten Intan Jaya  
Sistem Informasi Kepegawaian & Absensi

---

© 2024 BKD Kabupaten Intan Jaya. All rights reserved.