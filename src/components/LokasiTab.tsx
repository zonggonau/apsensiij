'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { 
  MapPin, 
  Plus, 
  Edit, 
  Trash2, 
  Save, 
  X, 
  Navigation,
  CheckCircle,
  XCircle,
  Loader2,
  MapPinned,
  Ruler
} from 'lucide-react'
import { toast } from 'sonner'

interface Location {
  id: string
  nama: string
  latitude: number
  longitude: number
  radius: number
  alamat?: string
  keterangan?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export default function LokasiTab() {
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [detectingLocation, setDetectingLocation] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    nama: '',
    latitude: '',
    longitude: '',
    radius: '100',
    alamat: '',
    keterangan: ''
  })

  useEffect(() => {
    fetchLocations()
  }, [])

  const fetchLocations = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/lokasi')
      const result = await response.json()
      
      if (result.success) {
        setLocations(result.data)
      }
    } catch (error) {
      toast.error('Gagal memuat data lokasi')
    } finally {
      setLoading(false)
    }
  }

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation tidak didukung oleh browser Anda')
      return
    }

    setDetectingLocation(true)
    toast.info('Mendeteksi lokasi...', { duration: 2000 })

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords
        setFormData(prev => ({
          ...prev,
          latitude: latitude.toFixed(6),
          longitude: longitude.toFixed(6)
        }))
        setDetectingLocation(false)
        toast.success(`Lokasi terdeteksi! (Akurasi: ±${accuracy.toFixed(0)}m)`)
      },
      (error) => {
        setDetectingLocation(false)
        toast.error('Gagal mendeteksi lokasi. Pastikan GPS aktif dan izin lokasi diberikan.')
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  const handleSave = async () => {
    // Validation
    if (!formData.nama || !formData.latitude || !formData.longitude || !formData.radius) {
      toast.error('Nama, latitude, longitude, dan radius wajib diisi')
      return
    }

    const latitude = parseFloat(formData.latitude)
    const longitude = parseFloat(formData.longitude)
    const radius = parseInt(formData.radius)

    if (isNaN(latitude) || isNaN(longitude) || isNaN(radius)) {
      toast.error('Latitude, longitude, dan radius harus berupa angka')
      return
    }

    if (latitude < -90 || latitude > 90) {
      toast.error('Latitude harus antara -90 dan 90')
      return
    }

    if (longitude < -180 || longitude > 180) {
      toast.error('Longitude harus antara -180 dan 180')
      return
    }

    if (radius <= 0) {
      toast.error('Radius harus lebih besar dari 0')
      return
    }

    try {
      setSaving(true)
      const endpoint = '/api/lokasi'
      const method = editingId ? 'PUT' : 'POST'
      const body = editingId 
        ? { ...formData, id: editingId }
        : formData

      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      const result = await response.json()

      if (result.success) {
        toast.success(result.message)
        fetchLocations()
        resetForm()
      } else {
        toast.error(result.message)
      }
    } catch (error) {
      toast.error('Gagal menyimpan lokasi')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (location: Location) => {
    setEditingId(location.id)
    setFormData({
      nama: location.nama,
      latitude: location.latitude.toString(),
      longitude: location.longitude.toString(),
      radius: location.radius.toString(),
      alamat: location.alamat || '',
      keterangan: location.keterangan || ''
    })
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus lokasi ini?')) {
      return
    }

    try {
      const response = await fetch(`/api/lokasi?id=${id}`, {
        method: 'DELETE'
      })

      const result = await response.json()

      if (result.success) {
        toast.success(result.message)
        fetchLocations()
      } else {
        toast.error(result.message)
      }
    } catch (error) {
      toast.error('Gagal menghapus lokasi')
    }
  }

  const handleToggleActive = async (location: Location) => {
    try {
      const response = await fetch('/api/lokasi', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: location.id,
          isActive: !location.isActive
        })
      })

      const result = await response.json()

      if (result.success) {
        toast.success(`Lokasi ${!location.isActive ? 'diaktifkan' : 'dinonaktifkan'}`)
        fetchLocations()
      } else {
        toast.error(result.message)
      }
    } catch (error) {
      toast.error('Gagal mengubah status lokasi')
    }
  }

  const resetForm = () => {
    setFormData({
      nama: '',
      latitude: '',
      longitude: '',
      radius: '100',
      alamat: '',
      keterangan: ''
    })
    setEditingId(null)
    setShowAddForm(false)
  }

  const openInMaps = (latitude: number, longitude: number) => {
    const url = `https://www.google.com/maps?q=${latitude},${longitude}`
    window.open(url, '_blank')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Manajemen Lokasi Kantor</h2>
          <p className="text-gray-600 text-sm mt-1">
            Kelola titik lokasi kantor dan radius absensi untuk geofencing
          </p>
        </div>
        {!showAddForm && (
          <Button onClick={() => setShowAddForm(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Tambah Lokasi
          </Button>
        )}
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              {editingId ? 'Edit Lokasi Kantor' : 'Tambah Lokasi Kantor Baru'}
            </CardTitle>
            <CardDescription>
              {editingId ? 'Update informasi lokasi kantor' : 'Tambahkan titik koordinat dan radius untuk geofencing absensi'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nama">Nama Lokasi *</Label>
                <Input
                  id="nama"
                  placeholder="contoh: Kantor BKD Pusat"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="radius">Radius (meter) *</Label>
                <div className="flex gap-2">
                  <Ruler className="h-9 w-9 text-gray-400 p-2 border rounded-lg bg-white" />
                  <Input
                    id="radius"
                    type="number"
                    placeholder="100"
                    value={formData.radius}
                    onChange={(e) => setFormData({ ...formData, radius: e.target.value })}
                  />
                </div>
                <p className="text-xs text-gray-500">Jarak maksimal untuk absensi (dalam meter)</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="latitude">Latitude *</Label>
                <Input
                  id="latitude"
                  placeholder="-3.123456"
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="longitude">Longitude *</Label>
                <Input
                  id="longitude"
                  placeholder="136.123456"
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                />
              </div>
            </div>

            <Button
              variant="outline"
              onClick={detectCurrentLocation}
              disabled={detectingLocation}
              className="w-full gap-2"
            >
              {detectingLocation ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mendeteksi Lokasi...
                </>
              ) : (
                <>
                  <Navigation className="h-4 w-4" />
                  Deteksi Lokasi Saat Ini
                </>
              )}
            </Button>

            <div className="space-y-2">
              <Label htmlFor="alamat">Alamat (Optional)</Label>
              <Textarea
                id="alamat"
                placeholder="Jl. Contoh No. 123, Kota"
                value={formData.alamat}
                onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="keterangan">Keterangan (Optional)</Label>
              <Textarea
                id="keterangan"
                placeholder="Catatan tambahan..."
                value={formData.keterangan}
                onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
                rows={2}
              />
            </div>

            <div className="flex gap-2 pt-4 border-t">
              <Button onClick={handleSave} disabled={saving} className="flex-1 gap-2">
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {editingId ? 'Update Lokasi' : 'Simpan Lokasi'}
                  </>
                )}
              </Button>
              <Button onClick={resetForm} variant="outline" disabled={saving}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Locations List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      ) : locations.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-gray-500">
              <MapPin className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">Belum ada lokasi kantor</p>
              <p className="text-sm mt-2">Tambahkan lokasi kantor untuk mengaktifkan geofencing</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {locations.map((location) => (
            <Card key={location.id} className={location.isActive ? '' : 'opacity-60'}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <MapPinned className="h-5 w-5 text-blue-600" />
                      {location.nama}
                    </CardTitle>
                    <div className="flex gap-2 mt-2">
                      <Badge variant={location.isActive ? 'default' : 'secondary'}>
                        {location.isActive ? (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Aktif
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3 mr-1" />
                            Nonaktif
                          </>
                        )}
                      </Badge>
                      <Badge variant="outline">
                        <Ruler className="h-3 w-3 mr-1" />
                        Radius: {location.radius}m
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-gray-700">Koordinat:</p>
                      <p className="text-gray-600">
                        Lat: {location.latitude.toFixed(6)}, Long: {location.longitude.toFixed(6)}
                      </p>
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 h-auto text-blue-600"
                        onClick={() => openInMaps(location.latitude, location.longitude)}
                      >
                        Buka di Google Maps →
                      </Button>
                    </div>
                  </div>

                  {location.alamat && (
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-gray-700">Alamat:</p>
                        <p className="text-gray-600">{location.alamat}</p>
                      </div>
                    </div>
                  )}

                  {location.keterangan && (
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-gray-700">Keterangan:</p>
                        <p className="text-gray-600">{location.keterangan}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-3 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(location)}
                    className="flex-1 gap-2"
                  >
                    <Edit className="h-4 w-4" />
                    Edit
                  </Button>
                  <Button
                    variant={location.isActive ? 'outline' : 'default'}
                    size="sm"
                    onClick={() => handleToggleActive(location)}
                    className="flex-1 gap-2"
                  >
                    {location.isActive ? (
                      <>
                        <XCircle className="h-4 w-4" />
                        Nonaktifkan
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4" />
                        Aktifkan
                      </>
                    )}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(location.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
