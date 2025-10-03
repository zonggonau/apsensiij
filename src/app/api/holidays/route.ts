import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

// Get Indonesian national holidays for a given year
async function getNationalHolidays(year: number) {
  try {
    const zai = await ZAI.create()
    
    const prompt = `Berikan daftar hari libur nasional Indonesia untuk tahun ${year}. 
    Format response sebagai JSON array dengan struktur:
    [
      {"tanggal": "YYYY-MM-DD", "nama": "Nama Hari Libur"},
      ...
    ]
    
    Contoh:
    [
      {"tanggal": "2024-01-01", "nama": "Tahun Baru Masehi"},
      {"tanggal": "2024-03-11", "nama": "Hari Raya Nyepi"}
    ]
    
    Hanya berikan JSON array tanpa penjelasan tambahan.`

    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that provides accurate information about Indonesian national holidays in JSON format.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3,
    })

    const responseText = completion.choices[0]?.message?.content || '[]'
    
    // Try to parse JSON response
    try {
      const holidays = JSON.parse(responseText)
      return Array.isArray(holidays) ? holidays : []
    } catch (parseError) {
      console.error('Failed to parse holiday response:', parseError)
      return []
    }
  } catch (error) {
    console.error('Error fetching national holidays:', error)
    return []
  }
}

// GET: Fetch holidays
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const year = searchParams.get('year')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const type = searchParams.get('type') // 'nasional', 'manual', or 'all'

    // If year is provided, sync national holidays first
    if (year) {
      const nationalHolidays = await getNationalHolidays(parseInt(year))
      
      // Save or update national holidays in database
      for (const holiday of nationalHolidays) {
        await db.hariLibur.upsert({
          where: {
            tanggal_tipe: {
              tanggal: new Date(holiday.tanggal),
              tipe: 'nasional'
            }
          },
          update: {
            nama: holiday.nama,
            isActive: true
          },
          create: {
            tanggal: new Date(holiday.tanggal),
            nama: holiday.nama,
            tipe: 'nasional',
            isActive: true
          }
        })
      }
    }

    // Build where clause
    const where: any = { isActive: true }
    
    if (type && type !== 'all') {
      where.tipe = type
    }
    
    if (startDate && endDate) {
      where.tanggal = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      }
    } else if (year) {
      where.tanggal = {
        gte: new Date(`${year}-01-01`),
        lte: new Date(`${year}-12-31`)
      }
    }

    const holidays = await db.hariLibur.findMany({
      where,
      orderBy: {
        tanggal: 'asc'
      }
    })

    return NextResponse.json({
      holidays: holidays.map(h => ({
        ...h,
        tanggal: h.tanggal.toISOString().split('T')[0]
      }))
    })

  } catch (error) {
    console.error('Error fetching holidays:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat mengambil data hari libur' },
      { status: 500 }
    )
  }
}

// POST: Add manual holiday
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { tanggal, nama, keterangan } = body

    if (!tanggal || !nama) {
      return NextResponse.json(
        { message: 'Tanggal dan nama hari libur harus diisi' },
        { status: 400 }
      )
    }

    // Check if holiday already exists
    const existingHoliday = await db.hariLibur.findFirst({
      where: {
        tanggal: new Date(tanggal),
        tipe: 'manual'
      }
    })

    if (existingHoliday) {
      return NextResponse.json(
        { message: 'Hari libur untuk tanggal tersebut sudah ada' },
        { status: 400 }
      )
    }

    const holiday = await db.hariLibur.create({
      data: {
        tanggal: new Date(tanggal),
        nama,
        tipe: 'manual',
        keterangan
      }
    })

    return NextResponse.json({
      message: 'Hari libur berhasil ditambahkan',
      holiday: {
        ...holiday,
        tanggal: holiday.tanggal.toISOString().split('T')[0]
      }
    })

  } catch (error) {
    console.error('Error adding holiday:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat menambah hari libur' },
      { status: 500 }
    )
  }
}

// DELETE: Delete manual holiday
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { message: 'ID hari libur harus disertakan' },
        { status: 400 }
      )
    }

    // Check if it's a manual holiday (can't delete national holidays)
    const holiday = await db.hariLibur.findUnique({
      where: { id }
    })

    if (!holiday) {
      return NextResponse.json(
        { message: 'Hari libur tidak ditemukan' },
        { status: 404 }
      )
    }

    if (holiday.tipe === 'nasional') {
      return NextResponse.json(
        { message: 'Hari libur nasional tidak dapat dihapus' },
        { status: 400 }
      )
    }

    await db.hariLibur.delete({
      where: { id }
    })

    return NextResponse.json({
      message: 'Hari libur berhasil dihapus'
    })

  } catch (error) {
    console.error('Error deleting holiday:', error)
    return NextResponse.json(
      { message: 'Terjadi kesalahan saat menghapus hari libur' },
      { status: 500 }
    )
  }
}