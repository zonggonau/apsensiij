# 📍 Lokasi Kantor & Geofencing - Implementation Guide

## ✅ IMPLEMENTED!

Fitur manajemen lokasi kantor dengan geofencing untuk validasi absensi berdasarkan koordinat GPS dan radius.

---

## 🎯 Overview

### What's New:
- ✅ **Tab Lokasi Kantor** di admin dashboard
- ✅ **Manajemen lokasi** (CRUD operations)
- ✅ **GPS Detection** untuk auto-fill koordinat
- ✅ **Radius configuration** untuk geofencing
- ✅ **Google Maps integration** untuk view lokasi
- ✅ **Active/inactive toggle** untuk kontrol lokasi

---

## 🗄️ Database Schema

### Model: `LokasiKantor`

```prisma
model LokasiKantor {
  id          String   @id @default(cuid())
  nama        String   // Nama lokasi kantor
  latitude    Float    // Koordinat latitude
  longitude   Float    // Koordinat longitude
  radius      Int      // Radius dalam meter
  alamat      String?  // Alamat lengkap (optional)
  keterangan  String?  // Keterangan tambahan
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

### Fields Explanation:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | String | Auto | Unique identifier (cuid) |
| `nama` | String | Yes | Nama lokasi (ex: "Kantor BKD Pusat") |
| `latitude` | Float | Yes | Koordinat latitude (-90 to 90) |
| `longitude` | Float | Yes | Koordinat longitude (-180 to 180) |
| `radius` | Int | Yes | Radius dalam meter (ex: 100) |
| `alamat` | String | No | Alamat lengkap kantor |
| `keterangan` | String | No | Catatan tambahan |
| `isActive` | Boolean | Auto | Status aktif/nonaktif |
| `createdAt` | DateTime | Auto | Timestamp dibuat |
| `updatedAt` | DateTime | Auto | Timestamp diupdate |

---

## 🚀 Setup & Migration

### Step 1: Run Migration

```bash
# Stop dev server dulu (Ctrl+C)
taskkill /IM node.exe /F

# Create migration
npx prisma migrate dev --name add_lokasi_kantor

# This will:
# 1. Create migration file
# 2. Apply to database
# 3. Generate Prisma Client

# Start dev server
npm run dev
```

### Step 2: Verify Migration

```bash
# Check Prisma Client generated
npx prisma generate

# Should see:
# ✔ Generated Prisma Client
```

---

## 📂 Files Created/Modified

### 1. Database Schema
**File:** `prisma/schema.prisma`
- Added `LokasiKantor` model

### 2. API Endpoints
**File:** `src/app/api/lokasi/route.ts`
- `GET /api/lokasi` - Fetch all locations
- `POST /api/lokasi` - Create new location
- `PUT /api/lokasi` - Update location
- `DELETE /api/lokasi` - Delete location

### 3. Component
**File:** `src/components/LokasiTab.tsx`
- Location management UI
- GPS detection
- CRUD forms
- Google Maps integration

### 4. Admin Dashboard
**File:** `src/app/admin/page.tsx`
- Added "Lokasi Kantor" tab
- Imported LokasiTab component

---

## 🎨 Features

### 1. View Locations
- Display all saved locations
- Show coordinates, radius, address
- Active/inactive status badge
- Quick view in Google Maps

### 2. Add Location
- Form with validation
- GPS auto-detect button
- Manual coordinate input
- Radius configuration (meters)
- Optional address & notes

### 3. Edit Location
- Click "Edit" on location card
- Pre-filled form
- Update any field
- Real-time validation

### 4. Delete Location
- Confirmation dialog
- Permanent deletion
- Cannot be undone

### 5. Toggle Active/Inactive
- Enable/disable location
- Without deleting data
- For temporary deactivation

### 6. GPS Detection
- Click "Deteksi Lokasi Saat Ini"
- Browser asks permission
- Auto-fill latitude & longitude
- Shows accuracy (±Xm)

---

## 🧪 Usage Guide

### Access Lokasi Tab:

```
1. Login to /admin
2. Click tab "Lokasi Kantor"
3. Click "Tambah Lokasi"
```

### Add New Location:

```
1. Fill in form:
   - Nama: "Kantor BKD Pusat"
   - Latitude: -3.123456 (or click GPS detect)
   - Longitude: 136.123456 (or click GPS detect)
   - Radius: 100 (meters)
   - Alamat: "Jl. Contoh No. 123" (optional)
   - Keterangan: "Kantor utama" (optional)

2. Click "Simpan Lokasi"

3. Location saved ✅
```

### Use GPS Detection:

```
1. In form, click "Deteksi Lokasi Saat Ini"
2. Browser popup: "Allow location?"
3. Click "Allow"
4. Latitude & Longitude auto-filled ✅
5. Edit radius as needed
6. Save location
```

### Edit Location:

```
1. Find location card
2. Click "Edit" button
3. Form opens with current data
4. Modify fields
5. Click "Update Lokasi"
6. Changes saved ✅
```

### View in Google Maps:

```
1. Find location card
2. Click "Buka di Google Maps →"
3. Opens in new tab
4. Shows pin at coordinates ✅
```

### Toggle Active/Inactive:

```
1. Find location card
2. Click "Nonaktifkan" (if active)
   or "Aktifkan" (if inactive)
3. Status changed ✅
```

---

## 📊 API Documentation

### GET /api/lokasi

Fetch all locations

**Query Parameters:**
- `activeOnly=true` (optional) - Only fetch active locations

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "clxxx",
      "nama": "Kantor BKD Pusat",
      "latitude": -3.123456,
      "longitude": 136.123456,
      "radius": 100,
      "alamat": "Jl. Contoh No. 123",
      "keterangan": "Kantor utama",
      "isActive": true,
      "createdAt": "2025-11-11T...",
      "updatedAt": "2025-11-11T..."
    }
  ]
}
```

---

### POST /api/lokasi

Create new location

**Request Body:**
```json
{
  "nama": "Kantor BKD Pusat",
  "latitude": -3.123456,
  "longitude": 136.123456,
  "radius": 100,
  "alamat": "Jl. Contoh No. 123",
  "keterangan": "Kantor utama"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Lokasi berhasil ditambahkan",
  "data": { /* location object */ }
}
```

**Validation:**
- `nama`, `latitude`, `longitude`, `radius` are required
- `latitude` must be between -90 and 90
- `longitude` must be between -180 and 180
- `radius` must be > 0

---

### PUT /api/lokasi

Update existing location

**Request Body:**
```json
{
  "id": "clxxx",
  "nama": "Kantor BKD Pusat - Updated",
  "radius": 150,
  "isActive": false
}
```

**Response:**
```json
{
  "success": true,
  "message": "Lokasi berhasil diupdate",
  "data": { /* updated location */ }
}
```

---

### DELETE /api/lokasi

Delete location

**Query Parameters:**
- `id` (required) - Location ID to delete

**Response:**
```json
{
  "success": true,
  "message": "Lokasi berhasil dihapus"
}
```

---

## 🧮 Geofencing Logic

### Distance Calculation (Haversine Formula):

```typescript
function calculateDistance(
  lat1: number, lon1: number,  // User location
  lat2: number, lon2: number   // Office location
): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
}
```

### Validation:

```typescript
function isWithinRadius(
  userLat: number, userLon: number,
  officeLat: number, officeLon: number,
  radius: number
): boolean {
  const distance = calculateDistance(
    userLat, userLon,
    officeLat, officeLon
  );
  
  return distance <= radius;
}
```

### Example:

```typescript
// Office location
const officeLat = -3.123456;
const officeLon = 136.123456;
const radius = 100; // 100 meters

// User location
const userLat = -3.123500;
const userLon = 136.123500;

// Check
const isValid = isWithinRadius(
  userLat, userLon,
  officeLat, officeLon,
  radius
);

console.log(isValid); // true or false
```

---

## 🔗 Future Integration with Absensi

### Phase 2: Validate Location on Absensi

Update `src/app/api/absensi-web/route.ts`:

```typescript
export async function POST(request: NextRequest) {
  const { nip, status, location } = await request.json()
  
  if (location) {
    // Fetch active office locations
    const offices = await db.lokasiKantor.findMany({
      where: { isActive: true }
    })
    
    // Check if user is within any office radius
    let isValidLocation = false
    let nearestOffice = null
    
    for (const office of offices) {
      const distance = calculateDistance(
        location.latitude, location.longitude,
        office.latitude, office.longitude
      )
      
      if (distance <= office.radius) {
        isValidLocation = true
        nearestOffice = office
        break
      }
    }
    
    if (!isValidLocation) {
      return NextResponse.json({
        success: false,
        message: 'Anda terlalu jauh dari kantor. Absensi harus dilakukan di lokasi kantor.'
      }, { status: 400 })
    }
    
    // Continue with absensi...
    console.log(`Absensi dari: ${nearestOffice.nama}`)
  }
  
  // ... rest of absensi logic
}
```

---

## 📱 UI Screenshots (Conceptual)

### Lokasi Tab - Main View:

```
┌─────────────────────────────────────────────────────────┐
│  Manajemen Lokasi Kantor                 [+ Tambah Lokasi] │
│  Kelola titik lokasi kantor dan radius absensi...        │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  ┌──────────────────────┐  ┌──────────────────────┐     │
│  │ 📍 Kantor BKD Pusat  │  │ 📍 Kantor Cabang A  │     │
│  │ ✅ Aktif | Radius: 100m│  │ ✅ Aktif | Radius: 50m│     │
│  │                      │  │                      │     │
│  │ Koordinat:           │  │ Koordinat:           │     │
│  │ -3.123456, 136.12345 │  │ -3.234567, 136.23456 │     │
│  │ Buka di Google Maps →│  │ Buka di Google Maps →│     │
│  │                      │  │                      │     │
│  │ [Edit] [Nonaktifkan] │  │ [Edit] [Nonaktifkan] │     │
│  │ [🗑️ Delete]          │  │ [🗑️ Delete]          │     │
│  └──────────────────────┘  └──────────────────────┘     │
└─────────────────────────────────────────────────────────┘
```

### Add Location Form:

```
┌─────────────────────────────────────────────────────────┐
│  📍 Tambah Lokasi Kantor Baru                            │
│  Tambahkan titik koordinat dan radius untuk geofencing  │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  Nama Lokasi *              Radius (meter) *             │
│  [Kantor BKD Pusat___]      [100___]                     │
│                                                           │
│  Latitude *                 Longitude *                  │
│  [-3.123456_______]         [136.123456______]           │
│                                                           │
│  [🧭 Deteksi Lokasi Saat Ini]                            │
│                                                           │
│  Alamat (Optional)                                       │
│  [Jl. Contoh No. 123_____________________]               │
│                                                           │
│  Keterangan (Optional)                                   │
│  [Kantor utama BKD_______________________]               │
│                                                           │
│  [💾 Simpan Lokasi]  [❌]                                │
└─────────────────────────────────────────────────────────┘
```

---

## 🧪 Testing Guide

### Test 1: Add Location (Manual)

```bash
1. Go to /admin → Lokasi Kantor tab
2. Click "Tambah Lokasi"
3. Fill form:
   - Nama: "Test Office"
   - Latitude: -3.123456
   - Longitude: 136.123456
   - Radius: 100
4. Click "Simpan Lokasi"

Expected:
✅ Success toast
✅ Location appears in list
✅ Badge shows "Aktif"
```

### Test 2: Add Location (GPS Detect)

```bash
1. Click "Tambah Lokasi"
2. Click "Deteksi Lokasi Saat Ini"
3. Browser asks permission → Click "Allow"
4. Wait for detection

Expected:
✅ Latitude & Longitude auto-filled
✅ Success toast: "Lokasi terdeteksi! (Akurasi: ±Xm)"
```

### Test 3: Edit Location

```bash
1. Find location card
2. Click "Edit"
3. Change radius to 200
4. Click "Update Lokasi"

Expected:
✅ Success toast: "Lokasi berhasil diupdate"
✅ Radius updated to 200m
```

### Test 4: View in Maps

```bash
1. Find location card
2. Click "Buka di Google Maps →"

Expected:
✅ Opens Google Maps in new tab
✅ Shows pin at correct coordinates
```

### Test 5: Toggle Active/Inactive

```bash
1. Click "Nonaktifkan"

Expected:
✅ Badge changes to "Nonaktif"
✅ Card becomes slightly transparent
✅ Success toast

2. Click "Aktifkan"

Expected:
✅ Badge changes to "Aktif"
✅ Card becomes normal
```

### Test 6: Delete Location

```bash
1. Click delete (trash icon)
2. Confirm dialog appears
3. Click "OK"

Expected:
✅ Success toast: "Lokasi berhasil dihapus"
✅ Location removed from list
```

---

## 🔒 Validation Rules

### Frontend Validation:

```typescript
// Required fields
if (!nama || !latitude || !longitude || !radius) {
  error: "Semua field wajib diisi"
}

// Latitude range
if (latitude < -90 || latitude > 90) {
  error: "Latitude harus antara -90 dan 90"
}

// Longitude range
if (longitude < -180 || longitude > 180) {
  error: "Longitude harus antara -180 dan 180"
}

// Radius positive
if (radius <= 0) {
  error: "Radius harus lebih besar dari 0"
}
```

### Backend Validation:

Same rules enforced in API for security.

---

## 💡 Best Practices

### Radius Configuration:

```
Small Office (indoor): 50-100 meters
Medium Office: 100-200 meters
Large Campus: 200-500 meters
Very Large Area: 500-1000 meters
```

### GPS Accuracy:

```
Indoor: ±20-50m typically
Outdoor: ±5-15m typically
GPS + WiFi: ±5-10m (best)
```

### Multiple Locations:

```
✅ Create separate locations for:
- Main office
- Branch offices
- Remote work sites
- Field offices

❌ Don't use one huge radius
✅ Use multiple smaller precise locations
```

---

## 🐛 Troubleshooting

### Issue 1: GPS Detection Fails

**Cause:** Location permission denied or GPS disabled

**Solution:**
```
1. Enable GPS on device
2. Clear browser location permission
3. Refresh page and try again
4. Or enter coordinates manually
```

### Issue 2: Prisma Error "lokasiKantor does not exist"

**Cause:** Prisma Client not regenerated after schema update

**Solution:**
```bash
npx prisma generate
# Or restart dev server
npm run dev
```

### Issue 3: Location Not Saving

**Cause:** Validation error or database issue

**Solution:**
```
1. Check all required fields filled
2. Verify latitude/longitude range
3. Check browser console for errors
4. Verify migration ran successfully
```

---

## 📝 Summary

**What's Implemented:**
- ✅ Database model for locations
- ✅ API endpoints (CRUD)
- ✅ Admin tab for management
- ✅ GPS detection
- ✅ Google Maps integration
- ✅ Active/inactive toggle

**How to Use:**
```
/admin → Lokasi Kantor → Add/Edit locations
```

**Next Steps (Optional):**
- Integrate with absensi validation
- Add distance calculation
- Show "dalam radius" indicator
- Add map preview in UI

**Status:** ✅ **READY TO USE!**

---

**Version:** 1.0  
**Last Updated:** November 11, 2025  
**Feature:** Location management with geofencing  
**Requires:** Migration + Prisma generate
