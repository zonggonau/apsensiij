import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const mesinList = await db.mesinFingerprint.findMany({
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(mesinList)
  } catch (error) {
    console.error('Error fetching mesin:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat mengambil data mesin' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { nama, sn, password, lokasi, url } = body

    if (!nama || !sn || !password) {
      return NextResponse.json(
        { message: 'Nama, SN, dan password wajib diisi' },
        { status: 400 }
      )
    }

    // Check if SN already exists
    const existingMesin = await db.mesinFingerprint.findUnique({
      where: { sn }
    })

    if (existingMesin) {
      return NextResponse.json(
        { message: 'SN mesin sudah terdaftar' },
        { status: 400 }
      )
    }

    const mesin = await db.mesinFingerprint.create({
      data: {
        nama,
        sn,
        password,
        lokasi: lokasi || null,
        url: url || null
      }
    })

    return NextResponse.json({
      message: 'Mesin fingerprint berhasil ditambahkan',
      mesin
    })
  } catch (error) {
    console.error('Error creating mesin:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat menambah mesin' },
      { status: 500 }
    )
  }
}