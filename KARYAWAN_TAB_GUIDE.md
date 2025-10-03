# 📊 Tab Data Karyawan

## 🎯 Overview

Tab Data Karyawan menampilkan data karyawan yang sudah diupload ke sistem dengan fitur pencarian, filter, sorting, dan pagination yang lengkap.

## ✨ Fitur Utama

### 🔍 **Pencarian & Filter**
- **Pencarian**: Cari berdasarkan nama, NIP, atau ID Finger
- **Filter Instansi**: Filter data berdasarkan unit kerja/instansi
- **Real-time Search**: Hasil pencarian otomatis dengan debouncing

### 📋 **Tabel Data**
- **Sorting**: Klik header kolom untuk mengurutkan data
- **Pagination**: 50 data per halaman dengan navigasi yang mudah
- **Responsive Design**: Tampilan optimal di desktop dan mobile
- **Hover Effects**: Interaksi visual yang user-friendly

### 🔄 **Auto-refresh**
- **Real-time Update**: Data otomatis diperbarui setiap 30 detik
- **Manual Refresh**: Tombol refresh untuk update manual
- **Last Updated**: Informasi waktu terakhir data diperbarui

### 📈 **Statistik**
- **Total Karyawan**: Jumlah total karyawan terdaftar
- **Total Instansi**: Jumlah unit kerja
- **Filter Result**: Jumlah data yang ditampilkan
- **Filter Aktif**: Jumlah parameter filter yang digunakan

## 🎮 Cara Penggunaan

### 1. **Melihat Data Karyawan**
- Buka tab "Data Karyawan"
- Data akan otomatis dimuat dari database
- Gunakan scroll untuk melihat semua data

### 2. **Mencari Data**
- Ketik nama, NIP, atau ID Finger di kolom pencarian
- Hasil akan muncul otomatis (debounced 500ms)
- Tekan Enter untuk pencarian manual

### 3. **Filter Berdasarkan Instansi**
- Pilih instansi dari dropdown
- Data akan otomatis filter
- Pilih "Semua Instansi" untuk melihat semua data

### 4. **Sorting Data**
- Klik header kolom (Nama, NIP, Instansi, Tanggal Daftar)
- Klik lagi untuk mengubah urutan (asc/desc)
- Icon panah menunjukkan arah sorting

### 5. **Navigasi Halaman**
- Gunakan tombol Previous/Next untuk pindah halaman
- Klik nomor halaman untuk langsung loncat
- Informasi range data ditampilkan di bawah tabel

### 6. **Refresh Data**
- Klik tombol refresh di pojok kanan atas
- Data akan otomatis refresh setiap 30 detik
- Notifikasi sukses akan muncul

## 📊 Komponen Tabel

### Kolom Tabel:
1. **Nama**: Nama lengkap karyawan dengan avatar
2. **NIP**: Nomor Induk Pegawai
3. **ID Finger**: ID fingerprint untuk absensi
4. **Instansi**: Unit kerja dengan kode instansi
5. **Status**: Status keaktifan karyawan
6. **Tanggal Daftar**: Tanggal karyawan didaftarkan

### Visual Elements:
- **Avatar**: Lingkaran dengan inisial nama
- **Badge**: Status dan ID Finger
- **Icons**: Indikator visual untuk setiap kolom
- **Hover Effects**: Interaksi saat mouse hover

## 🛠️ Technical Features

### **Performance Optimization**
- **Pagination**: 50 data per halaman untuk load time cepat
- **Debounced Search**: Mengurangi API calls
- **Efficient Queries**: Database query dengan pagination
- **Auto-refresh**: Update data tanpa reload page

### **Error Handling**
- **Empty States**: Pesan yang jelas saat tidak ada data
- **Loading States**: Indikator proses yang informatif
- **Error Messages**: Notifikasi error yang user-friendly
- **Graceful Degradation**: Handle errors dengan baik

### **State Management**
- **Local State**: React hooks untuk state management
- **Server State**: API calls dengan caching
- **Sync State**: Sinkronisasi data otomatis
- **Optimistic Updates**: Feedback visual yang cepat

## 📱 Responsive Design

### **Desktop View**
- Tabel penuh dengan semua kolom
- Filter dan search dalam satu baris
- Pagination controls yang jelas

### **Mobile View**
- Tabel scrollable horizontal
- Filter yang kompak
- Touch-friendly pagination

## 🔄 Data Flow

1. **Initial Load**: Fetch data dari API dengan pagination
2. **User Interaction**: Trigger search/filter/sort
3. **API Call**: Request data dengan parameter
4. **Response Update**: Update state dan UI
5. **Auto-refresh**: Periodic data sync

## 🎨 UI/UX Best Practices

- **Consistent Design**: Mengikuti design system
- **Clear Feedback**: Notifikasi dan loading states
- **Intuitive Navigation**: Easy-to-use controls
- **Accessibility**: Semantic HTML dan ARIA labels
- **Performance**: Fast load times dan smooth interactions

---

## 📞 Support

Untuk bantuan teknis atau pertanyaan mengenai tab Data Karyawan, hubungi IT Support BKD Kabupaten Intan Jaya.

---

© 2024 BKD Kabupaten Intan Jaya - Sistem Informasi Absensi