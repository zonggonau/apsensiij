import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { confirmationType, confirmationText, instansiId } = await request.json()

    // Validasi konfirmasi
    const expectedText = confirmationType === 'all' ? 'HAPUS SEMUA DATA' : 'HAPUS DATA INSTANSI'
    
    if (confirmationText !== expectedText) {
      return NextResponse.json({ 
        message: 'Konfirmasi tidak valid. Pastikan teks yang diketik sesuai.' 
      }, { status: 400 })
    }

    console.log(`Starting deletion process: ${confirmationType}`)

    let deletedKaryawan = 0
    let deletedAbsensi = 0
    let deletedInstansi = 0

    if (confirmationType === 'all') {
      // Hapus semua data absensi terlebih dahulu
      const absensiResult = await db.absensi.deleteMany({})
      deletedAbsensi = absensiResult.count

      // Hapus semua data karyawan
      const karyawanResult = await db.karyawan.deleteMany({})
      deletedKaryawan = karyawanResult.count

      // Hapus semua instansi
      const instansiResult = await db.instansi.deleteMany({})
      deletedInstansi = instansiResult.count

      console.log(`Deleted ${deletedKaryawan} karyawan, ${deletedAbsensi} absensi, ${deletedInstansi} instansi`)

    } else if (confirmationType === 'instansi' && instansiId) {
      // Validasi instansi ada
      const instansi = await db.instansi.findUnique({
        where: { id: instansiId },
        include: {
          karyawan: {
            include: {
              absensi: true
            }
          }
        }
      })

      if (!instansi) {
        return NextResponse.json({ 
          message: 'Instansi tidak ditemukan' 
        }, { status: 404 })
      }

      // Hapus semua absensi karyawan di instansi ini
      const karyawanIds = instansi.karyawan.map(k => k.id)
      const absensiResult = await db.absensi.deleteMany({
        where: {
          karyawanId: {
            in: karyawanIds
          }
        }
      })
      deletedAbsensi = absensiResult.count

      // Hapus semua karyawan di instansi ini
      const karyawanResult = await db.karyawan.deleteMany({
        where: {
          instansiId: instansiId
        }
      })
      deletedKaryawan = karyawanResult.count

      // Hapus instansi
      await db.instansi.delete({
        where: { id: instansiId }
      })
      deletedInstansi = 1

      console.log(`Deleted instansi ${instansi.nama}: ${deletedKaryawan} karyawan, ${deletedAbsensi} absensi`)
    }

    return NextResponse.json({
      message: 'Data berhasil dihapus',
      deletedKaryawan,
      deletedAbsensi,
      deletedInstansi,
      confirmationType
    })

  } catch (error) {
    console.error('Delete error:', error)
    return NextResponse.json({ 
      message: 'Terjadi kesalahan saat menghapus data',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}