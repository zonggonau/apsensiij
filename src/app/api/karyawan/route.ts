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
        { nama: { contains: search } },
        { nip: { contains: search } },
        { fingerId: { contains: search } }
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
    console.error('Karyawan data error:', error)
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