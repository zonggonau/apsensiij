import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import * as xlsx from 'xlsx'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ message: 'File tidak ditemukan' }, { status: 400 })
    }

    // Validate file type
    const validExtensions = ['.xlsx', '.xls', '.csv']
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
    if (!validExtensions.includes(fileExtension)) {
      return NextResponse.json({ 
        message: `File harus berformat Excel (.xlsx, .xls) atau CSV (.csv)` 
      }, { status: 400 })
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ message: 'Ukuran file terlalu besar (maksimal 5MB)' }, { status: 400 })
    }

    // Read file
    const buffer = await file.arrayBuffer()
    const workbook = xlsx.read(buffer, { type: 'buffer' })
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const data = xlsx.utils.sheet_to_json(worksheet) as any[]

    if (data.length === 0) {
      return NextResponse.json({ message: 'File kosong atau tidak ada data yang valid' }, { status: 400 })
    }

    // Parse Excel format data (A: ID Finger, B: Nama, C: NIP, D: Instansi)
    const karyawanData: any[] = []
    
    for (let i = 0; i < data.length; i++) {
      const row = data[i]
      
      // Get columns A, B, C, D (index 0, 1, 2, 3)
      const keys = Object.keys(row)
      const fingerId = String(row[keys[0]] || '').trim() // Column A
      const nama = String(row[keys[1]] || '').trim()     // Column B
      const nip = String(row[keys[2]] || '').trim()      // Column C
      const instansiNama = String(row[keys[3]] || '').trim() // Column D
      
      // Only process rows with valid data (at least ID Finger and Nama)
      if (fingerId && nama) {
        karyawanData.push({
          fingerId,
          nama,
          nip,
          instansiNama
        })
      }
    }

    if (karyawanData.length === 0) {
      return NextResponse.json({ message: 'Tidak ada data karyawan yang valid ditemukan. Pastikan format file benar.' }, { status: 400 })
    }

    let successCount = 0
    let errorCount = 0
    const errors: string[] = []
    const processedInstansi = new Set<string>()
    const processedNIPs = new Set<string>()

    console.log(`Processing ${karyawanData.length} karyawan records`)

    // Process each karyawan
    for (let i = 0; i < karyawanData.length; i++) {
      const karyawanRecord = karyawanData[i]
      
      try {
        const { fingerId, nama, nip, instansiNama } = karyawanRecord

        // Validate required fields
        if (!fingerId) {
          errors.push(`Record ${i + 1}: ID Finger wajib diisi`)
          errorCount++
          continue
        }

        if (!nama) {
          errors.push(`Record ${i + 1}: Nama wajib diisi`)
          errorCount++
          continue
        }

        if (!nip) {
          errors.push(`Record ${i + 1}: NIP wajib diisi`)
          errorCount++
          continue
        }

        if (!instansiNama) {
          errors.push(`Record ${i + 1}: Instansi wajib diisi`)
          errorCount++
          continue
        }

        // Check for duplicate NIP
        if (processedNIPs.has(nip)) {
          errors.push(`Record ${i + 1}: NIP ${nip} sudah ada di file ini`)
          errorCount++
          continue
        }
        processedNIPs.add(nip)

        // Create or get instansi
        let instansi = await db.instansi.findUnique({
          where: { nama: instansiNama }
        })

        if (!instansi) {
          instansi = await db.instansi.create({
            data: {
              nama: instansiNama,
              kode: instansiNama.substring(0, 3).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase()
            }
          })
          processedInstansi.add(instansiNama)
        }

        // Create or update karyawan
        await db.karyawan.upsert({
          where: { fingerId },
          update: {
            nama,
            nip,
            instansiId: instansi.id
          },
          create: {
            fingerId,
            nama,
            nip,
            instansiId: instansi.id
          }
        })

        successCount++

      } catch (error) {
        console.error(`Error processing record ${i + 1}:`, error)
        errors.push(`Record ${i + 1}: ${error instanceof Error ? error.message : 'Error tidak diketahui'}`)
        errorCount++
      }
    }

    console.log(`Upload completed: ${successCount} success, ${errorCount} errors, ${processedInstansi.size} instansi created`)

    return NextResponse.json({
      message: 'Upload data karyawan selesai',
      successCount,
      errorCount,
      errors: errors.slice(0, 20), // Limit errors to first 20
      totalProcessed: karyawanData.length,
      instansiCreated: processedInstansi.size,
      newInstansi: Array.from(processedInstansi)
    })

  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat memproses file. Pastikan file format Excel benar.' },
      { status: 500 }
    )
  }
}