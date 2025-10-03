import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    // Check if settings already exist
    const existingSettings = await db.pengaturanJam.findMany()
    
    if (existingSettings.length > 0) {
      return NextResponse.json({
        message: 'Pengaturan jam sudah ada',
        settings: existingSettings
      })
    }

    // Create default settings
    const defaultSettings = [
      {
        kategori: 'masuk',
        jamMulai: '07:30',
        jamSelesai: '08:30',
        keterangan: 'Jam masuk kerja normal',
        isActive: true
      },
      {
        kategori: 'pulang',
        jamMulai: '13:30',
        jamSelesai: '14:30',
        keterangan: 'Jam pulang kerja normal',
        isActive: true
      }
    ]

    const createdSettings = await Promise.all(
      defaultSettings.map(setting => 
        db.pengaturanJam.create({ data: setting })
      )
    )

    return NextResponse.json({
      message: 'Pengaturan jam default berhasil dibuat',
      settings: createdSettings
    })
  } catch (error) {
    console.error('Error initializing pengaturan jam:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat menginisialisasi pengaturan jam' },
      { status: 500 }
    )
  }
}