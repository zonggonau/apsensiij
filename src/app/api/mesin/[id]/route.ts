import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { nama, sn, password, lokasi, url, isActive } = body

    // Check if mesin exists
    const existingMesin = await db.mesinFingerprint.findUnique({
      where: { id: params.id }
    })

    if (!existingMesin) {
      return NextResponse.json(
        { message: 'Mesin tidak ditemukan' },
        { status: 404 }
      )
    }

    // Check if SN already exists (if SN is being changed)
    if (sn && sn !== existingMesin.sn) {
      const snExists = await db.mesinFingerprint.findUnique({
        where: { sn }
      })

      if (snExists) {
        return NextResponse.json(
          { message: 'SN mesin sudah terdaftar' },
          { status: 400 }
        )
      }
    }

    const mesin = await db.mesinFingerprint.update({
      where: { id: params.id },
      data: {
        ...(nama && { nama }),
        ...(sn && { sn }),
        ...(password && { password }),
        ...(lokasi !== undefined && { lokasi: lokasi || null }),
        ...(url !== undefined && { url: url || null }),
        ...(isActive !== undefined && { isActive })
      }
    })

    return NextResponse.json({
      message: 'Mesin fingerprint berhasil diperbarui',
      mesin
    })
  } catch (error) {
    console.error('Error updating mesin:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat memperbarui mesin' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check if mesin exists
    const existingMesin = await db.mesinFingerprint.findUnique({
      where: { id: params.id }
    })

    if (!existingMesin) {
      return NextResponse.json(
        { message: 'Mesin tidak ditemukan' },
        { status: 404 }
      )
    }

    await db.mesinFingerprint.delete({
      where: { id: params.id }
    })

    return NextResponse.json({
      message: 'Mesin fingerprint berhasil dihapus'
    })
  } catch (error) {
    console.error('Error deleting mesin:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat menghapus mesin' },
      { status: 500 }
    )
  }
}