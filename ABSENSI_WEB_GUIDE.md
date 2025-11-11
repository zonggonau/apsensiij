# 📱 Sistem Absensi Web - User Guide

## 🎯 Overview

Sistem absensi web memungkinkan pegawai untuk melakukan absensi secara online menggunakan **NIP (Nomor Induk Pegawai)** melalui browser atau aplikasi web.

---

## ✨ Fitur Utama

### 1. **Validasi Otomatis**
- ✅ Validasi NIP dengan database karyawan
- ✅ Auto-match fingerId dari database
- ✅ Cek duplikasi absensi (tidak bisa absen 2x dalam sehari)
- ✅ Validasi sequence (harus absen masuk dulu sebelum pulang)

### 2. **Real-Time Status**
- ✅ Cek status absensi hari ini
- ✅ Display jam masuk & jam pulang
- ✅ Visual indicator (badge & warna)
- ✅ Info pegawai lengkap (nama, NIP, instansi, fingerId)

### 3. **User-Friendly Interface**
- ✅ Design modern & responsive
- ✅ Gradient background
- ✅ Icons untuk visual clarity
- ✅ Alert messages (success/error)
- ✅ Loading states

---

## 🔧 Technical Implementation

### A. Database Schema

**Karyawan Table:**
```sql
- id: String (cuid)
- fingerId: String (unique) ← Ini yang akan digunakan
- nama: String
- nip: String (unique) ← Input dari user
- instansiId: String
```

**Absensi Table:**
```sql
- id: String (cuid)
- karyawanId: String (FK → Karyawan)
- fingerId: String ← Auto-fill dari Karyawan.fingerId
- mesinId: String (null untuk web)
- waktu: DateTime
- status: String ('masuk' atau 'pulang')
```

### B. API Endpoints

#### 1. **POST /api/absensi-web**
**Purpose:** Record attendance (check-in or check-out)

**Request:**
```json
{
  "nip": "198001012005011001",
  "status": "masuk" // or "pulang"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Absensi masuk berhasil dicatat",
  "data": {
    "id": "...",
    "nama": "John Doe",
    "nip": "198001012005011001",
    "instansi": "Dinas Kesehatan",
    "waktu": "2025-11-11T06:30:00.000Z",
    "status": "masuk"
  }
}
```

**Response (Error - Already Checked In):**
```json
{
  "message": "Anda sudah absen masuk hari ini",
  "lastCheckIn": "2025-11-11T06:30:00.000Z"
}
```

**Validations:**
- ✅ NIP must exist in database
- ✅ Cannot check-in twice in same day
- ✅ Cannot check-out without check-in
- ✅ Cannot check-out twice in same day

#### 2. **GET /api/absensi-web?nip={NIP}**
**Purpose:** Check attendance status for today

**Response:**
```json
{
  "karyawan": {
    "nama": "John Doe",
    "nip": "198001012005011001",
    "instansi": "Dinas Kesehatan",
    "fingerId": "123"
  },
  "today": {
    "checkIn": "2025-11-11T06:30:00.000Z",
    "checkOut": null,
    "canCheckIn": false,
    "canCheckOut": true
  }
}
```

### C. Flow Logic

```
┌─────────────────────────────────────────────────────┐
│ User Input NIP → "198001012005011001"               │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│ API: GET /api/absensi-web?nip=198001012005011001   │
│                                                     │
│ 1. Find Karyawan by NIP                            │
│ 2. Get fingerId from Karyawan record               │
│ 3. Check today's attendance                         │
│ 4. Return status & karyawan info                   │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│ Display:                                            │
│ - Nama: John Doe                                    │
│ - NIP: 198001012005011001                          │
│ - Finger ID: 123                                    │
│ - Check-In: 06:30:00 ✅                            │
│ - Check-Out: - ⏳                                   │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│ User Click "Absen Masuk" or "Absen Pulang"        │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│ API: POST /api/absensi-web                         │
│ Body: { nip: "...", status: "masuk" }             │
│                                                     │
│ 1. Find Karyawan by NIP                            │
│ 2. Validate (no duplicate, proper sequence)        │
│ 3. Create Absensi record:                          │
│    - karyawanId: from Karyawan.id                  │
│    - fingerId: from Karyawan.fingerId ← KEY!       │
│    - waktu: new Date()                             │
│    - status: "masuk" or "pulang"                   │
│    - mesinId: null (web attendance)                │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│ Success! Absensi recorded with correct fingerId    │
└─────────────────────────────────────────────────────┘
```

---

## 🎨 UI Components

### 1. **Input Section**
- Input field untuk NIP
- Button "Cek Status"
- Validation: NIP tidak boleh kosong

### 2. **Info Pegawai Card**
- Display: Nama, Instansi, NIP, Finger ID
- Background: Blue gradient
- Muncul setelah cek status berhasil

### 3. **Status Absensi Card**
- 2 kolom: Absen Masuk & Absen Pulang
- Show waktu absensi
- Badge: Sudah/Belum
- Color-coded (green untuk masuk, orange untuk pulang)

### 4. **Action Buttons**
- Button "Absen Masuk" (green)
- Button "Absen Pulang" (orange)
- Auto-disabled berdasarkan status
- Size large dengan icon

### 5. **Alert Messages**
- Success (green) - ketika absensi berhasil
- Error (red) - ketika ada error
- Info (blue) - informasi umum

---

## 📋 User Journey

### Scenario 1: First Check-In of the Day

1. **User arrives at page** `/absensi`
2. **Enter NIP**: `198001012005011001`
3. **Click "Cek Status"**
   - API validates NIP
   - Shows karyawan info
   - Status: Belum absen masuk, Belum absen pulang
4. **Click "Absen Masuk"**
   - API creates absensi record with fingerId from database
   - Shows success message
   - Auto-refresh status
   - Status updated: Sudah absen masuk ✅
5. **Button "Absen Masuk" disabled**, "Absen Pulang" enabled

### Scenario 2: Check-Out at End of Day

1. **User returns to page** `/absensi`
2. **Enter same NIP**: `198001012005011001`
3. **Click "Cek Status"**
   - Shows: Already checked in at 06:30
   - "Absen Masuk" disabled
   - "Absen Pulang" enabled
4. **Click "Absen Pulang"**
   - API creates pulang record
   - Success message
   - Status: Sudah absen masuk ✅, Sudah absen pulang ✅
5. **Both buttons disabled**

### Scenario 3: Error - NIP Not Found

1. **Enter invalid NIP**: `999999999999999999`
2. **Click "Cek Status"**
3. **Error message**: "NIP tidak ditemukan dalam database"
4. **No info displayed**

### Scenario 4: Error - Already Checked In

1. **User tries to check-in again** (same day)
2. **Click "Absen Masuk"**
3. **Error message**: "Anda sudah absen masuk hari ini"
4. **Shows last check-in time**

---

## 🔒 Security & Validation

### API Validations

1. **NIP Validation**
   ```typescript
   // Check if NIP exists
   const karyawan = await db.karyawan.findUnique({ where: { nip } })
   if (!karyawan) {
     return error('NIP tidak ditemukan')
   }
   ```

2. **Duplicate Check-In**
   ```typescript
   const alreadyCheckedIn = todayAttendance.some(a => a.status === 'masuk')
   if (alreadyCheckedIn) {
     return error('Anda sudah absen masuk hari ini')
   }
   ```

3. **Check-Out Without Check-In**
   ```typescript
   if (status === 'pulang') {
     const hasCheckedIn = todayAttendance.some(a => a.status === 'masuk')
     if (!hasCheckedIn) {
       return error('Harus absen masuk dulu')
     }
   }
   ```

4. **Automatic fingerId Matching**
   ```typescript
   // fingerId automatically retrieved from karyawan record
   const absensi = await db.absensi.create({
     data: {
       karyawanId: karyawan.id,
       fingerId: karyawan.fingerId, // ← Auto-fill!
       waktu: new Date(),
       status: status
     }
   })
   ```

---

## 🚀 Deployment & Usage

### 1. Access URL
```
https://yourdomain.com/absensi
```

### 2. Requirements
- ✅ Karyawan must be registered in database with:
  - Valid NIP (unique)
  - Valid fingerId (unique)
  - Associated instansi

### 3. Browser Support
- ✅ Chrome, Edge, Firefox, Safari (latest versions)
- ✅ Mobile browsers (responsive design)

---

## 📊 Database Impact

### Absensi Records Format

```sql
INSERT INTO Absensi (
  id,
  karyawanId,
  fingerId,        -- ← From Karyawan.fingerId
  mesinId,         -- NULL for web
  waktu,
  status,
  createdAt,
  updatedAt
) VALUES (
  'cuid-generated',
  'karyawan-id-123',
  '456',           -- ← Automatically matched
  NULL,
  '2025-11-11 06:30:00',
  'masuk',
  NOW(),
  NOW()
)
```

### Why fingerId is Important?

1. **Consistency**: Semua absensi (fingerprint atau web) punya fingerId
2. **Integration**: Report & monitoring bisa query by fingerId
3. **Traceability**: Bisa track absensi dari berbagai source
4. **Validation**: Ensure setiap absensi linked ke karyawan yang benar

---

## 🧪 Testing Checklist

### Functional Tests
- [ ] Input valid NIP → show correct info
- [ ] Input invalid NIP → show error
- [ ] Check-in first time → success
- [ ] Check-in twice → error (already checked in)
- [ ] Check-out without check-in → error
- [ ] Check-out after check-in → success
- [ ] Check-out twice → error (already checked out)
- [ ] fingerId correctly saved from karyawan record
- [ ] Refresh status shows updated data

### UI Tests
- [ ] Buttons disabled/enabled based on status
- [ ] Alert messages display correctly
- [ ] Loading states work
- [ ] Responsive on mobile
- [ ] Time format correct (HH:MM:SS)
- [ ] Date format correct (Indonesian locale)

---

## 🐛 Troubleshooting

### Issue 1: "NIP tidak ditemukan"
**Solution:** Pastikan NIP sudah terdaftar di database `Karyawan`

### Issue 2: fingerId tidak match
**Solution:** fingerId otomatis diambil dari `Karyawan.fingerId`, pastikan field ini terisi

### Issue 3: Tidak bisa check-out
**Solution:** Pastikan sudah check-in terlebih dahulu

### Issue 4: Port 3000 already in use
**Solution:** 
```bash
taskkill /IM node.exe /F
npm run dev
```

---

## 📈 Future Enhancements

### Phase 2
- [ ] QR Code scan untuk input NIP cepat
- [ ] Photo capture saat absensi (selfie verification)
- [ ] GPS location tracking
- [ ] Push notifications
- [ ] History absensi (7 hari terakhir)

### Phase 3
- [ ] Biometric authentication (fingerprint reader via web)
- [ ] Face recognition
- [ ] Integration dengan mobile app
- [ ] Offline mode dengan sync

---

## 📞 Support

**Developer:** BKD IT Team  
**Documentation:** `ABSENSI_WEB_GUIDE.md`  
**API Docs:** `/api/absensi-web`

---

**Status:** ✅ READY FOR PRODUCTION  
**Last Updated:** November 11, 2025  
**Version:** 1.0
