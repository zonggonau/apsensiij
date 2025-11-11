import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const pengaturanJam = await db.pengaturanJam.findMany({
      orderBy: [
        { kategori: 'asc' },
        { createdAt: 'desc' }
      ]
    })

    return NextResponse.json(pengaturanJam)
  } catch (error) {
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat mengambil data pengaturan jam' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Handle bulk settings update
    if (body.settings && Array.isArray(body.settings)) {
      const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
      
      // Validate all settings
      for (const setting of body.settings) {
        if (!setting.kategori || !setting.jamMulai || !setting.jamSelesai) {
          return NextResponse.json(
            { message: 'Semua field harus diisi' },
            { status: 400 }
          )
        }
        if (!timeRegex.test(setting.jamMulai) || !timeRegex.test(setting.jamSelesai)) {
          return NextResponse.json(
            { message: 'Format jam tidak valid. Gunakan format HH:MM' },
            { status: 400 }
          )
        }
      }
      
      // Deactivate all existing settings
      await db.pengaturanJam.updateMany({
        data: { isActive: false }
      })
      
      // Create new settings
      const results = await Promise.all(
        body.settings.map((setting: any) =>
          db.pengaturanJam.create({
            data: {
              kategori: setting.kategori,
              jamMulai: setting.jamMulai,
              jamSelesai: setting.jamSelesai,
              keterangan: setting.keterangan || null,
              isActive: true
            }
          })
        )
      )
      
      return NextResponse.json({ 
        message: 'Pengaturan berhasil disimpan', 
        data: results 
      })
    }
    
    // Handle single setting (backward compatibility)
    const { kategori, jamMulai, jamSelesai, keterangan, isActive } = body

    // Validate required fields
    if (!kategori || !jamMulai || !jamSelesai) {
      return NextResponse.json(
        { message: 'Kategori, jam mulai, dan jam selesai harus diisi' },
        { status: 400 }
      )
    }

    // Validate kategori
    if (kategori !== 'masuk' && kategori !== 'pulang') {
      return NextResponse.json(
        { message: 'Kategori harus "masuk" atau "pulang"' },
        { status: 400 }
      )
    }

    // Validate time format
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
    if (!timeRegex.test(jamMulai) || !timeRegex.test(jamSelesai)) {
      return NextResponse.json(
        { message: 'Format jam tidak valid. Gunakan format HH:MM' },
        { status: 400 }
      )
    }

    // If setting is active, deactivate other settings for the same category
    if (isActive) {
      await db.pengaturanJam.updateMany({
        where: { kategori },
        data: { isActive: false }
      })
    }

    const pengaturanJam = await db.pengaturanJam.create({
      data: {
        kategori,
        jamMulai,
        jamSelesai,
        keterangan: keterangan || null,
        isActive: isActive ?? true
      }
    })

    return NextResponse.json(pengaturanJam)
  } catch (error) {
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat membuat pengaturan jam' },
      { status: 500 }
    )
  }
}