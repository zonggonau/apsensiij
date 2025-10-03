import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const instansiId = searchParams.get('instansiId')
    const tanggal = searchParams.get('tanggal') // Format: YYYY-MM-DD
    const statusFilter = searchParams.get('status') // New status filter
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    // Build where clause for attendance data
    const where: any = {}
    
    if (instansiId && instansiId !== 'all') {
      where.karyawan = {
        instansiId: instansiId
      }
    }

    if (tanggal) {
      const startDate = new Date(tanggal)
      const endDate = new Date(tanggal)
      endDate.setDate(endDate.getDate() + 1)
      
      where.waktu = {
        gte: startDate,
        lt: endDate
      }
    }

    // Get all karyawan for monitoring (not just those with attendance)
    const whereKaryawan: any = {}
    
    if (instansiId && instansiId !== 'all') {
      whereKaryawan.instansiId = instansiId
    }

    const allKaryawan = await db.karyawan.findMany({
      where: whereKaryawan,
      include: {
        instansi: true
      },
      orderBy: { nama: 'asc' }
    })

    // Get attendance data for filtering
    const absensiData = await db.absensi.findMany({
      where,
      include: {
        karyawan: {
          include: {
            instansi: true
          }
        }
      },
      orderBy: {
        waktu: 'desc'
      }
    })

    // Get all instansi for filter
    const instansiList = await db.instansi.findMany({
      orderBy: { nama: 'asc' }
    })

    // Initialize summary for all karyawan
    const karyawanSummary = new Map()
    
    // Initialize all karyawan in summary
    allKaryawan.forEach(karyawan => {
      karyawanSummary.set(karyawan.id, {
        karyawan,
        masuk: null,
        pulang: null,
        totalMasuk: 0,
        totalPulang: 0
      })
    })
    
    // Process attendance data
    absensiData.forEach(record => {
      const karyawanId = record.karyawanId
      if (karyawanSummary.has(karyawanId)) {
        const summary = karyawanSummary.get(karyawanId)
        
        if (record.status === 'masuk') {
          summary.totalMasuk++
          if (!summary.masuk || record.waktu > summary.masuk) {
            summary.masuk = record.waktu
          }
        } else if (record.status === 'pulang') {
          summary.totalPulang++
          if (!summary.pulang || record.waktu > summary.pulang) {
            summary.pulang = record.waktu
          }
        }
      }
    })

    // Convert to array and calculate status
    const summary = Array.from(karyawanSummary.values()).map(item => {
      let status = 'Belum Absen'
      
      if (item.masuk && item.pulang) {
        status = 'Selesai'
      } else if (item.masuk) {
        status = 'Sedang Bekerja'
      } else if (item.totalPulang > 0) {
        status = 'Absen Tidak Lengkap'
      }

      return {
        ...item,
        status
      }
    })

    // Apply status filter if provided
    let filteredSummary = summary
    if (statusFilter && statusFilter !== 'all') {
      filteredSummary = summary.filter(item => {
        switch (statusFilter) {
          case 'sudah-absen':
            return item.status !== 'Belum Absen'
          case 'belum-absen':
            return item.status === 'Belum Absen'
          case 'sedang-bekerja':
            return item.status === 'Sedang Bekerja'
          case 'selesai':
            return item.status === 'Selesai'
          case 'absen-tidak-lengkap':
            return item.status === 'Absen Tidak Lengkap'
          default:
            return true
        }
      })
    }

    // Apply pagination
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedSummary = filteredSummary.slice(startIndex, endIndex)

    return NextResponse.json({
      summary: paginatedSummary,
      instansiList,
      totalRecords: filteredSummary.length, // Use filtered count for pagination
      totalPegawai: filteredSummary.length, // Total pegawai after all filters (not just allKaryawan)
      currentPage: page,
      totalPages: Math.ceil(filteredSummary.length / limit),
      hasNextPage: page < Math.ceil(filteredSummary.length / limit),
      hasPreviousPage: page > 1
    })

  } catch (error) {
    console.error('Monitoring error:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat mengambil data monitoring' },
      { status: 500 }
    )
  }
}