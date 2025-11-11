import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const instansiId = searchParams.get('instansiId')
    const tanggal = searchParams.get('tanggal') // Format: YYYY-MM-DD
    const statusFilter = searchParams.get('status') // New status filter
    const searchQuery = searchParams.get('search') // Search by name or NIP
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    // Build where clause for attendance data
    const where: any = {}
    
    if (instansiId && instansiId !== 'all') {
      where.karyawan = {
        instansiId: instansiId
      }
    }

    // IMPORTANT: Default to TODAY if no date filter is provided
    // This ensures stats are calculated for current day, not all historical data
    const effectiveTanggal = tanggal || new Date().toISOString().split('T')[0]
    
    const startDate = new Date(effectiveTanggal)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(effectiveTanggal)
    endDate.setDate(endDate.getDate() + 1)
    endDate.setHours(0, 0, 0, 0)
    
    where.waktu = {
      gte: startDate,
      lt: endDate
    }

    // Get all karyawan for monitoring (not just those with attendance)
    const whereKaryawan: any = {}
    
    if (instansiId && instansiId !== 'all') {
      whereKaryawan.instansiId = instansiId
    }

    // Add search filter for name or NIP
    if (searchQuery) {
      whereKaryawan.OR = [
        { nama: { contains: searchQuery, mode: 'insensitive' } },
        { nip: { contains: searchQuery, mode: 'insensitive' } }
      ]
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

    // Get time settings for advanced statistics
    const pengaturanJam = await db.pengaturanJam.findMany({
      where: { isActive: true }
    })
    
    const jamMasukSetting = pengaturanJam.find(p => p.kategori === 'masuk')
    const jamPulangSetting = pengaturanJam.find(p => p.kategori === 'pulang')
    
    // Helper function to parse time string "HH:MM" to minutes
    const timeToMinutes = (timeStr: string) => {
      const [hours, minutes] = timeStr.split(':').map(Number)
      return hours * 60 + minutes
    }
    
    // Helper function to get time in minutes from Date
    const dateToMinutes = (date: Date) => {
      return date.getHours() * 60 + date.getMinutes()
    }
    
    // Calculate advanced statistics
    let datangCepat = 0
    let datangTerlambat = 0
    let pulangCepat = 0
    let pulangPalingLama = 0
    let longestDuration = 0
    let longestDurationEmployee: any = null
    
    if (jamMasukSetting && jamPulangSetting) {
      const jamMasukMinutes = timeToMinutes(jamMasukSetting.jamMulai)
      const jamPulangMinutes = timeToMinutes(jamPulangSetting.jamMulai)
      
      summary.forEach(item => {
        if (item.masuk) {
          const masukMinutes = dateToMinutes(new Date(item.masuk))
          
          // Datang cepat: sebelum jam masuk standar
          if (masukMinutes < jamMasukMinutes) {
            datangCepat++
          }
          
          // Datang terlambat: setelah jam masuk standar
          if (masukMinutes > jamMasukMinutes) {
            datangTerlambat++
          }
        }
        
        if (item.pulang) {
          const pulangMinutes = dateToMinutes(new Date(item.pulang))
          
          // Pulang cepat: sebelum jam pulang standar
          if (pulangMinutes < jamPulangMinutes) {
            pulangCepat++
          }
          
          // Pulang paling lama: setelah jam pulang standar
          if (pulangMinutes > jamPulangMinutes) {
            pulangPalingLama++
          }
        }
        
        // Calculate duration in office (only if both masuk and pulang exist)
        if (item.masuk && item.pulang) {
          const duration = new Date(item.pulang).getTime() - new Date(item.masuk).getTime()
          const durationMinutes = duration / (1000 * 60)
          
          if (durationMinutes > longestDuration) {
            longestDuration = durationMinutes
            longestDurationEmployee = {
              karyawan: item.karyawan,
              masuk: item.masuk,
              pulang: item.pulang,
              duration: durationMinutes
            }
          }
        }
      })
    }
    
    // Calculate full statistics (before pagination) for accurate charts
    const stats = {
      selesai: summary.filter(s => s.status === 'Selesai').length,
      sedangBekerja: summary.filter(s => s.status === 'Sedang Bekerja').length,
      belumAbsen: summary.filter(s => s.status === 'Belum Absen').length,
      absenTidakLengkap: summary.filter(s => s.status === 'Absen Tidak Lengkap').length,
      sudahAbsen: summary.filter(s => s.status !== 'Belum Absen').length,
      // New advanced statistics
      datangCepat,
      datangTerlambat,
      pulangCepat,
      pulangPalingLama,
      longestDurationEmployee
    }

    // Calculate statistics per instansi for accurate charts
    const instansiStats = instansiList.map(instansi => {
      const instansiSummary = summary.filter(s => s.karyawan.instansi.id === instansi.id)
      return {
        instansi: {
          id: instansi.id,
          nama: instansi.nama,
          kode: instansi.kode
        },
        total: instansiSummary.length,
        sudahAbsen: instansiSummary.filter(s => s.status !== 'Belum Absen').length,
        belumAbsen: instansiSummary.filter(s => s.status === 'Belum Absen').length,
        selesai: instansiSummary.filter(s => s.status === 'Selesai').length,
        sedangBekerja: instansiSummary.filter(s => s.status === 'Sedang Bekerja').length,
        absenTidakLengkap: instansiSummary.filter(s => s.status === 'Absen Tidak Lengkap').length
      }
    })

    // Apply pagination
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedSummary = filteredSummary.slice(startIndex, endIndex)

    return NextResponse.json({
      summary: paginatedSummary,
      instansiList,
      totalRecords: filteredSummary.length, // Use filtered count for pagination
      totalPegawai: allKaryawan.length, // FIXED: Total ALL karyawan in selected instansi (not filtered by status/date)
      stats, // Add full statistics for charts
      instansiStats, // Add per-instansi statistics for charts
      currentPage: page,
      totalPages: Math.ceil(filteredSummary.length / limit),
      hasNextPage: page < Math.ceil(filteredSummary.length / limit),
      hasPreviousPage: page > 1
    })

  } catch (error) {
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat mengambil data monitoring' },
      { status: 500 }
    )
  }
}