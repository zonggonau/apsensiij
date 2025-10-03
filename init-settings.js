const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  try {
    // Check if settings already exist
    const existingSettings = await prisma.pengaturanJam.findMany()
    
    if (existingSettings.length > 0) {
      console.log('Pengaturan jam sudah ada:', existingSettings.length)
      return
    }

    // Create default settings
    const defaultSettings = [
      {
        kategori: 'masuk',
        jamMulai: '07:30',
        jamSelesai: '08:30',
        keterangan: 'Jam masuk kerja normal',
        isActive: true
      },
      {
        kategori: 'pulang',
        jamMulai: '13:30',
        jamSelesai: '14:30',
        keterangan: 'Jam pulang kerja normal',
        isActive: true
      }
    ]

    const createdSettings = await Promise.all(
      defaultSettings.map(setting => 
        prisma.pengaturanJam.create({ data: setting })
      )
    )

    console.log('Pengaturan jam default berhasil dibuat:', createdSettings)
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

main()