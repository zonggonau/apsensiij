'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import {
  LogIn,
  LogOut,
  User,
  Fingerprint,
  MapPin,
  RefreshCw,
  LogOut as SignOutIcon,
  Download
} from 'lucide-react'

// --- Constants: Schedule & Config ---

// Default fallback schedule
const DEFAULT_SCHEDULE = {
  masuk: {
    startOpen: '06:00',
    startNormal: '07:30',
    endNormal: '08:30',
    endClose: '12:00'
  },
  pulang: {
    startOpen: '12:00',
    startNormal: '13:30',
    endNormal: '14:30',
    endClose: '21:00'
  }
}

// --- Interfaces ---

interface KaryawanInfo {
  nama: string
  nip: string
  instansi: string
  fingerId: string
}

interface AttendanceStatus {
  checkIn: string | null
  checkOut: string | null
  canCheckIn: boolean
  canCheckOut: boolean
}

interface LocationData {
  latitude: number
  longitude: number
  accuracy: number
}

// --- Helper Functions ---

const getMinutes = (timeStr: string) => {
  if (!timeStr) return 0
  const [hours, minutes] = timeStr.split(':').map(Number)
  return hours * 60 + minutes
}

const getCurrentMinutes = (date: Date) => {
  return date.getHours() * 60 + date.getMinutes()
}

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371 // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c * 1000 // meters
}

const setCookie = (name: string, value: string, days: number = 30) => {
  if (typeof window === 'undefined') return
  const expires = new Date()
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`
}

const getCookie = (name: string): string | null => {
  if (typeof window === 'undefined') return null
  const nameEQ = name + "="
  const ca = document.cookie.split(';')
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i]
    while (c.charAt(0) === ' ') c = c.substring(1, c.length)
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length)
  }
  return null
}

const deleteCookie = (name: string) => {
  if (typeof window === 'undefined') return
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/`
}

// --- Main Component ---

export default function AbsensiWebPage() {
  const router = useRouter()

  // State
  const [mounted, setMounted] = useState(false)
  const [currentTime, setCurrentTime] = useState<Date | null>(null)
  const [nip, setNip] = useState('')
  const [loading, setLoading] = useState(false)
  const [karyawanInfo, setKaryawanInfo] = useState<KaryawanInfo | null>(null)
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus | null>(null)
  const [location, setLocation] = useState<LocationData | null>(null)
  const [isInRange, setIsInRange] = useState<boolean | null>(null)
  const [locationName, setLocationName] = useState<string>('Mendeteksi lokasi...')

  // Schedule State
  const [schedule, setSchedule] = useState(DEFAULT_SCHEDULE)
  const [scheduleLoaded, setScheduleLoaded] = useState(false)

  // PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [showInstallBtn, setShowInstallBtn] = useState(false)

  // Clock Effect
  useEffect(() => {
    setMounted(true)
    setCurrentTime(new Date())
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // PWA Install Prompt Listener
  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowInstallBtn(true)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setDeferredPrompt(null)
      setShowInstallBtn(false)
    }
  }

  // Initial Data Load & Geolocation
  useEffect(() => {
    fetchSchedule()

    const savedNip = getCookie('absensi_nip')
    if (savedNip) {
      setNip(savedNip)
      const normalizedNip = savedNip.replace(/\s+/g, '').trim()
      if (normalizedNip) {
        checkStatus(normalizedNip, true)
      }
    }
    verifyLocation()
  }, [])

  const fetchSchedule = async () => {
    try {
      const response = await fetch('/api/pengaturan-jam')
      if (response.ok) {
        const data = await response.json()

        const masuk = data.find((p: any) => p.kategori === 'masuk')
        const pulang = data.find((p: any) => p.kategori === 'pulang')
        const tolMasuk = data.find((p: any) => p.kategori === 'toleransi_masuk')
        const tolPulang = data.find((p: any) => p.kategori === 'toleransi_pulang')

        // Construct new schedule based on API data
        // Using "toleransi mulai" as "startOpen" (when button appears/enabled)
        // Using "jam mulai work" as "startNormal" (check as On Time)
        // Using "toleransi selesai" as "endNormal" (check as Late starts after this)
        const newSchedule = {
          masuk: {
            startOpen: tolMasuk?.jamMulai || DEFAULT_SCHEDULE.masuk.startOpen,
            startNormal: masuk?.jamMulai || DEFAULT_SCHEDULE.masuk.startNormal,
            endNormal: tolMasuk?.jamSelesai || DEFAULT_SCHEDULE.masuk.endNormal,
            endClose: '12:00' // Keeping hardcoded closing for now
          },
          pulang: {
            startOpen: tolPulang?.jamMulai || DEFAULT_SCHEDULE.pulang.startOpen,
            startNormal: pulang?.jamMulai || DEFAULT_SCHEDULE.pulang.startNormal,
            endNormal: tolPulang?.jamSelesai || DEFAULT_SCHEDULE.pulang.endNormal,
            endClose: '21:00'
          }
        }
        setSchedule(newSchedule)
        setScheduleLoaded(true)
      }
    } catch (error) {
      console.error('Failed to load schedule', error)
      // Keep using default
    }
  }

  // Time Status Logic
  const getTimeStatus = (type: 'masuk' | 'pulang') => {
    if (!currentTime) return { canAbsen: false, status: '...', message: 'Memuat waktu...' }

    const now = getCurrentMinutes(currentTime)

    if (type === 'masuk') {
      const open = getMinutes(schedule.masuk.startOpen)
      const start = getMinutes(schedule.masuk.startNormal)
      const end = getMinutes(schedule.masuk.endNormal)
      const close = getMinutes(schedule.masuk.endClose)

      if (now < open) return { canAbsen: false, status: 'Belum Buka', message: `Absen masuk dibuka pukul ${schedule.masuk.startOpen}` }
      if (now > close) return { canAbsen: false, status: 'Tutup', message: 'Jam absen masuk telah berakhir' }

      // Valid Windows
      if (now < start) return { canAbsen: true, status: 'Datang Cepat', message: 'Anda datang lebih awal', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' }
      if (now <= end) return { canAbsen: true, status: 'Tepat Waktu', message: 'Absen tepat waktu', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' }
      return { canAbsen: true, status: 'Terlambat', message: 'Anda terlambat', color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' }
    } else {
      const open = getMinutes(schedule.pulang.startOpen)
      const start = getMinutes(schedule.pulang.startNormal)
      const end = getMinutes(schedule.pulang.endNormal)
      const close = getMinutes(schedule.pulang.endClose)

      if (now < open) return { canAbsen: false, status: 'Belum Buka', message: `Absen pulang dibuka pukul ${schedule.pulang.startOpen}` }
      if (now > close) return { canAbsen: false, status: 'Tutup', message: 'Jam absen pulang telah berakhir' }

      // Valid Windows
      if (now < start) return { canAbsen: true, status: 'Pulang Cepat', message: 'Pulang sebelum waktunya', color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' }
      if (now <= end) return { canAbsen: true, status: 'Tepat Waktu', message: 'Pulang tepat waktu', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' }
      return { canAbsen: true, status: 'Lembur', message: 'Pulang setelah jam kerja', color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200' }
    }
  }

  // Functions
  const verifyLocation = async () => {
    setLoading(true)
    try {
      if (!navigator.geolocation) {
        toast.error('Geolocation tidak didukung browser ini.')
        setLoading(false)
        return
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const userLoc: LocationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          }
          setLocation(userLoc)

          try {
            const res = await fetch('/api/lokasi?activeOnly=true')
            const result = await res.json()

            if (result.success && result.data.length > 0) {
              let nearestDist = Infinity
              let nearestLoc: any = null
              let withinRange = false

              for (const office of result.data) {
                const dist = calculateDistance(
                  userLoc.latitude,
                  userLoc.longitude,
                  office.latitude,
                  office.longitude
                )
                if (dist < nearestDist) {
                  nearestDist = dist
                  nearestLoc = office
                }
                if (dist <= office.radius) {
                  withinRange = true
                }
              }

              setIsInRange(withinRange)

              if (withinRange) {
                setLocationName(nearestLoc?.nama || 'Di Dalam Radius Kantor')
                if (nip) {
                  const normalizedNip = nip.replace(/\s+/g, '').trim()
                  if (normalizedNip) checkStatus(normalizedNip, true)
                }
              } else {
                setLocationName(`Luar Jangkauan (${nearestDist.toFixed(0)}m dari kantor)`)
              }
            } else {
              setIsInRange(true)
              setLocationName('Lokasi Kantor (Tanpa Batasan)')
            }
          } catch (err) {
            console.error(err)
            toast.error('Gagal mengambil data lokasi kantor.')
          } finally {
            setLoading(false)
          }
        },
        (err) => {
          console.error(err)
          toast.error('Gagal mendapatkan lokasi. Pastikan GPS aktif.')
          setLocationName('Lokasi Tidak Terdeteksi')
          setLoading(false)
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      )
    } catch (e) {
      console.error(e)
      setLoading(false)
    }
  }

  const checkStatus = async (inputNip: string, silent = false) => {
    if (!inputNip) return
    const normalized = inputNip.replace(/\s+/g, '').trim()

    if (!silent) setLoading(true)

    try {
      const response = await fetch(`/api/absensi-web?nip=${encodeURIComponent(normalized)}`)
      const data = await response.json()

      if (response.ok) {
        setKaryawanInfo(data.karyawan)
        setAttendanceStatus(data.today)
        setCookie('absensi_nip', normalized, 30)
        if (!silent) toast.success('Data pegawai ditemukan.')
      } else {
        if (!silent) toast.error(data.message || 'Data tidak ditemukan.')
      }
    } catch (error) {
      if (!silent) toast.error('Terjadi kesalahan koneksi.')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const handleAbsensi = async (type: 'masuk' | 'pulang') => {
    if (isInRange === false) {
      toast.error('Anda berada di luar radius kantor.')
      return
    }

    // Client-side Time Check
    const timeStatus = getTimeStatus(type)
    if (!timeStatus.canAbsen) {
      toast.error(timeStatus.message)
      return
    }

    setLoading(true)
    try {
      const normalizedNip = nip.replace(/\s+/g, '').trim()

      const response = await fetch('/api/absensi-web', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nip: normalizedNip,
          status: type,
          location: location,
          timeStatus: timeStatus.status // Send status to server if needed
        })
      })

      const data = await response.json()

      if (response.ok) {
        toast.success(`Absen ${type} berhasil! Status: ${timeStatus.status}`)
        checkStatus(normalizedNip, true)
      } else {
        toast.error(data.message || 'Gagal melakukan absensi.')
      }
    } catch (error) {
      toast.error('Terjadi kesalahan sistem.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    deleteCookie('absensi_nip')
    setNip('')
    setKaryawanInfo(null)
    setAttendanceStatus(null)
    toast.info('Sesi diakhiri.')
  }

  // --- Render Helpers ---

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date)
  }

  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return '--:--'
    return new Date(timeStr).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  }

  const infoMasuk = getTimeStatus('masuk')
  const infoPulang = getTimeStatus('pulang')

  // --- VIEW 1: OUTSIDE RANGE ---
  if (isInRange === false) {
    return (
      <div className="min-h-screen bg-slate-100 flex justify-center items-center p-6">
        <Card className="w-full max-w-sm border-none shadow-2xl bg-white rounded-[2rem] overflow-hidden relative">
          <div className="absolute top-0 w-full h-3 bg-red-500" />
          <CardContent className="pt-12 pb-10 px-8 text-center flex flex-col items-center gap-6">

            <div className="relative">
              <div className="absolute inset-0 bg-red-100 rounded-full animate-ping opacity-75"></div>
              <div className="relative w-24 h-24 bg-red-50 rounded-full flex items-center justify-center">
                <MapPin className="w-10 h-10 text-red-500" />
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 leading-tight">Di Luar Jangkauan</h2>
              <p className="text-gray-500 mt-3 text-sm leading-relaxed">
                Posisi Anda saat ini tidak berada dalam radius kantor. Silakan mendekat ke lokasi kantor untuk melakukan absensi.
              </p>
            </div>

            <div className="w-full p-4 bg-gray-50 rounded-2xl border border-gray-100 text-left">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-2 h-2 rounded-full bg-red-400"></div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Info Lokasi</p>
              </div>
              <p className="text-sm font-semibold text-gray-800 break-words">{locationName}</p>
              {location && (
                <p className="text-[10px] text-gray-400 font-mono mt-1">
                  GPS: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                </p>
              )}
            </div>

            <Button
              onClick={verifyLocation}
              disabled={loading}
              className="w-full h-14 rounded-2xl text-lg font-semibold bg-red-600 hover:bg-red-700 active:scale-95 transition-all shadow-xl shadow-red-600/20 text-white"
            >
              <RefreshCw className={`mr-2 h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Mengecek...' : 'Refresh Lokasi'}
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // --- VIEW 2: INSIDE RANGE ---
  return (
    <div className="min-h-screen bg-slate-50 flex justify-center">
      <div className="w-full max-w-md bg-white min-h-screen shadow-2xl relative flex flex-col">

        {/* Header */}
        <div className="bg-blue-600 text-white pt-12 pb-24 px-6 rounded-b-[2.5rem] relative overflow-hidden transition-all duration-500">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none" />
          <div className="absolute top-20 left-0 w-32 h-32 bg-white opacity-5 rounded-full -translate-x-1/2 pointer-events-none" />

          <div className="flex justify-between items-start mb-6 relative z-10">
            <div>
              <p className="text-blue-100 text-sm font-medium">Selamat Datang,</p>
              <h1 className="text-2xl font-bold mt-1 leading-tight">
                {karyawanInfo ? karyawanInfo.nama.split(' ')[0] : 'ASN Kab. Intan Jaya'}
              </h1>
            </div>
            <div className="bg-white/20 backdrop-blur-md p-2 rounded-xl">
              <Fingerprint className="text-white w-8 h-8" style={{ display: 'var(--logo-fallback, block)' }} />
            </div>
          </div>

          <div className="relative z-10">
            <p className="text-blue-100 opacity-90 text-sm">
              {mounted && currentTime ? formatDate(currentTime) : 'Memuat...'}
            </p>
            <div className="text-4xl font-mono font-bold mt-1 tracking-tight min-h-[40px]">
              {mounted && currentTime ? currentTime.toLocaleTimeString('id-ID', { hour12: false }) : '--:--:--'}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 px-6 -mt-16 pb-8 relative z-20 flex flex-col gap-6">
          <Card className="border-none shadow-xl bg-white/95 backdrop-blur rounded-3xl overflow-hidden min-h-[300px] flex flex-col justify-center">
            {isInRange === null ? (
              <div className="flex flex-col items-center justify-center p-8 space-y-4">
                <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                <p className="text-gray-500 text-sm font-medium animate-pulse">Memverifikasi lokasi anda...</p>
              </div>
            ) : !karyawanInfo ? (
              <div className="p-8 flex flex-col items-center text-center space-y-6">
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-2">
                  <User className="w-8 h-8 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800">Identitas Pegawai</h2>
                  <p className="text-gray-500 text-sm mt-2">Masukkan NIP Anda untuk memulai</p>
                </div>
                <div className="w-full space-y-4">
                  <Input
                    placeholder="Nomor Induk Pegawai"
                    className="text-center text-lg h-12 rounded-xl bg-gray-50 border-gray-200 focus:bg-white transition-all focus:ring-2 focus:ring-blue-500/20"
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && checkStatus(nip)}
                  />
                  <Button
                    className="w-full h-12 rounded-xl text-lg font-semibold bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/20 active:scale-95 transition-all"
                    onClick={() => checkStatus(nip)}
                    disabled={loading || !nip}
                  >
                    {loading ? <RefreshCw className="animate-spin w-5 h-5" /> : 'Masuk'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-lg shrink-0">
                      {karyawanInfo.nama.charAt(0)}
                    </div>
                    <div className="overflow-hidden">
                      <h3 className="font-bold text-gray-900 truncate max-w-[150px]">{karyawanInfo.nama}</h3>
                      <p className="text-xs text-gray-500 truncate">{karyawanInfo.instansi}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={handleLogout} className="text-red-500 hover:text-red-600 hover:bg-red-50 rounded-xl">
                    <SignOutIcon className="w-5 h-5" />
                  </Button>
                </div>

                {attendanceStatus && (
                  <div className="grid grid-cols-2 gap-4">
                    {/* Check In Button */}
                    <button
                      onClick={() => handleAbsensi('masuk')}
                      disabled={!attendanceStatus.canCheckIn || loading || !infoMasuk.canAbsen}
                      className={`relative group p-4 rounded-2xl border-2 transition-all duration-300 flex flex-col items-center justify-center gap-3 text-center
                        ${attendanceStatus.checkIn
                          ? 'border-green-100 bg-green-50/50 cursor-default'
                          : infoMasuk.canAbsen
                            ? `${infoMasuk.border} ${infoMasuk.bg} hover:shadow-lg active:scale-95`
                            : 'border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed'
                        }
                      `}
                    >
                      <div className={`p-3 rounded-full ${attendanceStatus.checkIn ? 'bg-green-100 text-green-600' : 'bg-white shadow-sm'}`}>
                        <LogIn className={`w-6 h-6 ${attendanceStatus.checkIn ? '' : infoMasuk.color}`} />
                      </div>
                      <div>
                        <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Masuk</span>
                        {attendanceStatus.checkIn ? (
                          <span className="text-xl font-bold text-green-700">{formatTime(attendanceStatus.checkIn)}</span>
                        ) : (
                          <div className="flex flex-col">
                            <span className={`text-lg font-bold ${infoMasuk.canAbsen ? infoMasuk.color : 'text-gray-400'}`}>
                              {infoMasuk.canAbsen ? 'Tap Here' : 'Tutup'}
                            </span>
                            <span className="text-[10px] font-medium text-gray-500 mt-1 leading-tight">{infoMasuk.status}</span>
                          </div>
                        )}
                      </div>
                    </button>

                    {/* Check Out Button */}
                    <button
                      onClick={() => handleAbsensi('pulang')}
                      disabled={!attendanceStatus.canCheckOut || loading || !infoPulang.canAbsen}
                      className={`relative group p-4 rounded-2xl border-2 transition-all duration-300 flex flex-col items-center justify-center gap-3 text-center
                        ${attendanceStatus.checkOut
                          ? 'border-orange-100 bg-orange-50/50 cursor-default'
                          : infoPulang.canAbsen
                            ? `${infoPulang.border} ${infoPulang.bg} hover:shadow-lg active:scale-95`
                            : 'border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed'
                        }
                      `}
                    >
                      <div className={`p-3 rounded-full ${attendanceStatus.checkOut ? 'bg-orange-100 text-orange-600' : 'bg-white shadow-sm'}`}>
                        <LogOut className={`w-6 h-6 ${attendanceStatus.checkOut ? '' : infoPulang.color}`} />
                      </div>
                      <div>
                        <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Pulang</span>
                        {attendanceStatus.checkOut ? (
                          <span className="text-xl font-bold text-orange-700">{formatTime(attendanceStatus.checkOut)}</span>
                        ) : (
                          <div className="flex flex-col">
                            <span className={`text-lg font-bold ${infoPulang.canAbsen ? infoPulang.color : 'text-gray-400'}`}>
                              {infoPulang.canAbsen ? 'Tap Here' : 'Tutup'}
                            </span>
                            <span className="text-[10px] font-medium text-gray-500 mt-1 leading-tight">{infoPulang.status}</span>
                          </div>
                        )}
                      </div>
                    </button>
                  </div>
                )}

                {/* Status Message Footer in Card */}
                {attendanceStatus && (
                  <div className="mt-4 text-center bg-gray-50 rounded-xl p-3 border border-gray-100">
                    <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1 font-semibold">Jadwal Absensi (Global)</p>
                    <div className="flex justify-between items-center text-xs text-gray-600 px-2">
                      <span>Masuk: {scheduleLoaded ? `${schedule.masuk.startNormal} - ${schedule.masuk.endNormal}` : 'Memuat...'}</span>
                      <span className="h-3 w-[1px] bg-gray-300 mx-2"></span>
                      <span>Pulang: {scheduleLoaded ? `${schedule.pulang.startNormal} - ${schedule.pulang.endNormal}` : 'Memuat...'}</span>
                    </div>
                  </div>
                )}

              </div>
            )}
          </Card>

          {/* Location Status Card */}
          <Card className="border-none shadow-sm bg-gray-50 rounded-2xl">
            <div className="p-4 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isInRange ? 'bg-green-100 text-green-600' : 'bg-green-100 text-green-600'}`}>
                <MapPin className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-500 uppercase">Status Lokasi</p>
                <p className="text-sm font-medium truncate text-green-700">
                  {locationName}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={verifyLocation} className="shrink-0 h-8 w-8 text-gray-400">
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </Card>

          <div className="mt-auto text-center space-y-3 py-4">
            {showInstallBtn && (
              <Button
                onClick={handleInstallClick}
                variant="outline"
                className="rounded-full border-blue-200 text-blue-600 hover:bg-blue-50 text-xs h-8 px-4"
              >
                <Download className="mr-2 h-3 w-3" />
                Install Aplikasi Absensi
              </Button>
            )}
            <div>
              <p className="text-xs text-gray-400">Sistem Absensi Digital &copy; 2025</p>
              <p className="text-[10px] text-gray-300">BKD Kabupaten Intan Jaya</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
