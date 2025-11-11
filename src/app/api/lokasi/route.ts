import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET: Fetch all locations
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const activeOnly = searchParams.get('activeOnly') === 'true'

    const locations = await db.lokasiKantor.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      success: true,
      data: locations
    })

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data lokasi' },
      { status: 500 }
    )
  }
}

// POST: Create new location
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { nama, latitude, longitude, radius, alamat, keterangan } = body

    // Validation
    if (!nama || !latitude || !longitude || !radius) {
      return NextResponse.json(
        { success: false, message: 'Nama, latitude, longitude, dan radius wajib diisi' },
        { status: 400 }
      )
    }

    // Validate latitude & longitude
    if (latitude < -90 || latitude > 90) {
      return NextResponse.json(
        { success: false, message: 'Latitude harus antara -90 dan 90' },
        { status: 400 }
      )
    }

    if (longitude < -180 || longitude > 180) {
      return NextResponse.json(
        { success: false, message: 'Longitude harus antara -180 dan 180' },
        { status: 400 }
      )
    }

    // Validate radius (must be positive)
    if (radius <= 0) {
      return NextResponse.json(
        { success: false, message: 'Radius harus lebih besar dari 0' },
        { status: 400 }
      )
    }

    const location = await db.lokasiKantor.create({
      data: {
        nama,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        radius: parseInt(radius),
        alamat: alamat || null,
        keterangan: keterangan || null,
        isActive: true
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Lokasi berhasil ditambahkan',
      data: location
    })

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Gagal menambahkan lokasi' },
      { status: 500 }
    )
  }
}

// PUT: Update location
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, nama, latitude, longitude, radius, alamat, keterangan, isActive } = body

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'ID lokasi wajib diisi' },
        { status: 400 }
      )
    }

    // Check if location exists
    const existingLocation = await db.lokasiKantor.findUnique({
      where: { id }
    })

    if (!existingLocation) {
      return NextResponse.json(
        { success: false, message: 'Lokasi tidak ditemukan' },
        { status: 404 }
      )
    }

    const updateData: any = {}
    if (nama !== undefined) updateData.nama = nama
    if (latitude !== undefined) updateData.latitude = parseFloat(latitude)
    if (longitude !== undefined) updateData.longitude = parseFloat(longitude)
    if (radius !== undefined) updateData.radius = parseInt(radius)
    if (alamat !== undefined) updateData.alamat = alamat || null
    if (keterangan !== undefined) updateData.keterangan = keterangan || null
    if (isActive !== undefined) updateData.isActive = isActive

    const location = await db.lokasiKantor.update({
      where: { id },
      data: updateData
    })

    return NextResponse.json({
      success: true,
      message: 'Lokasi berhasil diupdate',
      data: location
    })

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Gagal mengupdate lokasi' },
      { status: 500 }
    )
  }
}

// DELETE: Delete location
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'ID lokasi wajib diisi' },
        { status: 400 }
      )
    }

    await db.lokasiKantor.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      message: 'Lokasi berhasil dihapus'
    })

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Gagal menghapus lokasi' },
      { status: 500 }
    )
  }
}
