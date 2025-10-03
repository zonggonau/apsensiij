# Fitur Hapus Data Pegawai

## 📋 Overview
Fitur ini memungkinkan administrator untuk menghapus data pegawai dan instansi dengan konfirmasi keamanan yang ketat.

## 🔐 Keamanan
- **Konfirmasi Teks**: User harus mengetik teks persis untuk konfirmasi
- **Validasi Ganda**: API memvalidasi teks konfirmasi sebelum eksekusi
- **Logging**: Semua aktivitas hapus data tercatat di console
- **Modal Konfirmasi**: Tampilan modal yang jelas dengan peringatan

## 🎯 Fitur

### 1. Hapus Semua Data
- Menghapus semua data: karyawan, absensi, dan instansi
- Konfirmasi: Ketik `HAPUS SEMUA DATA`
- Warna: Merah (bahaya tinggi)

### 2. Hapus Per Instansi
- Menghapus data karyawan dan absensi dari instansi tertentu
- Konfirmasi: Ketik `HAPUS DATA INSTANSI`
- Warna: Oranye (bahaya menengah)
- Pilih instansi dari dropdown

## 🛡️ Proses Konfirmasi

1. **Pilih Opsi Hapus**
   - Klik tombol "Hapus Semua Data" atau pilih instansi lalu klik "Hapus Instansi Ini"

2. **Modal Konfirmasi Muncul**
   - Tampilkan peringatan bahaya
   - Informasi bahwa tindakan tidak dapat dibatalkan

3. **Input Konfirmasi**
   - User harus mengetik teks persis:
     - `HAPUS SEMUA DATA` (untuk hapus semua)
     - `HAPUS DATA INSTANSI` (untuk hapus per instansi)

4. **Validasi & Eksekusi**
   - Tombol hapus hanya aktif jika teks sesuai
   - Proses hapus dengan loading state
   - Feedback sukses/error

## 📁 API Endpoint

### `POST /api/karyawan/delete`

**Request Body:**
```json
{
  "confirmationType": "all" | "instansi",
  "confirmationText": "HAPUS SEMUA DATA" | "HAPUS DATA INSTANSI",
  "instansiId": "string" (hanya untuk tipe instansi)
}
```

**Response:**
```json
{
  "message": "Data berhasil dihapus",
  "deletedKaryawan": 10,
  "deletedAbsensi": 150,
  "deletedInstansi": 2,
  "confirmationType": "all"
}
```

## 🎨 UI/UX

### Tab Manajemen Data
- Ikon Shield dengan warna merah
- Dua card utama dengan warna berbeda:
  - Merah: Hapus Semua Data
  - Oranye: Hapus Per Instansi

### Modal Konfirmasi
- Background gelap dengan overlay
- Card putih dengan peringatan jelas
- Input field dengan placeholder teks konfirmasi
- Dua tombol: Batal dan Hapus Data

### Informasi Penting
- Card biru dengan informasi:
  - Data tidak dapat dikembalikan
  - Perlu backup data
  - Pengaruh ke laporan dan monitoring
  - Konfirmasi dengan mengetik teks

## 🔧 Teknis

### Database Operations
1. **Hapus Semua Data**:
   - `DELETE FROM absensi`
   - `DELETE FROM karyawan`
   - `DELETE FROM instansi`

2. **Hapus Per Instansi**:
   - Cari instansi beserta relasi
   - `DELETE FROM absensi WHERE karyawanId IN (...)`
   - `DELETE FROM karyawan WHERE instansiId = ?`
   - `DELETE FROM instansi WHERE id = ?`

### Error Handling
- Validasi teks konfirmasi
- Cek keberadaan instansi
- Error response yang jelas
- Toast notification untuk feedback

## 📱 Cara Penggunaan

1. Buka tab **Manajemen Data**
2. Pilih opsi hapus yang diinginkan
3. Ikuti proses konfirmasi di modal
4. Ketik teks konfirmasi persis
5. Klik tombol hapus
6. Tunggu proses selesai

## ⚠️ Peringatan

- **IRREVERSIBLE**: Data yang dihapus tidak dapat dikembalikan
- **BACKUP**: Pastikan memiliki backup sebelum menghapus
- **IMPACT**: Penghapusan akan mempengaruhi semua laporan dan monitoring
- **ACCESS**: Hanya administrator yang seharusnya mengakses fitur ini

## 🚀 Status: Ready to Use

- ✅ API endpoint selesai
- ✅ UI/UX selesai
- ✅ Validasi keamanan selesai
- ✅ Error handling selesai
- ✅ Logging selesai
- ✅ ESLint clean
- ✅ Server ready