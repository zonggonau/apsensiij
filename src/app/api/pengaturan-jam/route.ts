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
    console.error('Error fetching pengaturan jam:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat mengambil data pengaturan jam' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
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
    console.error('Error creating pengaturan jam:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat membuat pengaturan jam' },
      { status: 500 }
    )
  }
}