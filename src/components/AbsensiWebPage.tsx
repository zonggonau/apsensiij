'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  LogIn, 
  LogOut, 
  Search, 
  CheckCircle, 
  XCircle, 
  Clock,
  User,
  Building2,
  Fingerprint,
  Calendar,
  MapPin,
  Navigation,
  Trash2
} from 'lucide-react'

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

export default function AbsensiWebPage() {
  const router = useRouter()
  const [nip, setNip] = useState('')
  const [loading, setLoading] = useState(false)
  const [karyawanInfo, setKaryawanInfo] = useState<KaryawanInfo | null>(null)
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info', text: string } | null>(null)
  const [location, setLocation] = useState<LocationData | null>(null)
  const [locationStatus, setLocationStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [hasSavedNip, setHasSavedNip] = useState(false) // Track if cookie exists (client-side only)
  const [locationChecked, setLocationChecked] = useState(false) // Track if location has been checked on mount

  // Cookie functions (client-side only)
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

  // Calculate distance between two points using Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371 // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c * 1000 // Convert to meters
  }

  // Check if user is within any configured office radius
  const checkLocationRadius = async (): Promise<boolean> => {
    try {
      // Get current location
      const locationPromise = new Promise<LocationData>((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error('Geolocation tidak didukung'))
          return
        }

        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy
            })
          },
          (error) => {
            reject(new Error('Gagal mendapatkan lokasi'))
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
          }
        )
      })

      const userLocation = await locationPromise
      
      // Get office locations
      const response = await fetch('/api/lokasi?activeOnly=true')
      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error('Gagal mengambil data lokasi kantor')
      }

      const locations = data.data
      
      // If no locations configured, allow access (or you could redirect to setup page)
      if (locations.length === 0) {
        console.log('Tidak ada lokasi kantor yang dikonfigurasi')
        return true
      }

      console.log('User location:', userLocation)
      console.log('Office locations:', locations)
      
      // Check if user is within any location radius
      let isWithinRadius = false
      let minDistance = Infinity
      let nearestLocation: any = null

      for (const loc of locations) {
        const distance = calculateDistance(
          userLocation.latitude,
          userLocation.longitude,
          loc.latitude,
          loc.longitude
        )
        
        console.log(`Distance to ${loc.nama}: ${distance.toFixed(2)}m (radius: ${loc.radius}m)`)
        
        if (distance < minDistance) {
          minDistance = distance
          nearestLocation = loc
        }
        
        if (distance <= loc.radius) {
          console.log(`User is within radius of ${loc.nama}: ${distance.toFixed(2)}m <= ${loc.radius}m`)
          isWithinRadius = true
        }
      }

      console.log(`Nearest location: ${nearestLocation?.nama}, distance: ${minDistance.toFixed(2)}m`)
      console.log(`Is within any radius: ${isWithinRadius}`)

      // User is outside all configured radii
      setLocation(userLocation)
      setLocationStatus('success')
      
      if (!isWithinRadius) {
        // Show error message and redirect
        setMessage({
          type: 'error',
          text: `❌ Anda berada di luar radius kantor. Jarak terdekat: ${minDistance.toFixed(0)}m dari ${nearestLocation?.nama}. Radius yang diizinkan: ${nearestLocation?.radius}m.`
        })
        
        // Redirect after a short delay to show the message
        setTimeout(() => {
          router.push('/outside-radius')
        }, 2000)
        
        return false
      }

      return true

    } catch (error) {
      console.error('Error checking location:', error)
      // On error, allow access but show error message
      setLocationStatus('error')
      setMessage({
        type: 'error',
        text: '❌ Gagal mendeteksi lokasi. Pastikan GPS aktif dan izin lokasi diberikan.'
      })
      return true
    }
  }

  // Load NIP from cookie on mount
  useEffect(() => {
    const savedNip = getCookie('absensi_nip')
    if (savedNip) {
      setNip(savedNip)
      setHasSavedNip(true) // Update state for UI
      // Auto-check status if NIP exists
      setTimeout(() => {
        const normalizedNip = savedNip.replace(/\s+/g, '').trim()
        if (normalizedNip) {
          autoCheckStatus(normalizedNip)
        }
      }, 500)
    } else {
      setHasSavedNip(false)
    }
  }, [])


  // Check location on component mount
  useEffect(() => {
    if (!locationChecked) {
      setLocationChecked(true)
      
      // Check location and redirect if needed
      checkLocationRadius().then((isWithinRadius) => {
        if (!isWithinRadius) {
          router.push('/outside-radius')
        }
      })
    }
  }, [locationChecked, router])

  const autoCheckStatus = async (normalizedNip: string) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/absensi-web?nip=${encodeURIComponent(normalizedNip)}`)
      const data = await response.json()

      if (response.ok) {
        setKaryawanInfo(data.karyawan)
        setAttendanceStatus(data.today)
        setMessage({ type: 'success', text: '✅ Data dimuat dari cookie' })
      }
    } catch (error) {
      // Silent fail for auto-load
    } finally {
      setLoading(false)
    }
  }

  const clearSavedNip = () => {
    deleteCookie('absensi_nip')
    setNip('')
    setKaryawanInfo(null)
    setAttendanceStatus(null)
    setHasSavedNip(false) // Update state
    setMessage({ type: 'info', text: 'NIP yang tersimpan telah dihapus' })
  }

  const checkStatus = async () => {
    // Normalize NIP: remove all spaces
    const normalizedNip = nip.replace(/\s+/g, '').trim()
    
    if (!normalizedNip) {
      setMessage({ type: 'error', text: 'Silakan masukkan NIP terlebih dahulu' })
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      const response = await fetch(`/api/absensi-web?nip=${encodeURIComponent(normalizedNip)}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Gagal mengecek status')
      }

      setKaryawanInfo(data.karyawan)
      setAttendanceStatus(data.today)
      setMessage({ type: 'success', text: 'Status absensi berhasil dimuat' })
      
      // Save NIP to cookie
      setCookie('absensi_nip', normalizedNip, 30)
      setHasSavedNip(true) // Update state

    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Terjadi kesalahan saat mengecek status' })
      setKaryawanInfo(null)
      setAttendanceStatus(null)
    } finally {
      setLoading(false)
    }
  }

  const getLocation = (): Promise<LocationData> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation tidak didukung oleh browser Anda'))
        return
      }

      setLocationStatus('loading')
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const locationData: LocationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          }
          setLocation(locationData)
          setLocationStatus('success')
          resolve(locationData)
        },
        (error) => {
          setLocationStatus('error')
          reject(new Error('Gagal mendapatkan lokasi. Pastikan GPS aktif dan izin lokasi diberikan.'))
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      )
    })
  }

  const handleAbsensi = async (status: 'masuk' | 'pulang') => {
    // Normalize NIP: remove all spaces
    const normalizedNip = nip.replace(/\s+/g, '').trim()
    
    if (!normalizedNip) {
      setMessage({ type: 'error', text: 'Silakan masukkan NIP terlebih dahulu' })
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      // Get location first
      let locationData: LocationData | null = null
      try {
        locationData = await getLocation()
        setMessage({ type: 'info', text: '📍 Lokasi terdeteksi, memproses absensi...' })
      } catch (error: any) {
        setMessage({ type: 'error', text: error.message || 'Gagal mendapatkan lokasi' })
        setLoading(false)
        return
      }

      const response = await fetch('/api/absensi-web', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          nip: normalizedNip, 
          status,
          location: locationData 
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Gagal mencatat absensi')
      }

      setMessage({ 
        type: 'success', 
        text: `✅ Absensi ${status} berhasil dicatat pada ${new Date(data.data.waktu).toLocaleTimeString('id-ID')}` 
      })

      // Refresh status
      setTimeout(() => {
        checkStatus()
      }, 1000)

    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Terjadi kesalahan saat mencatat absensi' })
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (dateString: string | null) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  const formatDate = () => {
    return new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="text-center space-y-3 sm:space-y-4">
            <div className="inline-block">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 sm:px-6 py-2 sm:py-3 border border-white/20">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="h-10 w-10 sm:h-12 sm:w-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <Fingerprint className="h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  <div className="text-left">
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
                      Absensi Online
                    </h1>
                    <p className="text-xs sm:text-sm text-blue-100">Sistem Presensi Digital</p>
                  </div>
                </div>
              </div>
            </div>
            <p className="text-base sm:text-lg md:text-xl text-blue-50 font-medium">
              BKD KABUPATN INTAN JAYA
            </p>
            <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-blue-200 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 inline-flex">
              <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
              <span>{formatDate()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 pb-8 sm:pb-12">
        <div className="space-y-4 sm:space-y-6">


        {/* Alert Messages */}
        {message && (
          <Alert className={
            message.type === 'success' ? 'border-green-500 bg-green-50' :
            message.type === 'error' ? 'border-red-500 bg-red-50' :
            'border-blue-500 bg-blue-50'
          }>
            {message.type === 'success' && <CheckCircle className="h-4 w-4 text-green-600" />}
            {message.type === 'error' && <XCircle className="h-4 w-4 text-red-600" />}
            <AlertDescription className={
              message.type === 'success' ? 'text-green-800' :
              message.type === 'error' ? 'text-red-800' :
              'text-blue-800'
            }>
              {message.text}
            </AlertDescription>
          </Alert>
        )}

          {/* Input NIP Card */}
          <Card className="shadow-2xl border-0 bg-white/90 backdrop-blur-sm overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100 pb-6">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="h-12 w-12 sm:h-14 sm:w-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-lg">
                  <User className="h-6 w-6 sm:h-7 sm:w-7 text-white" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-xl sm:text-2xl text-gray-900">Input NIP</CardTitle>
                  <CardDescription className="text-sm sm:text-base mt-1">
                    Masukkan NIP untuk memulai absensi
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 md:p-8">
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="nip" className="text-base sm:text-lg font-semibold text-gray-700">
                    Nomor Induk Pegawai
                  </Label>
                  {hasSavedNip && (
                    <Badge variant="outline" className="text-xs bg-green-50 border-green-300 text-green-700">
                      💾 Tersimpan
                    </Badge>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <Input
                    id="nip"
                    type="text"
                    placeholder="198001012005011001"
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && checkStatus()}
                    disabled={loading}
                    className="flex-1 h-12 sm:h-14 text-base sm:text-lg px-4 rounded-xl border-2 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all"
                  />
                  <div className="flex gap-2 sm:gap-3">
                    <Button
                      onClick={checkStatus}
                      disabled={loading || !nip.trim()}
                      className="flex-1 sm:flex-none h-12 sm:h-14 px-6 sm:px-8 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-200 text-base sm:text-lg font-semibold rounded-xl"
                    >
                      <Search className="h-5 w-5 mr-2" />
                      Cek Status
                    </Button>
                    {hasSavedNip && (
                      <Button
                        onClick={clearSavedNip}
                        variant="outline"
                        className="h-12 sm:h-14 px-4 sm:px-6 border-2 border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400 rounded-xl"
                        title="Hapus NIP yang tersimpan"
                      >
                        <Trash2 className="h-5 w-5" />
                      </Button>
                    )}
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-gray-500">
                  {hasSavedNip
                    ? '💡 NIP tersimpan otomatis untuk 30 hari ke depan' 
                    : 'Format: 18 digit angka (akan tersimpan setelah pengecekan berhasil)'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Karyawan Info Card */}
          {karyawanInfo && (
            <Card className="border-0 shadow-2xl bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-blue-400/20 to-indigo-400/20 rounded-full -mr-20 -mt-20"></div>
              
              <CardHeader className="relative pb-4">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="h-12 w-12 sm:h-16 sm:w-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-xl">
                    <User className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-xl sm:text-2xl text-blue-900">Informasi Pegawai</CardTitle>
                    <p className="text-sm sm:text-base text-blue-700 font-medium mt-1">Data terverifikasi</p>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="relative space-y-3 sm:space-y-4">
                <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="bg-white/70 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-5 border-2 border-blue-200 shadow-md hover:shadow-lg transition-shadow">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 sm:h-12 sm:w-12 bg-blue-100 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                        <User className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm text-gray-600 mb-1 font-medium">Nama Lengkap</p>
                        <p className="font-bold text-base sm:text-lg text-gray-900 break-words">{karyawanInfo.nama}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white/70 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-5 border-2 border-indigo-200 shadow-md hover:shadow-lg transition-shadow">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 sm:h-12 sm:w-12 bg-indigo-100 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                        <Building2 className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm text-gray-600 mb-1 font-medium">Instansi</p>
                        <p className="font-bold text-base sm:text-lg text-gray-900 break-words">{karyawanInfo.instansi}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white/70 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-5 border-2 border-purple-200 shadow-md hover:shadow-lg transition-shadow">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 sm:h-12 sm:w-12 bg-purple-100 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                        <Fingerprint className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm text-gray-600 mb-1 font-medium">NIP</p>
                        <p className="font-bold text-sm sm:text-base text-gray-900 font-mono break-all">{karyawanInfo.nip}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white/70 backdrop-blur-sm rounded-xl sm:rounded-2xl p-4 sm:p-5 border-2 border-cyan-200 shadow-md hover:shadow-lg transition-shadow">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 sm:h-12 sm:w-12 bg-cyan-100 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                        <Fingerprint className="h-5 w-5 sm:h-6 sm:w-6 text-cyan-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm text-gray-600 mb-1 font-medium">Finger ID</p>
                        <p className="font-bold text-base sm:text-lg text-gray-900 font-mono">{karyawanInfo.fingerId}</p>
                      </div>
                    </div>
                  </div>
                </div>
              
                
                {/* Location Status */}
                {location && (
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-md">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 sm:h-12 sm:w-12 bg-green-100 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                        <MapPin className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm sm:text-base font-bold text-green-800 mb-1">📍 Lokasi Terdeteksi</p>
                        <p className="text-xs sm:text-sm text-green-700 font-mono break-all">
                          {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                        </p>
                        <p className="text-xs text-green-600 mt-1">Akurasi: ±{location.accuracy.toFixed(0)} meter</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {locationStatus === 'loading' && (
                  <div className="bg-blue-50 border-2 border-blue-300 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                    <div className="flex items-center gap-3">
                      <Navigation className="h-6 w-6 text-blue-600 animate-pulse" />
                      <p className="text-sm sm:text-base text-blue-800 font-semibold">Mendeteksi lokasi...</p>
                    </div>
                  </div>
                )}
                
                {locationStatus === 'error' && (
                  <div className="bg-red-50 border-2 border-red-300 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                    <div className="flex items-center gap-3">
                      <MapPin className="h-6 w-6 text-red-600" />
                      <p className="text-sm sm:text-base text-red-800 font-semibold">Gagal mendeteksi lokasi. Pastikan GPS aktif.</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Status Absensi Card */}
          {attendanceStatus && (
            <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-md overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-orange-50 to-red-50 border-b border-orange-100">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="h-12 w-12 sm:h-16 sm:w-16 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-xl">
                    <Clock className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-xl sm:text-2xl">Status Absensi</CardTitle>
                    <p className="text-sm sm:text-base text-gray-600">Rekaman hari ini</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 md:p-8">
                <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
                  <div className="relative overflow-hidden rounded-2xl border-2 border-green-300 bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 p-5 sm:p-6 shadow-lg hover:shadow-xl transition-shadow">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-green-400/10 rounded-full -mr-16 -mt-16"></div>
                    <div className="relative">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="h-10 w-10 sm:h-12 sm:w-12 bg-green-100 rounded-xl flex items-center justify-center">
                            <LogIn className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                          </div>
                          <span className="text-sm sm:text-base font-bold text-gray-700">Masuk</span>
                        </div>
                        {attendanceStatus.checkIn ? (
                          <Badge className="bg-green-500 shadow-md px-3 py-1">Sudah</Badge>
                        ) : (
                          <Badge variant="outline" className="border-gray-400 text-gray-600 px-3 py-1">Belum</Badge>
                        )}
                      </div>
                      <p className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
                        {formatTime(attendanceStatus.checkIn)}
                      </p>
                      {attendanceStatus.checkIn && (
                        <div className="flex items-center gap-1 text-sm text-green-700">
                          <CheckCircle className="h-4 w-4" />
                          <span className="font-semibold">Tercatat</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="relative overflow-hidden rounded-2xl border-2 border-orange-300 bg-gradient-to-br from-orange-50 via-amber-50 to-red-50 p-5 sm:p-6 shadow-lg hover:shadow-xl transition-shadow">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-400/10 rounded-full -mr-16 -mt-16"></div>
                    <div className="relative">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="h-10 w-10 sm:h-12 sm:w-12 bg-orange-100 rounded-xl flex items-center justify-center">
                            <LogOut className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />
                          </div>
                          <span className="text-sm sm:text-base font-bold text-gray-700">Pulang</span>
                        </div>
                        {attendanceStatus.checkOut ? (
                          <Badge className="bg-orange-500 shadow-md px-3 py-1">Sudah</Badge>
                        ) : (
                          <Badge variant="outline" className="border-gray-400 text-gray-600 px-3 py-1">Belum</Badge>
                        )}
                      </div>
                      <p className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
                        {formatTime(attendanceStatus.checkOut)}
                      </p>
                      {attendanceStatus.checkOut && (
                        <div className="flex items-center gap-1 text-sm text-orange-700">
                          <CheckCircle className="h-4 w-4" />
                          <span className="font-semibold">Tercatat</span>
                        </div>
                      )}
                    </div>
                  </div>
              </div>
            </CardContent>
          </Card>
        )}

          {/* Action Buttons */}
          {karyawanInfo && attendanceStatus && (
            <Card className="border-0 shadow-2xl bg-gradient-to-br from-white to-gray-50">
              <CardHeader>
                <CardTitle className="text-xl sm:text-2xl">Lakukan Absensi</CardTitle>
                <CardDescription className="text-sm sm:text-base">
                  Klik tombol di bawah untuk mencatat kehadiran
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 md:p-8">
                <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
                  <Button
                    onClick={() => handleAbsensi('masuk')}
                    disabled={loading || !attendanceStatus.canCheckIn}
                    className="h-28 sm:h-32 bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-xl hover:shadow-2xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed group rounded-2xl"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-14 w-14 sm:h-16 sm:w-16 bg-white/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        <LogIn className="h-7 w-7 sm:h-8 sm:w-8" />
                      </div>
                      <div className="text-center">
                        <div className="font-bold text-xl sm:text-2xl">Absen Masuk</div>
                        <div className="text-xs sm:text-sm opacity-90 mt-1">
                          {attendanceStatus.canCheckIn ? 'Tap untuk check-in' : 'Sudah tercatat'}
                        </div>
                      </div>
                    </div>
                  </Button>

                  <Button
                    onClick={() => handleAbsensi('pulang')}
                    disabled={loading || !attendanceStatus.canCheckOut}
                    className="h-28 sm:h-32 bg-gradient-to-br from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 shadow-xl hover:shadow-2xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed group rounded-2xl"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-14 w-14 sm:h-16 sm:w-16 bg-white/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        <LogOut className="h-7 w-7 sm:h-8 sm:w-8" />
                      </div>
                      <div className="text-center">
                        <div className="font-bold text-xl sm:text-2xl">Absen Pulang</div>
                        <div className="text-xs sm:text-sm opacity-90 mt-1">
                          {attendanceStatus.canCheckOut 
                            ? 'Tap untuk check-out' 
                            : !attendanceStatus.checkIn 
                              ? 'Masuk dulu' 
                              : 'Sudah tercatat'
                          }
                        </div>
                      </div>
                    </div>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Info Card */}
          <Card className="border-0 shadow-lg bg-gradient-to-br from-gray-50 to-blue-50">
            <CardContent className="p-6 sm:p-8">
              <div className="text-sm sm:text-base text-gray-700 space-y-3">
                <p className="font-bold text-lg text-gray-900">📋 Petunjuk Penggunaan:</p>
                <ol className="list-decimal list-inside space-y-2 ml-2">
                  <li className="text-gray-700">Masukkan NIP Anda pada kolom yang tersedia</li>
                  <li className="text-gray-700">Klik tombol "Cek Status" untuk melihat status absensi hari ini</li>
                  <li className="text-gray-700">Klik tombol "Absen Masuk" saat datang ke kantor</li>
                  <li className="text-gray-700">Klik tombol "Absen Pulang" saat meninggalkan kantor</li>
                </ol>
                <div className="mt-4 p-3 bg-blue-100 rounded-lg border border-blue-200">
                  <p className="text-xs sm:text-sm text-blue-800">
                    <strong>💡 Catatan:</strong> Sistem akan otomatis mendeteksi lokasi dan mencatat absensi Anda menggunakan Finger ID yang terdaftar.
                  </p>
                </div>
                <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                  <div className="text-xs sm:text-sm text-green-800">
                    <p className="font-bold">📱 Cara Install Aplikasi:</p>
                    <ul className="mt-2 ml-4 list-disc text-xs sm:text-sm space-y-1">
                      <li><strong>Desktop Chrome/Edge:</strong> Klik ikon ⋮ (menu titik tiga) di kanan address bar → "Install aplikasi"</li>
                      <li><strong>Android Chrome:</strong> Klik menu ⋮ → "Install app" atau "Add to Home Screen"</li>
                      <li><strong>iPhone/iPad Safari:</strong> Klik tombol Share <strong>⎋</strong> → "Add to Home Screen"</li>
                    </ul>
                    <p className="mt-2 text-green-700">
                      Setelah diinstall, aplikasi akan muncul di homescreen dan bisa diakses offline
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
