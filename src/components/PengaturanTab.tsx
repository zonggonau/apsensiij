'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Clock, 
  Save, 
  RefreshCw, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Timer,
  Calendar
} from 'lucide-react'
import { toast } from 'sonner'

interface PengaturanJam {
  id: string
  kategori: string
  jamMulai: string
  jamSelesai: string
  keterangan: string | null
  isActive: boolean
}

export default function PengaturanTab() {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pengaturan, setPengaturan] = useState<PengaturanJam[]>([])
  
  // Form states
  const [jamMasuk, setJamMasuk] = useState('08:00')
  const [jamPulang, setJamPulang] = useState('14:00')
  const [toleransiMasukMulai, setToleransiMasukMulai] = useState('07:30')
  const [toleransiMasukSelesai, setToleransiMasukSelesai] = useState('08:30')
  const [toleransiPulangMulai, setToleransiPulangMulai] = useState('13:30')
  const [toleransiPulangSelesai, setToleransiPulangSelesai] = useState('14:30')

  useEffect(() => {
    loadPengaturan()
  }, [])

  const loadPengaturan = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/pengaturan-jam')
      if (response.ok) {
        const data = await response.json()
        setPengaturan(data)
        
        // Load existing values
        const masuk = data.find((p: PengaturanJam) => p.kategori === 'masuk')
        const pulang = data.find((p: PengaturanJam) => p.kategori === 'pulang')
        const toleransiMasuk = data.find((p: PengaturanJam) => p.kategori === 'toleransi_masuk')
        const toleransiPulang = data.find((p: PengaturanJam) => p.kategori === 'toleransi_pulang')
        
        if (masuk) {
          setJamMasuk(masuk.jamMulai)
        }
        if (pulang) {
          setJamPulang(pulang.jamMulai)
        }
        if (toleransiMasuk) {
          setToleransiMasukMulai(toleransiMasuk.jamMulai)
          setToleransiMasukSelesai(toleransiMasuk.jamSelesai)
        }
        if (toleransiPulang) {
          setToleransiPulangMulai(toleransiPulang.jamMulai)
          setToleransiPulangSelesai(toleransiPulang.jamSelesai)
        }
      }
    } catch (error) {
      toast.error('Gagal memuat pengaturan jam')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    // Validation
    if (!jamMasuk || !jamPulang || !toleransiMasukMulai || !toleransiMasukSelesai || 
        !toleransiPulangMulai || !toleransiPulangSelesai) {
      toast.error('Semua field harus diisi')
      return
    }

    setSaving(true)
    try {
      const settings = [
        {
          kategori: 'masuk',
          jamMulai: jamMasuk,
          jamSelesai: jamMasuk,
          keterangan: 'Jam masuk kerja standar'
        },
        {
          kategori: 'pulang',
          jamMulai: jamPulang,
          jamSelesai: jamPulang,
          keterangan: 'Jam pulang kerja standar'
        },
        {
          kategori: 'toleransi_masuk',
          jamMulai: toleransiMasukMulai,
          jamSelesai: toleransiMasukSelesai,
          keterangan: 'Rentang waktu absen masuk'
        },
        {
          kategori: 'toleransi_pulang',
          jamMulai: toleransiPulangMulai,
          jamSelesai: toleransiPulangSelesai,
          keterangan: 'Rentang waktu absen pulang'
        }
      ]

      const response = await fetch('/api/pengaturan-jam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings })
      })

      if (response.ok) {
        toast.success('✅ Pengaturan jam berhasil disimpan')
        loadPengaturan()
      } else {
        const error = await response.json()
        toast.error(error.message || 'Gagal menyimpan pengaturan')
      }
    } catch (error) {
      toast.error('Terjadi kesalahan saat menyimpan')
    } finally {
      setSaving(false)
    }
  }

  const calculateInfo = () => {
    const masukTime = new Date(`2000-01-01T${jamMasuk}`)
    const toleransiStart = new Date(`2000-01-01T${toleransiMasukMulai}`)
    const toleransiEnd = new Date(`2000-01-01T${toleransiMasukSelesai}`)
    
    const toleransiAwal = (masukTime.getTime() - toleransiStart.getTime()) / 60000 // in minutes
    const toleransiAkhir = (toleransiEnd.getTime() - masukTime.getTime()) / 60000
    
    return {
      toleransiAwal: Math.abs(toleransiAwal),
      toleransiAkhir: Math.abs(toleransiAkhir),
      totalWindow: Math.abs((toleransiEnd.getTime() - toleransiStart.getTime()) / 60000)
    }
  }

  const info = calculateInfo()

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Card */}
      <Card className="border-0 shadow-lg bg-gradient-to-r from-blue-50 to-indigo-50">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 sm:h-14 sm:w-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <Clock className="h-6 w-6 sm:h-7 sm:w-7 text-white" />
              </div>
              <div>
                <CardTitle className="text-xl sm:text-2xl">Pengaturan Jam Kerja</CardTitle>
                <CardDescription className="text-sm sm:text-base mt-1">
                  Atur jam masuk, pulang, dan toleransi waktu absensi
                </CardDescription>
              </div>
            </div>
            <Button
              onClick={loadPengaturan}
              variant="outline"
              size="sm"
              disabled={loading}
              className="w-full sm:w-auto"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Info Alert */}
      <Alert className="border-blue-200 bg-blue-50">
        <AlertCircle className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-sm text-blue-800">
          <strong>Contoh:</strong> Jam masuk 08:00, toleransi 07:30-08:30 artinya pegawai bisa absen masuk dari jam 07:30 sampai 08:30. 
          Absen sebelum 08:00 dianggap tepat waktu, setelah 08:00 dianggap terlambat.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        {/* Jam Masuk Card */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 sm:h-12 sm:w-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Timer className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
              </div>
              <div>
                <CardTitle className="text-lg sm:text-xl">Waktu Masuk</CardTitle>
                <CardDescription className="text-xs sm:text-sm">Pengaturan jam masuk kerja</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 space-y-4">
            {/* Jam Masuk Standar */}
            <div className="space-y-2">
              <Label htmlFor="jamMasuk" className="text-sm sm:text-base font-semibold">
                Jam Masuk Standar
              </Label>
              <Input
                id="jamMasuk"
                type="time"
                value={jamMasuk}
                onChange={(e) => setJamMasuk(e.target.value)}
                className="text-base sm:text-lg font-mono h-12"
              />
              <p className="text-xs text-gray-500">Waktu standar mulai kerja</p>
            </div>

            {/* Toleransi Masuk */}
            <div className="space-y-3 p-3 sm:p-4 bg-gray-50 rounded-lg border">
              <Label className="text-sm font-semibold">Rentang Waktu Absen Masuk</Label>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="toleransiMasukMulai" className="text-xs sm:text-sm">Dari Jam</Label>
                  <Input
                    id="toleransiMasukMulai"
                    type="time"
                    value={toleransiMasukMulai}
                    onChange={(e) => setToleransiMasukMulai(e.target.value)}
                    className="text-sm font-mono h-10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="toleransiMasukSelesai" className="text-xs sm:text-sm">Sampai Jam</Label>
                  <Input
                    id="toleransiMasukSelesai"
                    type="time"
                    value={toleransiMasukSelesai}
                    onChange={(e) => setToleransiMasukSelesai(e.target.value)}
                    className="text-sm font-mono h-10"
                  />
                </div>
              </div>
              
              <div className="text-xs text-gray-600 bg-white p-2 rounded border">
                <strong>Info:</strong> Pegawai bisa absen masuk dari <Badge variant="outline" className="mx-1">{toleransiMasukMulai}</Badge> 
                sampai <Badge variant="outline" className="mx-1">{toleransiMasukSelesai}</Badge>
              </div>
            </div>

            {/* Status Info */}
            <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
              <div className="p-2 sm:p-3 bg-green-50 rounded-lg border border-green-200">
                <p className="text-green-600 font-medium">Tepat Waktu</p>
                <p className="text-green-700 font-semibold">≤ {jamMasuk}</p>
              </div>
              <div className="p-2 sm:p-3 bg-red-50 rounded-lg border border-red-200">
                <p className="text-red-600 font-medium">Terlambat</p>
                <p className="text-red-700 font-semibold">&gt; {jamMasuk}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Jam Pulang Card */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-orange-50 to-red-50 border-b">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 sm:h-12 sm:w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />
              </div>
              <div>
                <CardTitle className="text-lg sm:text-xl">Waktu Pulang</CardTitle>
                <CardDescription className="text-xs sm:text-sm">Pengaturan jam pulang kerja</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 space-y-4">
            {/* Jam Pulang Standar */}
            <div className="space-y-2">
              <Label htmlFor="jamPulang" className="text-sm sm:text-base font-semibold">
                Jam Pulang Standar
              </Label>
              <Input
                id="jamPulang"
                type="time"
                value={jamPulang}
                onChange={(e) => setJamPulang(e.target.value)}
                className="text-base sm:text-lg font-mono h-12"
              />
              <p className="text-xs text-gray-500">Waktu standar selesai kerja</p>
            </div>

            {/* Toleransi Pulang */}
            <div className="space-y-3 p-3 sm:p-4 bg-gray-50 rounded-lg border">
              <Label className="text-sm font-semibold">Rentang Waktu Absen Pulang</Label>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="toleransiPulangMulai" className="text-xs sm:text-sm">Dari Jam</Label>
                  <Input
                    id="toleransiPulangMulai"
                    type="time"
                    value={toleransiPulangMulai}
                    onChange={(e) => setToleransiPulangMulai(e.target.value)}
                    className="text-sm font-mono h-10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="toleransiPulangSelesai" className="text-xs sm:text-sm">Sampai Jam</Label>
                  <Input
                    id="toleransiPulangSelesai"
                    type="time"
                    value={toleransiPulangSelesai}
                    onChange={(e) => setToleransiPulangSelesai(e.target.value)}
                    className="text-sm font-mono h-10"
                  />
                </div>
              </div>
              
              <div className="text-xs text-gray-600 bg-white p-2 rounded border">
                <strong>Info:</strong> Pegawai bisa absen pulang dari <Badge variant="outline" className="mx-1">{toleransiPulangMulai}</Badge> 
                sampai <Badge variant="outline" className="mx-1">{toleransiPulangSelesai}</Badge>
              </div>
            </div>

            {/* Status Info */}
            <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
              <div className="p-2 sm:p-3 bg-orange-50 rounded-lg border border-orange-200">
                <p className="text-orange-600 font-medium">Pulang Cepat</p>
                <p className="text-orange-700 font-semibold">&lt; {jamPulang}</p>
              </div>
              <div className="p-2 sm:p-3 bg-green-50 rounded-lg border border-green-200">
                <p className="text-green-600 font-medium">Sesuai Jadwal</p>
                <p className="text-green-700 font-semibold">≥ {jamPulang}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary Card */}
      <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-pink-50">
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">📊 Ringkasan Pengaturan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="p-3 sm:p-4 bg-white rounded-lg border-2 border-green-200">
              <p className="text-xs sm:text-sm text-gray-600 mb-1">Jam Kerja</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900">{jamMasuk} - {jamPulang}</p>
              <p className="text-xs text-gray-500 mt-1">Standar masuk & pulang</p>
            </div>
            <div className="p-3 sm:p-4 bg-white rounded-lg border-2 border-blue-200">
              <p className="text-xs sm:text-sm text-gray-600 mb-1">Window Absen Masuk</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900">{toleransiMasukMulai} - {toleransiMasukSelesai}</p>
              <p className="text-xs text-gray-500 mt-1">{info.totalWindow} menit rentang waktu</p>
            </div>
            <div className="p-3 sm:p-4 bg-white rounded-lg border-2 border-orange-200">
              <p className="text-xs sm:text-sm text-gray-600 mb-1">Window Absen Pulang</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900">{toleransiPulangMulai} - {toleransiPulangSelesai}</p>
              <p className="text-xs text-gray-500 mt-1">Rentang waktu pulang</p>
            </div>
            <div className="p-3 sm:p-4 bg-white rounded-lg border-2 border-purple-200">
              <p className="text-xs sm:text-sm text-gray-600 mb-1">Toleransi Terlambat</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900">{info.toleransiAkhir} menit</p>
              <p className="text-xs text-gray-500 mt-1">Setelah jam {jamMasuk}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          size="lg"
          className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-200"
        >
          {saving ? (
            <>
              <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
              Menyimpan...
            </>
          ) : (
            <>
              <Save className="h-5 w-5 mr-2" />
              Simpan Pengaturan
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
