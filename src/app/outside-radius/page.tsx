'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  MapPin, 
  AlertTriangle, 
  RefreshCw,
  Home,
  Navigation,
  Shield
} from 'lucide-react'
import Link from 'next/link'

interface LocationData {
  latitude: number
  longitude: number
  accuracy: number
}

interface LokasiKantor {
  id: string
  nama: string
  latitude: number
  longitude: number
  radius: number
  alamat: string | null
  keterangan: string | null
}

export default function OutsideRadiusPage() {
  const [currentLocation, setCurrentLocation] = useState<LocationData | null>(null)
  const [nearestLocation, setNearestLocation] = useState<LokasiKantor | null>(null)
  const [distance, setDistance] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [locations, setLocations] = useState<LokasiKantor[]>([])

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

  // Find nearest location
  const findNearestLocation = (userLat: number, userLon: number, lokasiList: LokasiKantor[]): (LokasiKantor & { distance: number }) | null => {
    let nearest: (LokasiKantor & { distance: number }) | null = null
    let minDistance = Infinity

    lokasiList.forEach(lokasi => {
      const dist = calculateDistance(userLat, userLon, lokasi.latitude, lokasi.longitude)
      if (dist < minDistance) {
        minDistance = dist
        nearest = { ...lokasi, distance: dist }
      }
    })

    return nearest
  }

  // Get current location and check distance
  const checkLocation = async () => {
    setLoading(true)
    setError(null)

    try {
      // Get current location
      const locationPromise = new Promise<LocationData>((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error('Geolocation tidak didukung oleh browser Anda'))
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
            reject(new Error('Gagal mendapatkan lokasi. Pastikan GPS aktif dan izin lokasi diberikan.'))
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
          }
        )
      })

      const locationData = await locationPromise
      setCurrentLocation(locationData)

      // Get office locations
      const response = await fetch('/api/lokasi?activeOnly=true')
      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error('Gagal mengambil data lokasi kantor')
      }

      const lokasiList = data.data
      setLocations(lokasiList)

      if (lokasiList.length === 0) {
        throw new Error('Belum ada lokasi kantor yang dikonfigurasi')
      }

      // Find nearest location
      const nearest = findNearestLocation(locationData.latitude, locationData.longitude, lokasiList)
      
      if (nearest) {
        setNearestLocation(nearest)
        setDistance((nearest as any).distance)
      }

    } catch (error: any) {
      setError(error.message || 'Terjadi kesalahan saat memeriksa lokasi')
    } finally {
      setLoading(false)
    }
  }

  // Check location on mount
  useEffect(() => {
    checkLocation()
  }, [])

  const formatDistance = (meters: number) => {
    if (meters < 1000) {
      return `${meters.toFixed(0)} meter`
    } else {
      return `${(meters / 1000).toFixed(2)} km`
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-red-600 to-orange-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="text-center space-y-4">
            <div className="inline-block">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-6 py-3 border border-white/20">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <div className="text-left">
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
                      Di Luar Jangkauan
                    </h1>
                    <p className="text-sm sm:text-base text-orange-100">Lokasi tidak valid untuk absensi</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 pb-8 sm:pb-12">
        <div className="space-y-6">

          {/* Alert Message */}
          <Alert className="border-red-500 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              <strong>Peringatan:</strong> Anda berada di luar radius lokasi kantor yang telah ditentukan. 
              Absensi hanya dapat dilakukan dalam radius yang sudah dikonfigurasi.
            </AlertDescription>
          </Alert>

          {/* Current Location Card */}
          {currentLocation && (
            <Card className="shadow-2xl border-0 bg-white/90 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                    <Navigation className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-gray-900">Lokasi Anda Saat Ini</CardTitle>
                    <CardDescription>Koordinat GPS terkini</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-700">Latitude:</span>
                    <span className="font-mono text-sm">{currentLocation.latitude.toFixed(6)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-700">Longitude:</span>
                    <span className="font-mono text-sm">{currentLocation.longitude.toFixed(6)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-700">Akurasi:</span>
                    <span className="font-mono text-sm">±{currentLocation.accuracy.toFixed(0)} meter</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Nearest Office Location */}
          {nearestLocation && distance !== null && (
            <Card className="shadow-2xl border-0 bg-white/90 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-100">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                    <MapPin className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-gray-900">Lokasi Kantor Terdekat</CardTitle>
                    <CardDescription>Informasi lokasi kantor yang paling dekat</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-700">Nama:</span>
                    <span className="font-semibold">{nearestLocation.nama}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-700">Alamat:</span>
                    <span className="text-sm text-right max-w-xs">{nearestLocation.alamat || '-'}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-700">Radius Diperbolehkan:</span>
                    <span className="font-semibold">{nearestLocation.radius} meter</span>
                  </div>
                  <div className={`flex justify-between items-center p-3 rounded-lg ${
                    distance <= nearestLocation.radius 
                      ? 'bg-green-50 border-2 border-green-300' 
                      : 'bg-red-50 border-2 border-red-300'
                  }`}>
                    <span className="font-medium text-gray-700">Jarak Anda:</span>
                    <div className="text-right">
                      <span className={`font-bold text-lg ${
                        distance <= nearestLocation.radius ? 'text-green-700' : 'text-red-700'
                      }`}>
                        {formatDistance(distance)}
                      </span>
                      <div className="text-xs text-gray-600">
                        {distance <= nearestLocation.radius ? '✅ Dalam radius' : '❌ Di luar radius'}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Error Message */}
          {error && (
            <Alert className="border-red-500 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                {error}
              </AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              onClick={checkLocation}
              disabled={loading}
              className="flex-1 h-14 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-200 font-semibold rounded-xl"
            >
              <RefreshCw className={`h-5 w-5 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Periksa Ulang Lokasi
            </Button>
            
            <Link href="/" className="flex-1">
              <Button
                className="w-full h-14 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-200 font-semibold rounded-xl"
              >
                <Home className="h-5 w-5 mr-2" />
                Kembali ke Beranda
              </Button>
            </Link>
          </div>

          {/* Info Card */}
          <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-indigo-50">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <Shield className="h-6 w-6 text-blue-600 mt-1" />
                <div className="space-y-2">
                  <h3 className="font-bold text-lg text-gray-900">Keamanan Lokasi</h3>
                  <p className="text-sm text-gray-700">
                    Sistem absensi menggunakan geolokasi untuk memastikan bahwa pegawai benar-benar berada di lokasi kantor 
                    saat melakukan check-in dan check-out. Ini adalah langkah keamanan untuk mencegah absensi palsu.
                  </p>
                  <div className="mt-3 p-3 bg-yellow-100 rounded-lg border border-yellow-200">
                    <p className="text-xs text-yellow-800">
                      <strong>Solusi:</strong> Pastikan Anda berada di dalam radius yang ditentukan atau hubungi 
                      administrator jika ada kesalahan konfigurasi lokasi.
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
