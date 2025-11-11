# 🍪 Cookie NIP Feature - Implementation Guide

## ✅ IMPLEMENTED!

Fitur untuk menyimpan NIP di browser cookies sehingga user tidak perlu input NIP berulang kali.

---

## 🎯 Overview

### What's New:
- ✅ **Auto-save NIP** setelah pengecekan berhasil
- ✅ **Auto-load NIP** saat buka halaman
- ✅ **Auto-check status** saat load dari cookie
- ✅ **Clear button** untuk hapus NIP tersimpan
- ✅ **Visual indicator** (badge "Tersimpan")
- ✅ **Cookie expire** 30 hari

---

## 🚀 How It Works

### Flow Diagram:

```
User Visit Homepage
     ↓
Check Cookie "absensi_nip"
     ↓
   Exists? ──→ No ──→ Show empty form
     ↓
    Yes
     ↓
Load NIP to input field
     ↓
Auto-check status (500ms delay)
     ↓
Show employee data ✅
```

### Save Flow:

```
User Input NIP
     ↓
Click "Cek Status"
     ↓
API Success? ──→ No ──→ Show error
     ↓
    Yes
     ↓
Save NIP to cookie (30 days)
     ↓
Show employee data ✅
```

### Clear Flow:

```
User Click Trash Icon
     ↓
Delete cookie
     ↓
Clear form
     ↓
Show info message ✅
```

---

## 🔧 Implementation Details

### 1. Cookie Functions

```typescript
// Set cookie with expiration
const setCookie = (name: string, value: string, days: number = 30) => {
  const expires = new Date()
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`
}

// Get cookie value
const getCookie = (name: string): string | null => {
  const nameEQ = name + "="
  const ca = document.cookie.split(';')
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i]
    while (c.charAt(0) === ' ') c = c.substring(1, c.length)
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length)
  }
  return null
}

// Delete cookie
const deleteCookie = (name: string) => {
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/`
}
```

### 2. Auto-Load on Mount

```typescript
useEffect(() => {
  const savedNip = getCookie('absensi_nip')
  if (savedNip) {
    setNip(savedNip)
    // Auto-check status after 500ms
    setTimeout(() => {
      const normalizedNip = savedNip.replace(/\s+/g, '').trim()
      if (normalizedNip) {
        autoCheckStatus(normalizedNip)
      }
    }, 500)
  }
}, [])
```

**Why 500ms delay?**
- Gives time for UI to render
- Better UX (user sees animation)
- Prevents flash of empty state

### 3. Auto-Check Function

```typescript
const autoCheckStatus = async (normalizedNip: string) => {
  setLoading(true)
  try {
    const response = await fetch(`/api/absensi-web?nip=${encodeURIComponent(normalizedNip)}`)
    const data = await response.json()

    if (response.ok) {
      setKaryawanInfo(data.karyawan)
      setAttendanceStatus(data.today)
      setMessage({ type: 'success', text: '✅ Data dimuat dari cookie' })
    }
  } catch (error) {
    // Silent fail - tidak mengganggu user experience
  } finally {
    setLoading(false)
  }
}
```

**Silent Fail Strategy:**
- Jika auto-load gagal, tidak show error
- User bisa manual input NIP lagi
- Better UX daripada error popup

### 4. Save After Successful Check

```typescript
const checkStatus = async () => {
  // ... validation & API call ...
  
  if (response.ok) {
    setKaryawanInfo(data.karyawan)
    setAttendanceStatus(data.today)
    setMessage({ type: 'success', text: 'Status absensi berhasil dimuat' })
    
    // Save NIP to cookie (30 days)
    setCookie('absensi_nip', normalizedNip, 30)
  }
}
```

### 5. Clear Function

```typescript
const clearSavedNip = () => {
  deleteCookie('absensi_nip')
  setNip('')
  setKaryawanInfo(null)
  setAttendanceStatus(null)
  setMessage({ type: 'info', text: 'NIP yang tersimpan telah dihapus' })
}
```

---

## 🎨 UI Components

### 1. Saved Badge

```tsx
{getCookie('absensi_nip') && (
  <Badge variant="outline" className="text-xs bg-green-50 border-green-300 text-green-700">
    💾 Tersimpan
  </Badge>
)}
```

**Visual:**
```
┌──────────────────────────────┐
│ Nomor Induk Pegawai [💾 Tersimpan] │
│ [198001012005011001______]   │
└──────────────────────────────┘
```

### 2. Clear Button

```tsx
{getCookie('absensi_nip') && (
  <Button
    onClick={clearSavedNip}
    variant="outline"
    className="h-12 sm:h-14 px-4 sm:px-6 border-2 border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400 rounded-xl"
    title="Hapus NIP yang tersimpan"
  >
    <Trash2 className="h-5 w-5" />
  </Button>
)}
```

**Visual:**
```
┌────────────────────────────────────────┐
│ [198001012005011001___] [Cek Status] [🗑️] │
└────────────────────────────────────────┘
```

### 3. Dynamic Helper Text

```tsx
<p className="text-xs sm:text-sm text-gray-500">
  {getCookie('absensi_nip') 
    ? '💡 NIP tersimpan otomatis untuk 30 hari ke depan' 
    : 'Format: 18 digit angka (akan tersimpan setelah pengecekan berhasil)'}
</p>
```

**When Saved:**
> 💡 NIP tersimpan otomatis untuk 30 hari ke depan

**When Not Saved:**
> Format: 18 digit angka (akan tersimpan setelah pengecekan berhasil)

---

## 🧪 Testing Guide

### Test 1: First Visit (No Cookie)

```bash
1. Open homepage in Incognito/Private mode
2. Check DevTools → Application → Cookies

Expected:
❌ No "absensi_nip" cookie
✅ Empty NIP input field
✅ Helper text: "Format: 18 digit angka..."
```

### Test 2: Save Cookie

```bash
1. Input NIP: "198001012005011001"
2. Click "Cek Status"
3. Wait for success message
4. Check DevTools → Cookies

Expected:
✅ Cookie "absensi_nip" created
✅ Value: "198001012005011001"
✅ Expires: 30 days from now
✅ Badge "💾 Tersimpan" appears
✅ Helper text changes
✅ Trash button appears
```

### Test 3: Auto-Load on Return

```bash
1. Close browser tab
2. Open homepage again
3. Watch the loading process

Expected:
✅ NIP field auto-filled
✅ Loading spinner shows (500ms)
✅ Employee data loads automatically
✅ Message: "✅ Data dimuat dari cookie"
✅ Badge and trash button visible
```

### Test 4: Clear Cookie

```bash
1. With saved NIP, click trash icon
2. Check the UI and cookies

Expected:
✅ NIP field cleared
✅ Employee data cleared
✅ Cookie deleted from browser
✅ Message: "NIP yang tersimpan telah dihapus"
✅ Badge and trash button disappear
✅ Helper text back to default
```

### Test 5: Cookie Expiration

```bash
1. Manually set cookie to expire tomorrow
2. Wait until next day
3. Visit homepage

Expected:
✅ Cookie expired and deleted
✅ Empty form (no auto-load)
✅ Normal first visit behavior
```

### Test 6: Multiple Users (Shared Device)

```bash
# User A
1. Login with NIP A
2. Check status (cookie saved)
3. Logout/Close

# User B (same browser)
1. Open homepage
2. See User A's NIP loaded

Expected:
✅ User B can see User A's NIP
✅ User B can click trash to clear
✅ User B can input their own NIP
⚠️ Consider this for privacy!
```

---

## 🔒 Security & Privacy

### Cookie Properties:

```typescript
document.cookie = `absensi_nip=${value};expires=${expires};path=/`
```

**Properties:**
- ✅ `path=/` - Available across entire site
- ❌ No `HttpOnly` - Accessible via JavaScript (required for this use case)
- ❌ No `Secure` - Works on HTTP (development)
- ❌ No `SameSite` - Default browser behavior

### Privacy Considerations:

**⚠️ Important Notes:**

1. **Shared Device Risk:**
   - Cookie persists after browser close
   - Next user on same browser sees previous NIP
   - **Solution:** Add "Logout" or "Clear" button prominently

2. **Browser Storage:**
   - Cookies visible in DevTools
   - Not encrypted
   - **Not suitable for sensitive data**
   - NIP is semi-public info (used for attendance)

3. **Cookie Hijacking:**
   - No CSRF token
   - No session validation
   - **OK for this use case** (read-only employee lookup)

**Recommendations:**

```typescript
// For production, add these:
const setCookie = (name: string, value: string, days: number = 30) => {
  const expires = new Date()
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)
  
  // Add security flags
  document.cookie = `${name}=${value};` +
    `expires=${expires.toUTCString()};` +
    `path=/;` +
    `SameSite=Strict;` +  // CSRF protection
    `Secure`               // HTTPS only (production)
}
```

---

## 🎯 Benefits

### For Users:

1. **Convenience** ✅
   - No need to remember NIP
   - No typing errors
   - One-click access

2. **Speed** ✅
   - Auto-load on visit
   - Instant status check
   - Faster workflow

3. **Mobile-Friendly** ✅
   - Less typing on mobile
   - Better UX on small screens
   - Touch-friendly clear button

### For System:

1. **Better UX Metrics** ✅
   - Reduced bounce rate
   - Faster task completion
   - Higher engagement

2. **Less Errors** ✅
   - No typos
   - Consistent formatting
   - Normalized NIP

---

## 📊 Cookie Data Structure

### Storage Format:

```
Name:   absensi_nip
Value:  198001012005011001
Domain: localhost (or your domain)
Path:   /
Expires: Mon, 11 Dec 2025 07:00:00 GMT (30 days)
Size:   33 bytes
```

### Example in Browser:

```
DevTools → Application → Cookies → http://localhost:3000
┌──────────────┬────────────────────┬─────────┬──────┬─────────────┐
│ Name         │ Value              │ Domain  │ Path │ Expires     │
├──────────────┼────────────────────┼─────────┼──────┼─────────────┤
│ absensi_nip  │ 198001012005011001 │ localhost│ /   │ 30 days     │
└──────────────┴────────────────────┴─────────┴──────┴─────────────┘
```

---

## 🔄 User Flows

### Flow 1: New User

```
Visit Homepage
     ↓
Empty form
     ↓
Input NIP manually
     ↓
Click "Cek Status"
     ↓
✅ Cookie saved
     ↓
See employee data
     ↓
Can do absensi
```

### Flow 2: Returning User

```
Visit Homepage
     ↓
NIP auto-filled from cookie
     ↓
Auto-check status (500ms)
     ↓
✅ Employee data loaded
     ↓
Can immediately do absensi
```

### Flow 3: Shared Device User

```
Visit Homepage
     ↓
See previous user's NIP
     ↓
Click trash icon to clear
     ↓
Input own NIP
     ↓
Click "Cek Status"
     ↓
✅ Own NIP saved to cookie
```

---

## 🐛 Troubleshooting

### Issue 1: Cookie Not Saving

**Symptoms:**
- Click "Cek Status" but no cookie
- Badge doesn't appear

**Causes:**
- Browser blocking cookies
- Incognito/Private mode
- Browser settings

**Solutions:**
```bash
1. Check browser settings → Allow cookies
2. Check DevTools → Application → Cookies
3. Try different browser
4. Disable cookie blockers
```

### Issue 2: Auto-Load Not Working

**Symptoms:**
- Cookie exists but not auto-loading
- Have to manual click "Cek Status"

**Causes:**
- JavaScript error
- API endpoint down
- Network issue

**Solutions:**
```bash
1. Check browser console for errors
2. Check Network tab for failed requests
3. Clear cache and cookies
4. Reload page
```

### Issue 3: Cookie Not Clearing

**Symptoms:**
- Click trash but NIP still there
- Cookie persists after clear

**Causes:**
- Multiple cookies with same name
- Browser cache issue

**Solutions:**
```bash
1. Manually delete in DevTools
2. Clear all site data
3. Hard reload (Ctrl+Shift+R)
```

---

## 🚀 Future Enhancements

### 1. Multiple NIP Support

Store array of recent NIPs:

```typescript
const recentNips = ['198001012005011001', '198502022010011002']
setCookie('recent_nips', JSON.stringify(recentNips), 30)
```

Show dropdown of recent NIPs.

### 2. Remember Last Absensi Time

```typescript
const lastAbsensi = {
  nip: '198001012005011001',
  lastMasuk: '2025-11-11T08:00:00',
  lastPulang: '2025-11-11T17:00:00'
}
setCookie('last_absensi', JSON.stringify(lastAbsensi), 1)
```

Show quick stats.

### 3. Biometric/PIN Lock

Add security layer:

```typescript
const savedData = {
  nip: '198001012005011001',
  pin: '1234' // hashed
}
```

Require PIN to load saved NIP.

### 4. Session-Based Cookie

Use shorter expiration:

```typescript
setCookie('absensi_nip', nip, 1) // 1 day only
```

Better for shared devices.

---

## 📝 Summary

**What's Implemented:**
- ✅ Cookie storage (30 days)
- ✅ Auto-load on visit
- ✅ Auto-check status
- ✅ Visual indicators
- ✅ Clear functionality
- ✅ Helper text
- ✅ Mobile responsive

**How to Use:**
```
1. Input NIP
2. Click "Cek Status"
3. NIP saved automatically ✅
4. Next visit: Auto-loaded ✅
5. Click trash to clear 🗑️
```

**Benefits:**
- Faster workflow
- Better UX
- Less typing
- Mobile-friendly

**Status:** ✅ **READY TO USE!**

---

**Version:** 1.0  
**Last Updated:** November 11, 2025  
**Feature:** Cookie-based NIP persistence  
**Cookie Name:** `absensi_nip`  
**Expiration:** 30 days
