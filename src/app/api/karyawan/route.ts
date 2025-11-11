import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const instansiId = searchParams.get('instansiId')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const sortBy = searchParams.get('sortBy') || 'nama'
    const sortOrder = searchParams.get('sortOrder') || 'asc'

    // Build where clause
    const where: any = {}
    
    if (instansiId && instansiId !== 'all') {
      where.instansiId = instansiId
    }

    if (search) {
      where.OR = [
        { nama: { contains: search, mode: 'insensitive' } },
        { nip: { contains: search, mode: 'insensitive' } },
        { fingerId: { contains: search, mode: 'insensitive' } }
      ]
    }

    // Build order clause
    const orderBy: any = {}
    orderBy[sortBy] = sortOrder

    // Get total count
    const totalCount = await db.karyawan.count({ where })

    // Get karyawan data with pagination
    const karyawanList = await db.karyawan.findMany({
      where,
      include: {
        instansi: true
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit
    })

    // Get all instansi for filter
    const instansiList = await db.instansi.findMany({
      orderBy: { nama: 'asc' }
    })

    return NextResponse.json({
      karyawanList,
      instansiList,
      totalRecords: totalCount,
      currentPage: page,
      totalPages: Math.ceil(totalCount / limit),
      hasNextPage: page < Math.ceil(totalCount / limit),
      hasPreviousPage: page > 1
    })

  } catch (error) {
    let errorMessage = 'Terjadi kesalahan saat mengambil data karyawan'
    
    if (error instanceof Error) {
      if (error.message.includes('mode')) {
        errorMessage = 'Terjadi kesalahan pada parameter pencarian. Silakan coba lagi.'
      } else {
        errorMessage = `Terjadi kesalahan: ${error.message}`
      }
    }
    
    return NextResponse.json(
      { message: errorMessage },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, nama, nip, instansiId } = body

    // Validation
    if (!id) {
      return NextResponse.json(
        { message: 'ID karyawan harus diisi' },
        { status: 400 }
      )
    }

    if (!nama || !nip || !instansiId) {
      return NextResponse.json(
        { message: 'Nama, NIP, dan Instansi harus diisi' },
        { status: 400 }
      )
    }

    // Normalize NIP
    const normalizedNip = nip.toString().replace(/\s+/g, '').trim()

    // Check if karyawan exists
    const existingKaryawan = await db.karyawan.findUnique({
      where: { id }
    })

    if (!existingKaryawan) {
      return NextResponse.json(
        { message: 'Data karyawan tidak ditemukan' },
        { status: 404 }
      )
    }

    // Check if NIP is already used by another employee
    if (normalizedNip !== existingKaryawan.nip) {
      const nipExists = await db.karyawan.findFirst({
        where: {
          nip: normalizedNip,
          id: { not: id }
        }
      })

      if (nipExists) {
        return NextResponse.json(
          { message: 'NIP sudah digunakan oleh pegawai lain' },
          { status: 400 }
        )
      }
    }

    // Check if instansi exists
    const instansiExists = await db.instansi.findUnique({
      where: { id: instansiId }
    })

    if (!instansiExists) {
      return NextResponse.json(
        { message: 'Instansi tidak ditemukan' },
        { status: 404 }
      )
    }

    // Update karyawan
    const updatedKaryawan = await db.karyawan.update({
      where: { id },
      data: {
        nama: nama.trim(),
        nip: normalizedNip,
        instansiId
      },
      include: {
        instansi: true
      }
    })

    return NextResponse.json({
      message: 'Data karyawan berhasil diperbarui',
      data: updatedKaryawan
    })

  } catch (error) {
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat memperbarui data karyawan' },
      { status: 500 }
    )
  }
}