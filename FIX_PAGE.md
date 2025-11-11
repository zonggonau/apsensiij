# 🔧 URGENT FIX: page.tsx Build Error

## Error
```
Return statement is not allowed here
```

## Masalah
File `src/app/page.tsx` masih memiliki code lama yang menyebabkan build error.

---

## ✅ SOLUSI CEPAT (Copy-Paste)

### Step 1: Buka File
Buka file: `src/app/page.tsx`

### Step 2: Delete ALL Content
- Tekan `Ctrl + A` (select all)
- Tekan `Delete`

### Step 3: Paste Code Baru
Copy dan paste code ini:

```typescript
import AbsensiWebPage from '@/components/AbsensiWebPage'

export default function Home() {
  return <AbsensiWebPage />
}
```

### Step 4: Save
- Tekan `Ctrl + S`
- Build error akan hilang

---

## Alternative: Copy dari page_new.tsx

File `src/app/page_new.tsx` sudah berisi code yang benar.

**Windows:**
```cmd
cd src\app
del page.tsx
ren page_new.tsx page.tsx
```

**PowerShell:**
```powershell
cd src/app
Remove-Item page.tsx
Rename-Item page_new.tsx page.tsx
```

---

## Verification

After fix, jalankan:
```bash
npm run dev
```

Should work without errors! ✅

---

**IMPORTANT:** File `page.tsx` harus HANYA berisi 5 baris code di atas, tidak boleh ada code lain!
