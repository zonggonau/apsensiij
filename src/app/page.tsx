'use client'

import React, { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Upload, FileText, Users, BarChart3, Clock, Building2, Loader2, CheckCircle, AlertCircle, XCircle, Download, Trash2, Shield, Fingerprint } from 'lucide-react'
import { toast } from 'sonner'
import MonitoringTab from '@/components/MonitoringTab'
import KaryawanTab from '@/components/KaryawanTab'
import LaporanTab from '@/components/LaporanTab'
import MesinFingerprintTab from '@/components/MesinFingerprintTab'
import LogoutButton from '@/components/LogoutButton'

export default function Home() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('upload')
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle')
  const [uploadResult, setUploadResult] = useState<any>(null)
  
  // Management states
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [selectedInstansi, setSelectedInstansi] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [instansiList, setInstansiList] = useState<any[]>([])
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteType, setDeleteType] = useState<'all' | 'instansi'>('all')
  
  // Mesin fingerprint states
  const [mesinList, setMesinList] = useState<any[]>([])
  const [selectedMesin, setSelectedMesin] = useState('')

  const handleFileUpload = async (file: File, type: 'excel' | 'attlog') => {
    if (!file) return

    setUploading(true)
    setUploadStatus('uploading')
    setUploadProgress(0)
    setUploadResult(null)

    // Simulate progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return 90
        }
        return prev + 10
      })
    }, 200)

    const formData = new FormData()
    formData.append('file', file)
    
    // Add mesinId for attlog uploads
    if (type === 'attlog' && selectedMesin) {
      formData.append('mesinId', selectedMesin)
    }

    try {
      const endpoint = type === 'excel' ? '/api/upload/karyawan' : '/api/upload/absensi'
      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      })

      clearInterval(progressInterval)
      setUploadProgress(100)

      if (response.ok) {
        const result = await response.json()
        setUploadResult(result)
        setUploadStatus('success')
        
        // Show detailed success message
        if (result.successCount > 0) {
          toast.success(`✅ Berhasil upload ${type === 'excel' ? 'data pegawai' : 'data absensi'}: ${result.successCount} record`)
        }
        
        // Show errors if any
        if (result.errorCount > 0) {
          toast.error(`⚠️ ${result.errorCount} record gagal diproses`, {
            description: result.errors && result.errors.length > 0 ? result.errors.slice(0, 3).join(', ') : '',
            duration: 5000
          })
        }
        
        // Show summary
        toast.info(`📊 Total: ${result.totalProcessed} record | ✅ Sukses: ${result.successCount} | ❌ Error: ${result.errorCount}`, {
          duration: 3000
        })
        
        console.log('Upload result:', result)
      } else {
        const error = await response.json()
        setUploadStatus('error')
        toast.error(`❌ ${error.message || 'Gagal mengupload file'}`)
      }
    } catch (error) {
      clearInterval(progressInterval)
      setUploadStatus('error')
      console.error('Upload error:', error)
      toast.error('❌ Terjadi kesalahan saat mengupload file. Silakan coba lagi.')
    } finally {
      setUploading(false)
      setTimeout(() => {
        setUploadProgress(0)
        setUploadStatus('idle')
      }, 3000)
    }
  }

  // Fetch instansi data
  const fetchInstansi = async () => {
    try {
      const response = await fetch('/api/karyawan')
      const data = await response.json()
      if (data.instansi) {
        setInstansiList(data.instansi)
      }
    } catch (error) {
      console.error('Error fetching instansi:', error)
    }
  }

  // Fetch mesin fingerprint data
  const fetchMesinList = async () => {
    try {
      const response = await fetch('/api/mesin')
      const data = await response.json()
      setMesinList(data)
    } catch (error) {
      console.error('Error fetching mesin:', error)
    }
  }

  // Handle delete data
  const handleDeleteData = async () => {
    if (!deleteConfirmation) return

    setIsDeleting(true)
    try {
      const response = await fetch('/api/karyawan/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          confirmationType: deleteType,
          confirmationText: deleteConfirmation,
          instansiId: deleteType === 'instansi' ? selectedInstansi : undefined,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        toast.success(`✅ ${result.message}`)
        setShowDeleteModal(false)
        setDeleteConfirmation('')
        setSelectedInstansi('')
        fetchInstansi() // Refresh data
      } else {
        toast.error(`❌ ${result.message}`)
      }
    } catch (error) {
      toast.error('❌ Terjadi kesalahan saat menghapus data')
    } finally {
      setIsDeleting(false)
    }
  }

  // Load instansi data when management tab is opened
  React.useEffect(() => {
    if (activeTab === 'management') {
      fetchInstansi()
    }
  }, [activeTab])

  // Load mesin data when upload tab is opened
  React.useEffect(() => {
    if (activeTab === 'upload') {
      fetchMesinList()
    }
  }, [activeTab])

  // Session check
  useEffect(() => {
    if (status === 'loading') return // Still loading
    if (!session) {
      router.push('/signin')
    }
  }, [session, status, router])

  // Show loading while checking session
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Memuat sistem...</p>
        </div>
      </div>
    )
  }

  // Don't render if not authenticated
  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="BKD Kabupaten Intan Jaya"
                className="h-10 w-10 object-contain"
              />
              <div>
                <h1 className="text-xl font-bold text-gray-900">BKD Kabupaten Intan Jaya</h1>
                <p className="text-sm text-gray-500">Sistem Informasi Absensi</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                {/* <Clock className="h-4 w-4" /> */}
                {/* {new Date().toLocaleString('id-ID')} */}
              </div>
              <LogoutButton />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="monitoring" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Monitoring
            </TabsTrigger>
            <TabsTrigger value="laporan" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Laporan
            </TabsTrigger>
            <TabsTrigger value="karyawan" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Data Pegawai
            </TabsTrigger>
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Upload Data
            </TabsTrigger>
            <TabsTrigger value="mesin" className="flex items-center gap-2">
              <Fingerprint className="h-4 w-4" />
              Mesin FP
            </TabsTrigger>
            <TabsTrigger value="management" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Manajemen Data
            </TabsTrigger>
          </TabsList>

          {/* Upload Data Tab */}
          <TabsContent value="upload" className="space-y-6">
            {/* Upload Status Card */}
            {(uploadStatus !== 'idle' || uploadResult) && (
              <Card className={`border-l-4 ${
                uploadStatus === 'success' ? 'border-l-green-500' : 
                uploadStatus === 'error' ? 'border-l-red-500' : 
                'border-l-blue-500'
              }`}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    {uploadStatus === 'uploading' && <Loader2 className="h-5 w-5 animate-spin text-blue-500" />}
                    {uploadStatus === 'success' && <CheckCircle className="h-5 w-5 text-green-500" />}
                    {uploadStatus === 'error' && <XCircle className="h-5 w-5 text-red-500" />}
                    <div className="flex-1">
                      <p className="font-medium">
                        {uploadStatus === 'uploading' && 'Mengupload file...'}
                        {uploadStatus === 'success' && 'Upload berhasil!'}
                        {uploadStatus === 'error' && 'Upload gagal!'}
                      </p>
                      {uploadResult && (
                        <p className="text-sm text-gray-600 mt-1">
                          Total: {uploadResult.totalProcessed} | Sukses: {uploadResult.successCount} | Error: {uploadResult.errorCount}
                        </p>
                      )}
                    </div>
                    {uploadStatus === 'uploading' && (
                      <span className="text-sm text-gray-500">{uploadProgress}%</span>
                    )}
                  </div>
                  {uploadStatus === 'uploading' && (
                    <Progress value={uploadProgress} className="mt-3" />
                  )}
                </CardContent>
              </Card>
            )}

            <div className="grid md:grid-cols-2 gap-6">
              {/* Upload Excel */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-green-600" />
                    Upload Data Pegawai
                  </CardTitle>
                  <CardDescription>
                    Upload file Excel/CSV yang berisi data pegawai (ID Finger, Nama, NIP, Instansi)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm text-blue-800">
                      <strong>📋 Panduan Upload:</strong>
                    </p>
                    <ul className="text-xs text-blue-700 mt-1 space-y-1">
                      <li>• Format file: .xlsx, .xls, atau .csv</li>
                      <li>• Maksimal ukuran: 5MB</li>
                      <li>• Format Excel: Setiap baris satu pegawai</li>
                      <li>• Kolom A: ID Finger, B: Nama, C: NIP, D: Instansi</li>
                      <li>• Pastikan ID Finger unik untuk setiap pegawai</li>
                      <li>• Instansi akan dibuat otomatis jika belum ada</li>
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="excel-file">Pilih File Excel</Label>
                    <Input
                      id="excel-file"
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          handleFileUpload(file, 'excel')
                        }
                      }}
                      disabled={uploading}
                    />
                    {uploading && (
                      <p className="text-sm text-blue-600 flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sedang memproses file...
                      </p>
                    )}
                  </div>
                  <div className="text-sm text-gray-600">
                    <p className="font-medium mb-2">Format File Excel (.xlsx, .xls):</p>
                    <div className="bg-gray-50 p-3 rounded border">
                      <table className="text-xs">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="border p-1">Kolom A</th>
                            <th className="border p-1">Kolom B</th>
                            <th className="border p-1">Kolom C</th>
                            <th className="border p-1">Kolom D</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="border p-1 font-medium">ID Finger</td>
                            <td className="border p-1 font-medium">Nama</td>
                            <td className="border p-1 font-medium">NIP</td>
                            <td className="border p-1 font-medium">Instansi</td>
                          </tr>
                          <tr>
                            <td className="border p-1">ID0211</td>
                            <td className="border p-1">Ahmad Budi</td>
                            <td className="border p-1">198501012010011001</td>
                            <td className="border p-1">Dinas Pendidikan</td>
                          </tr>
                          <tr>
                            <td className="border p-1">ID0212</td>
                            <td className="border p-1">Siti Nurhaliza</td>
                            <td className="border p-1">198602022010012002</td>
                            <td className="border p-1">Dinas Kesehatan</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">• Setiap baris = satu pegawai</p>
                    <p className="text-xs text-gray-500">• Kolom A: ID Finger (wajib)</p>
                    <p className="text-xs text-gray-500">• Kolom B: Nama lengkap (wajib)</p>
                    <p className="text-xs text-gray-500">• Kolom C: NIP (wajib)</p>
                    <p className="text-xs text-gray-500">• Kolom D: Instansi (wajib)</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-3 w-full"
                      onClick={() => {
                        const link = document.createElement('a')
                        link.href = '/contoh-data-pegawai.csv'
                        link.download = 'contoh-data-pegawai.csv'
                        link.click()
                        toast.success('📥 Contoh file berhasil diunduh')
                      }}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Contoh File
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Upload Attlog */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-blue-600" />
                    Upload Data Absensi
                  </CardTitle>
                  <CardDescription>
                    Upload file attlog.dat yang berisi data absensi mesin fingerprint
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm text-green-800">
                      <strong>📋 Panduan Upload:</strong>
                    </p>
                    <ul className="text-xs text-green-700 mt-1 space-y-1">
                      <li>• Format file: .dat dari mesin fingerprint</li>
                      <li>• Maksimal ukuran: 10MB</li>
                      <li>• Status: 0 = Masuk, 1 = Pulang</li>
                      <li>• Data duplikat akan diabaikan otomatis</li>
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="attlog-file">Pilih File attlog.dat</Label>
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label htmlFor="mesin">Pilih Mesin Fingerprint</Label>
                        <Select value={selectedMesin} onValueChange={setSelectedMesin}>
                          <SelectTrigger>
                            <SelectValue placeholder="Pilih mesin fingerprint" />
                          </SelectTrigger>
                          <SelectContent>
                            {mesinList.filter(m => m.isActive).map((mesin) => (
                              <SelectItem key={mesin.id} value={mesin.id}>
                                <div className="flex items-center gap-2">
                                  <Fingerprint className="h-4 w-4" />
                                  <div>
                                    <div className="font-medium">{mesin.nama}</div>
                                    <div className="text-xs text-gray-500">{mesin.sn} - {mesin.lokasi || 'Tidak ada lokasi'}</div>
                                  </div>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {selectedMesin && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                            <p className="text-xs text-blue-700">
                              💡 Data absensi akan dikaitkan dengan mesin yang dipilih
                            </p>
                          </div>
                        )}
                      </div>
                      <Input
                        id="attlog-file"
                        type="file"
                        accept=".dat"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            handleFileUpload(file, 'attlog')
                          }
                        }}
                        disabled={uploading}
                      />
                    </div>
                    {uploading && (
                      <p className="text-sm text-blue-600 flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sedang memproses file...
                      </p>
                    )}
                  </div>
                  <div className="text-sm text-gray-600">
                    <p className="font-medium mb-1">Format file:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Kolom 1: ID Finger</li>
                      <li>Kolom 2: Waktu Absensi</li>
                      <li>Kolom 4: Status (0=Masuk, 1=Pulang)</li>
                    </ul>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-3 w-full"
                      onClick={() => {
                        const link = document.createElement('a')
                        link.href = '/contoh-attlog.dat'
                        link.download = 'contoh-attlog.dat'
                        link.click()
                        toast.success('📥 Contoh file berhasil diunduh')
                      }}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Contoh File
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Monitoring Tab */}
          <TabsContent value="monitoring">
            <MonitoringTab />
          </TabsContent>

          {/* Laporan Tab */}
          <TabsContent value="laporan">
            <LaporanTab />
          </TabsContent>

          {/* Data Karyawan Tab */}
          <TabsContent value="karyawan">
            <KaryawanTab />
          </TabsContent>

          {/* Mesin Fingerprint Tab */}
          <TabsContent value="mesin">
            <MesinFingerprintTab />
          </TabsContent>

          {/* Management Data Tab */}
          <TabsContent value="management" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-red-600" />
                  Manajemen Data
                </CardTitle>
                <CardDescription>
                  Hapus data karyawan dan instansi dengan konfirmasi keamanan
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Hapus Semua Data */}
                <div className="border border-red-200 rounded-lg p-4 bg-red-50">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-red-800">Hapus Semua Data</h3>
                      <p className="text-sm text-red-600">
                        Menghapus semua data karyawan, absensi, dan instansi secara permanen
                      </p>
                    </div>
                    <Trash2 className="h-8 w-8 text-red-500" />
                  </div>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setDeleteType('all')
                      setShowDeleteModal(true)
                      setDeleteConfirmation('')
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Hapus Semua Data
                  </Button>
                </div>

                {/* Hapus Per Instansi */}
                <div className="border border-orange-200 rounded-lg p-4 bg-orange-50">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-orange-800">Hapus Data Per Instansi</h3>
                      <p className="text-sm text-orange-600">
                        Menghapus semua data karyawan dan absensi dari instansi tertentu
                      </p>
                    </div>
                    <Building2 className="h-8 w-8 text-orange-500" />
                  </div>
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <Select value={selectedInstansi} onValueChange={setSelectedInstansi}>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih Instansi" />
                        </SelectTrigger>
                        <SelectContent>
                          {instansiList.map((instansi: any) => (
                            <SelectItem key={instansi.id} value={instansi.id}>
                              {instansi.nama}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        className="border-orange-300 text-orange-700 hover:bg-orange-100"
                        onClick={() => {
                          if (!selectedInstansi) {
                            toast.error('❌ Pilih instansi terlebih dahulu')
                            return
                          }
                          setDeleteType('instansi')
                          setShowDeleteModal(true)
                          setDeleteConfirmation('')
                        }}
                        disabled={!selectedInstansi}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Hapus Instansi Ini
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Info Card */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-800">Informasi Penting</h4>
                      <ul className="text-sm text-blue-700 mt-2 space-y-1">
                        <li>• Data yang dihapus tidak dapat dikembalikan</li>
                        <li>• Pastikan Anda memiliki backup data sebelum menghapus</li>
                        <li>• Hapus data akan mempengaruhi laporan dan monitoring</li>
                        <li>• Konfirmasi dengan mengetik teks yang diminta</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-full ${
                deleteType === 'all' ? 'bg-red-100' : 'bg-orange-100'
              }`}>
                {deleteType === 'all' ? (
                  <Trash2 className={`h-6 w-6 text-red-600`} />
                ) : (
                  <Building2 className={`h-6 w-6 text-orange-600`} />
                )}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {deleteType === 'all' ? 'Konfirmasi Hapus Semua Data' : 'Konfirmasi Hapus Data Instansi'}
                </h3>
                <p className="text-sm text-gray-600">
                  Tindakan ini tidak dapat dibatalkan
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-800">
                  <strong>Peringatan:</strong> Semua data yang terkait akan dihapus secara permanen dari database.
                </p>
              </div>

              <div>
                <Label htmlFor="confirmation" className="block text-sm font-medium text-gray-700 mb-2">
                  Ketik <span className="font-mono bg-gray-100 px-2 py-1 rounded">
                    {deleteType === 'all' ? 'HAPUS SEMUA DATA' : 'HAPUS DATA INSTANSI'}
                  </span> untuk konfirmasi:
                </Label>
                <Input
                  id="confirmation"
                  type="text"
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  placeholder={deleteType === 'all' ? 'HAPUS SEMUA DATA' : 'HAPUS DATA INSTANSI'}
                  className="w-full"
                />
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteModal(false)
                    setDeleteConfirmation('')
                  }}
                  className="flex-1"
                  disabled={isDeleting}
                >
                  Batal
                </Button>
                <Button
                  variant={deleteType === 'all' ? 'destructive' : 'default'}
                  onClick={handleDeleteData}
                  disabled={deleteConfirmation !== (deleteType === 'all' ? 'HAPUS SEMUA DATA' : 'HAPUS DATA INSTANSI') || isDeleting}
                  className="flex-1"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Menghapus...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Ya, Hapus Data
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}