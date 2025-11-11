import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const instansiId = searchParams.get('instansiId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const format = searchParams.get('format') // 'daily' or 'monthly'

    // Build where clause
    const where: any = {}
    
    if (instansiId && instansiId !== 'all') {
      where.karyawan = {
        instansiId: instansiId
      }
    }

    if (startDate && endDate) {
      where.waktu = {
        gte: new Date(startDate),
        lte: new Date(endDate + 'T23:59:59')
      }
    }

    // Get attendance data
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
        waktu: 'asc'
      }
    })

    // Group by date and karyawan
    const dailyReport = new Map()
    
    absensiData.forEach(record => {
      const dateKey = record.waktu.toISOString().split('T')[0]
      const karyawanId = record.karyawanId
      
      if (!dailyReport.has(dateKey)) {
        dailyReport.set(dateKey, new Map())
      }
      
      if (!dailyReport.get(dateKey).has(karyawanId)) {
        dailyReport.get(dateKey).set(karyawanId, {
          karyawan: record.karyawan,
          masuk: [],
          pulang: [],
          status: 'Tidak Hadir'
        })
      }
      
      const dayData = dailyReport.get(dateKey).get(karyawanId)
      
      if (record.status === 'masuk') {
        dayData.masuk.push(record.waktu)
      } else if (record.status === 'pulang') {
        dayData.pulang.push(record.waktu)
      }
    })

    // Process daily data and calculate status
    const reportData: Array<{
      tanggal: string
      pegawai: any
      jamMasuk: Date | null
      jamPulang: Date | null
      status: string
      totalMasuk: number
      totalPulang: number
    }> = []
    
    for (const [date, karyawanMap] of dailyReport) {
      for (const [karyawanId, data] of karyawanMap) {
        // Get earliest masuk and latest pulang
        const firstMasuk = data.masuk.length > 0 ? 
          new Date(Math.min(...data.masuk.map(d => d.getTime()))) : null
        const lastPulang = data.pulang.length > 0 ? 
          new Date(Math.max(...data.pulang.map(d => d.getTime()))) : null
        
        // Determine status
        let status = 'Tidak Hadir'
        if (firstMasuk && lastPulang) {
          status = 'Hadir'
        } else if (firstMasuk) {
          status = 'Belum Pulang'
        } else if (lastPulang) {
          status = 'Absen Tidak Lengkap'
        }
        
        reportData.push({
          tanggal: date,
          pegawai: data.karyawan,
          jamMasuk: firstMasuk,
          jamPulang: lastPulang,
          status,
          totalMasuk: data.masuk.length,
          totalPulang: data.pulang.length
        })
      }
    }

    // Get all instansi for filter
    const instansiList = await db.instansi.findMany({
      orderBy: { nama: 'asc' }
    })

    // If format is monthly, return monthly table format
    if (format === 'monthly') {
      return await generateMonthlyReport(startDate, endDate, instansiId, instansiList)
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
      
      reportData.forEach(item => {
        if (item.jamMasuk) {
          const masukMinutes = dateToMinutes(new Date(item.jamMasuk))
          
          // Datang cepat: sebelum jam masuk standar
          if (masukMinutes < jamMasukMinutes) {
            datangCepat++
          }
          
          // Datang terlambat: setelah jam masuk standar
          if (masukMinutes > jamMasukMinutes) {
            datangTerlambat++
          }
        }
        
        if (item.jamPulang) {
          const pulangMinutes = dateToMinutes(new Date(item.jamPulang))
          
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
        if (item.jamMasuk && item.jamPulang) {
          const duration = new Date(item.jamPulang).getTime() - new Date(item.jamMasuk).getTime()
          const durationMinutes = duration / (1000 * 60)
          
          if (durationMinutes > longestDuration) {
            longestDuration = durationMinutes
            longestDurationEmployee = {
              pegawai: item.pegawai,
              tanggal: item.tanggal,
              jamMasuk: item.jamMasuk,
              jamPulang: item.jamPulang,
              duration: durationMinutes
            }
          }
        }
      })
    }

    // Calculate summary statistics
    const summary = {
      totalHadir: reportData.filter(r => r.status === 'Hadir').length,
      totalTidakHadir: reportData.filter(r => r.status === 'Tidak Hadir').length,
      totalBelumPulang: reportData.filter(r => r.status === 'Belum Pulang').length,
      totalAbsenTidakLengkap: reportData.filter(r => r.status === 'Absen Tidak Lengkap').length,
      // New advanced statistics
      datangCepat,
      datangTerlambat,
      pulangCepat,
      pulangPalingLama,
      longestDurationEmployee
    }

    return NextResponse.json({
      reportData,
      instansiList,
      summary,
      totalRecords: reportData.length
    })

  } catch (error) {
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat mengambil data laporan' },
      { status: 500 }
    )
  }
}

async function generateMonthlyReport(
  startDate: string | null, 
  endDate: string | null, 
  instansiId: string | null,
  instansiList: any[]
) {
  // Default to current month if no dates provided
  if (!startDate || !endDate) {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth()
    startDate = new Date(year, month, 1).toISOString().split('T')[0]
    endDate = new Date(year, month + 1, 0).toISOString().split('T')[0]
  }

  // Get all karyawan based on filter
  const whereKaryawan: any = {}
  if (instansiId && instansiId !== 'all') {
    whereKaryawan.instansiId = instansiId
  }

  const allKaryawan = await db.karyawan.findMany({
    where: whereKaryawan,
    include: {
      instansi: true
    },
    orderBy: [
      { instansi: { nama: 'asc' } },
      { nama: 'asc' }
    ]
  })

  // Get attendance data for the date range
  const whereAbsensi: any = {}
  if (startDate && endDate) {
    whereAbsensi.waktu = {
      gte: new Date(startDate),
      lte: new Date(endDate + 'T23:59:59')
    }
  }

  const absensiData = await db.absensi.findMany({
    where: whereAbsensi,
    include: {
      karyawan: {
        include: {
          instansi: true
        }
      }
    },
    orderBy: {
      waktu: 'asc'
    }
  })

  // Get holidays for the date range
  const holidays = await db.hariLibur.findMany({
    where: {
      tanggal: {
        gte: new Date(startDate),
        lte: new Date(endDate)
      },
      isActive: true
    },
    orderBy: {
      tanggal: 'asc'
    }
  })

  // Create a Set of holiday dates for quick lookup
  const holidayDates = new Set(
    holidays.map(h => h.tanggal.toISOString().split('T')[0])
  )

  // Generate date range (excluding weekends and holidays)
  const dates = []
  const allDates = []
  const start = new Date(startDate)
  const end = new Date(endDate)
  
  for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    const dateKey = date.toISOString().split('T')[0]
    const dayOfWeek = date.getDay()
    allDates.push(new Date(date))
    
    // Skip Saturday (6) and Sunday (0), but include holidays
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      dates.push(new Date(date))
    }
  }

  // Create attendance matrix
  const attendanceMatrix = allKaryawan.map(karyawan => {
    const attendanceRow: any = {
      pegawai: karyawan,
      attendance: {}
    }

    // Initialize all dates as absent (X)
    dates.forEach(date => {
      const dateKey = date.toISOString().split('T')[0]
      attendanceRow.attendance[dateKey] = {
        status: 'alpha', // Default to alpha
        checkIn: null,
        checkOut: null
      }
    })

    // Fill in actual attendance
    const karyawanAbsensi = absensiData.filter(a => a.karyawanId === karyawan.id)
    
    karyawanAbsensi.forEach(record => {
      const dateKey = record.waktu.toISOString().split('T')[0]
      if (attendanceRow.attendance[dateKey]) {
        if (record.status === 'masuk') {
          if (!attendanceRow.attendance[dateKey].checkIn || 
              record.waktu > attendanceRow.attendance[dateKey].checkIn) {
            attendanceRow.attendance[dateKey].checkIn = record.waktu
          }
          attendanceRow.attendance[dateKey].status = 'hadir'
        } else if (record.status === 'pulang') {
          if (!attendanceRow.attendance[dateKey].checkOut || 
              record.waktu > attendanceRow.attendance[dateKey].checkOut) {
            attendanceRow.attendance[dateKey].checkOut = record.waktu
          }
          if (attendanceRow.attendance[dateKey].status !== 'hadir') {
            attendanceRow.attendance[dateKey].status = 'hadir'
          }
        }
      }
    })

    return attendanceRow
  })

  // Calculate summary statistics
  let totalHadir = 0
  let totalAlpha = 0
  
  attendanceMatrix.forEach(row => {
    Object.values(row.attendance).forEach((att: any) => {
      if (att.status === 'hadir') {
        totalHadir++
      } else if (att.status === 'alpha') {
        totalAlpha++
      }
    })
  })

  const summary = {
    totalHadir,
    totalAlpha,
    totalDays: dates.length,
    totalPegawai: allKaryawan.length
  }

  return NextResponse.json({
    format: 'monthly',
    dates: dates.map(d => d.toISOString().split('T')[0]),
    allDates: allDates.map(d => d.toISOString().split('T')[0]),
    attendanceMatrix,
    holidays: holidays.map(h => ({
      ...h,
      tanggal: h.tanggal.toISOString().split('T')[0]
    })),
    holidayDates: Array.from(holidayDates),
    instansiList,
    summary,
    totalRecords: attendanceMatrix.length
  })
}