import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const mesinId = formData.get('mesinId') as string

    if (!file) {
      return NextResponse.json({ message: 'File tidak ditemukan' }, { status: 400 })
    }

    // Validate file type
    if (!file.name.endsWith('.dat')) {
      return NextResponse.json({ message: 'File harus berformat .dat' }, { status: 400 })
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ message: 'Ukuran file terlalu besar (maksimal 10MB)' }, { status: 400 })
    }

    // Read file as text
    const text = await file.text()
    const lines = text.split('\n').filter(line => line.trim())

    if (lines.length === 0) {
      return NextResponse.json({ message: 'File kosong atau tidak ada data yang valid' }, { status: 400 })
    }

    let successCount = 0
    let errorCount = 0
    let skippedCount = 0
    const errors: string[] = []
    const processedFingerIds = new Set<string>()

    console.log(`Processing ${lines.length} lines from attlog.dat`)

    // Process each line
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue

      try {
        // Parse attlog.dat format
        // Support both tab and space separated formats
        let parts: string[]
        if (line.includes('\t')) {
          parts = line.split('\t')
        } else {
          parts = line.split(/\s+/)
        }
        
        if (parts.length < 4) {
          errors.push(`Baris ${i + 1}: Format tidak valid - minimal 4 kolom diperlukan`)
          errorCount++
          continue
        }

        const rawFingerId = parts[0].trim()
        const fingerId = rawFingerId.startsWith('ID') ? rawFingerId : rawFingerId // Keep 'ID' prefix if present, otherwise use as-is
        const waktuStr = parts[1].trim()
        const statusFlag = parseInt(parts[3]) // Column 4 (0-indexed as 3)

        // Validate fingerId
        if (!fingerId) {
          errors.push(`Baris ${i + 1}: ID Finger tidak valid`)
          errorCount++
          continue
        }

        // Validate status (0 = masuk, 1 = pulang)
        if (isNaN(statusFlag) || (statusFlag !== 0 && statusFlag !== 1)) {
          skippedCount++
          continue // Skip invalid status
        }

        const status = statusFlag === 0 ? 'masuk' : 'pulang'

        // Parse datetime with multiple format support
        let waktu: Date
        try {
          // Try standard format first
          waktu = new Date(waktuStr)
          if (isNaN(waktu.getTime())) {
            // Try alternative formats
            const cleanDateTime = waktuStr.replace(/[^\d\-:\s]/g, '').trim()
            waktu = new Date(cleanDateTime)
          }
          
          if (isNaN(waktu.getTime())) {
            errors.push(`Baris ${i + 1}: Format waktu tidak valid - ${waktuStr}`)
            errorCount++
            continue
          }
        } catch (dateError) {
          errors.push(`Baris ${i + 1}: Error parsing waktu - ${waktuStr}`)
          errorCount++
          continue
        }

        // Find karyawan by fingerId
        const karyawan = await db.karyawan.findUnique({
          where: { fingerId }
        })

        if (!karyawan) {
          errors.push(`Baris ${i + 1}: Karyawan dengan ID Finger ${fingerId} tidak ditemukan`)
          errorCount++
          continue
        }

        // Check for duplicate attendance within 1 minute
        const oneMinuteAgo = new Date(waktu.getTime() - 60000)
        const oneMinuteLater = new Date(waktu.getTime() + 60000)
        
        const existingAbsensi = await db.absensi.findFirst({
          where: {
            karyawanId: karyawan.id,
            status: status,
            waktu: {
              gte: oneMinuteAgo,
              lte: oneMinuteLater
            }
          }
        })

        if (existingAbsensi) {
          skippedCount++
          continue // Skip duplicate
        }

        // Create absensi record
        await db.absensi.create({
          data: {
            karyawanId: karyawan.id,
            fingerId,
            waktu,
            status,
            mesinId: mesinId || null
          }
        })

        successCount++
        processedFingerIds.add(fingerId)

      } catch (error) {
        console.error(`Error processing line ${i + 1}:`, error)
        errors.push(`Baris ${i + 1}: ${error instanceof Error ? error.message : 'Error tidak diketahui'}`)
        errorCount++
      }
    }

    console.log(`Upload completed: ${successCount} success, ${errorCount} errors, ${skippedCount} skipped`)

    return NextResponse.json({
      message: 'Upload data absensi selesai',
      successCount,
      errorCount,
      skippedCount,
      errors: errors.slice(0, 20), // Limit errors to first 20
      totalProcessed: lines.length,
      uniqueFingerIds: processedFingerIds.size
    })

  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat memproses file' },
      { status: 500 }
    )
  }
}