import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { nip, status, location } = await request.json()

    // Validasi input
    if (!nip || !status) {
      return NextResponse.json(
        { message: 'NIP dan status absensi harus diisi' },
        { status: 400 }
      )
    }

    // Normalize NIP: remove all spaces and trim
    const normalizedNip = nip.toString().replace(/\s+/g, '').trim()
    
    if (!normalizedNip) {
      return NextResponse.json(
        { message: 'NIP tidak valid' },
        { status: 400 }
      )
    }

    if (status !== 'masuk' && status !== 'pulang') {
      return NextResponse.json(
        { message: 'Status harus "masuk" atau "pulang"' },
        { status: 400 }
      )
    }

    // Cari karyawan berdasarkan NIP (normalized)
    const karyawan = await db.karyawan.findUnique({
      where: { nip: normalizedNip },
      include: {
        instansi: true
      }
    })

    if (!karyawan) {
      return NextResponse.json(
        { message: 'NIP tidak ditemukan dalam database' },
        { status: 404 }
      )
    }

    // Check apakah sudah absen hari ini
    const today = new Date()
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)

    const todayAttendance = await db.absensi.findMany({
      where: {
        karyawanId: karyawan.id,
        waktu: {
          gte: startOfDay,
          lt: endOfDay
        }
      },
      orderBy: {
        waktu: 'desc'
      }
    })

    // Validasi: tidak bisa absen masuk 2x dalam sehari
    if (status === 'masuk') {
      const alreadyCheckedIn = todayAttendance.some(a => a.status === 'masuk')
      if (alreadyCheckedIn) {
        const lastCheckIn = todayAttendance.find(a => a.status === 'masuk')
        return NextResponse.json(
          {
            message: 'Anda sudah absen masuk hari ini',
            lastCheckIn: lastCheckIn?.waktu
          },
          { status: 400 }
        )
      }
    }

    // Validasi: tidak bisa absen pulang tanpa absen masuk
    if (status === 'pulang') {
      const hasCheckedIn = todayAttendance.some(a => a.status === 'masuk')
      if (!hasCheckedIn) {
        return NextResponse.json(
          { message: 'Anda harus absen masuk terlebih dahulu sebelum absen pulang' },
          { status: 400 }
        )
      }

      // Check apakah sudah absen pulang
      const alreadyCheckedOut = todayAttendance.some(a => a.status === 'pulang')
      if (alreadyCheckedOut) {
        const lastCheckOut = todayAttendance.find(a => a.status === 'pulang')
        return NextResponse.json(
          {
            message: 'Anda sudah absen pulang hari ini',
            lastCheckOut: lastCheckOut?.waktu
          },
          { status: 400 }
        )
      }
    }

    // Create absensi record dengan fingerId dari karyawan
    const waktuAbsen = new Date()
    const absensi = await db.absensi.create({
      data: {
        karyawanId: karyawan.id,
        fingerId: karyawan.fingerId, // fingerId diambil dari karyawan
        waktu: waktuAbsen,
        status: status,
        mesinId: null, // null karena absensi manual via web
        latitude: location?.latitude,
        longitude: location?.longitude,
        accuracy: location?.accuracy
      }
    })

    return NextResponse.json({
      success: true,
      message: `Absensi ${status} berhasil dicatat`,
      data: {
        id: absensi.id,
        nama: karyawan.nama,
        nip: karyawan.nip,
        instansi: karyawan.instansi.nama,
        waktu: waktuAbsen,
        status: status
      }
    })

  } catch (error) {
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat mencatat absensi' },
      { status: 500 }
    )
  }
}

// GET: Check status absensi hari ini
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const nip = searchParams.get('nip')

    if (!nip) {
      return NextResponse.json(
        { message: 'NIP harus diisi' },
        { status: 400 }
      )
    }

    // Normalize NIP: remove all spaces and trim
    const normalizedNip = nip.toString().replace(/\s+/g, '').trim()
    
    if (!normalizedNip) {
      return NextResponse.json(
        { message: 'NIP tidak valid' },
        { status: 400 }
      )
    }

    // Cari karyawan berdasarkan NIP (normalized)
    const karyawan = await db.karyawan.findUnique({
      where: { nip: normalizedNip },
      include: {
        instansi: true
      }
    })

    if (!karyawan) {
      return NextResponse.json(
        { message: 'NIP tidak ditemukan' },
        { status: 404 }
      )
    }

    // Get absensi hari ini
    const today = new Date()
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)

    const todayAttendance = await db.absensi.findMany({
      where: {
        karyawanId: karyawan.id,
        waktu: {
          gte: startOfDay,
          lt: endOfDay
        }
      },
      orderBy: {
        waktu: 'asc'
      }
    })

    const checkIn = todayAttendance.find(a => a.status === 'masuk')
    const checkOut = todayAttendance.find(a => a.status === 'pulang')

    return NextResponse.json({
      karyawan: {
        nama: karyawan.nama,
        nip: karyawan.nip,
        instansi: karyawan.instansi.nama,
        fingerId: karyawan.fingerId
      },
      today: {
        checkIn: checkIn ? checkIn.waktu : null,
        checkOut: checkOut ? checkOut.waktu : null,
        canCheckIn: !checkIn,
        canCheckOut: checkIn && !checkOut
      }
    })

  } catch (error) {
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat mengecek status absensi' },
      { status: 500 }
    )
  }
}
