'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Search, RefreshCw, Users, Building2, Fingerprint, UserCheck, Calendar, Mail, ChevronLeft, ChevronRight, Edit, X, Save, Download } from 'lucide-react'
import { toast } from 'sonner'

interface KaryawanData {
  karyawanList: Array<{
    id: string
    fingerId: string
    nama: string
    nip: string
    createdAt: Date
    updatedAt: Date
    instansi: {
      id: string
      nama: string
      kode: string
    }
  }>
  instansiList: Array<{
    id: string
    nama: string
    kode: string
  }>
  totalRecords: number
  currentPage: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export default function KaryawanTab() {
  const [data, setData] = useState<KaryawanData | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedInstansi, setSelectedInstansi] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [sortBy, setSortBy] = useState('nama')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  
  // Edit modal states
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingKaryawan, setEditingKaryawan] = useState<any>(null)
  const [editForm, setEditForm] = useState({ nama: '', nip: '', instansiId: '' })
  const [saving, setSaving] = useState(false)
  
  // Export state
  const [exporting, setExporting] = useState(false)

  const fetchKaryawanData = async (page = currentPage) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedInstansi !== 'all') params.append('instansiId', selectedInstansi)
      if (searchTerm) params.append('search', searchTerm)
      params.append('page', page.toString())
      params.append('limit', '50')
      params.append('sortBy', sortBy)
      params.append('sortOrder', sortOrder)

      const response = await fetch(`/api/karyawan?${params}`)
      if (response.ok) {
        const result = await response.json()
        setData(result)
        setLastUpdated(new Date())
        setCurrentPage(result.currentPage)
      } else {
        const error = await response.json()
        toast.error(`❌ ${error.message || 'Gagal mengambil data pegawai'}`)
      }
    } catch (error) {
      toast.error('❌ Terjadi kesalahan saat memuat data pegawai. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setCurrentPage(1)
    fetchKaryawanData(1)
  }, [selectedInstansi, sortBy, sortOrder])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm !== undefined) {
        setCurrentPage(1)
        fetchKaryawanData(1)
      }
    }, 500) // Debounce search

    return () => clearTimeout(timeoutId)
  }, [searchTerm, selectedInstansi, sortBy, sortOrder])

  // Auto refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchKaryawanData(currentPage)
    }, 30000)

    return () => clearInterval(interval)
  }, [currentPage, selectedInstansi, searchTerm, sortBy, sortOrder])

  const handleSearch = () => {
    setCurrentPage(1)
    fetchKaryawanData(1)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const handleRefresh = () => {
    fetchKaryawanData(currentPage)
    toast.success('🔄 Data berhasil diperbarui')
  }

  const handleReset = () => {
    setSearchTerm('')
    setSelectedInstansi('all')
    setCurrentPage(1)
    setSortBy('nama')
    setSortOrder('asc')
    setTimeout(() => {
      fetchKaryawanData(1)
    }, 100)
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    fetchKaryawanData(page)
  }

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('asc')
    }
  }

  const handleEdit = (karyawan: any) => {
    setEditingKaryawan(karyawan)
    setEditForm({
      nama: karyawan.nama,
      nip: karyawan.nip,
      instansiId: karyawan.instansi.id
    })
    setShowEditModal(true)
  }

  const handleCloseModal = () => {
    setShowEditModal(false)
    setEditingKaryawan(null)
    setEditForm({ nama: '', nip: '', instansiId: '' })
  }

  const handleSaveEdit = async () => {
    if (!editingKaryawan) return
    
    // Validation
    if (!editForm.nama.trim() || !editForm.nip.trim() || !editForm.instansiId) {
      toast.error('Semua field harus diisi')
      return
    }

    setSaving(true)
    try {
      const response = await fetch('/api/karyawan', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingKaryawan.id,
          nama: editForm.nama,
          nip: editForm.nip,
          instansiId: editForm.instansiId
        })
      })

      const result = await response.json()

      if (response.ok) {
        toast.success('✅ Data pegawai berhasil diperbarui')
        handleCloseModal()
        fetchKaryawanData(currentPage) // Refresh data
      } else {
        toast.error(result.message || 'Gagal memperbarui data pegawai')
      }
    } catch (error) {
      toast.error('Terjadi kesalahan saat menyimpan data')
    } finally {
      setSaving(false)
    }
  }

  const exportToCSV = async () => {
    setExporting(true)
    toast.info('📥 Mengambil semua data pegawai...')
    
    try {
      // Fetch ALL employee data with filters
      const params = new URLSearchParams()
      if (selectedInstansi !== 'all') params.append('instansiId', selectedInstansi)
      if (searchTerm) params.append('search', searchTerm)
      params.append('limit', '10000') // Get all data (max 10,000)
      
      const response = await fetch(`/api/karyawan?${params}`)
      
      if (!response.ok) {
        throw new Error('Gagal mengambil data pegawai')
      }
      
      const allData = await response.json()
      
      if (!allData.karyawanList || allData.karyawanList.length === 0) {
        toast.error('Tidak ada data untuk diekspor')
        return
      }

      // Helper function to format NIP with spaces
      const formatNIP = (nip: string) => {
        // Remove any existing spaces
        const cleanNip = nip.replace(/\s+/g, '')
        
        // Format: XXXXXXXX XXXXXX X XXX (8 digits, 6 digits, 1 digit, 3 digits)
        if (cleanNip.length === 18) {
          return `${cleanNip.substring(0, 8)} ${cleanNip.substring(8, 14)} ${cleanNip.substring(14, 15)} ${cleanNip.substring(15, 18)}`
        }
        
        // Return as-is if not 18 digits
        return nip
      }

      // CSV Headers
      const headers = ['ID Finger', 'Nama', 'NIP', 'Instansi', 'Kode Instansi', 'Tanggal Daftar']
      const csvRows = [headers.join(',')]
      
      // CSV Data - export ALL data
      allData.karyawanList.forEach((emp: any) => {
        const row = [
          emp.fingerId,
          `\"${emp.nama}\"`,
          formatNIP(emp.nip),
          `\"${emp.instansi.nama}\"`,
          emp.instansi.kode,
          new Date(emp.createdAt).toLocaleDateString('id-ID')
        ]
        csvRows.push(row.join(','))
      })
      
      const csvContent = csvRows.join('\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      
      // Generate filename dengan info filter
      let filename = 'Data_Pegawai_ALL'
      if (selectedInstansi !== 'all') {
        const instansiName = allData.instansiList.find((i: any) => i.id === selectedInstansi)?.kode || 'Filtered'
        filename += `_${instansiName}`
      }
      if (searchTerm) {
        filename += `_Search`
      }
      filename += `_${new Date().toISOString().split('T')[0]}.csv`
      
      link.setAttribute('href', url)
      link.setAttribute('download', filename)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      toast.success(`✅ Berhasil export ${allData.karyawanList.length} data pegawai ke CSV`)
    } catch (error) {
      toast.error('❌ Gagal export data ke CSV')
    } finally {
      setExporting(false)
    }
  }

  // Show loading state on initial load
  if (!data && loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="h-6 w-6 animate-spin" />
        <span className="ml-2">Memuat data pegawai...</span>
      </div>
    )
  }

  // Show empty state if no data
  if (!data) {
    return (
      <div className="text-center py-12">
        <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Belum Ada Data Pegawai</h3>
        <p className="text-gray-500 mb-4">Upload data pegawai terlebih dahulu untuk melihat data di sini.</p>
        <Button onClick={() => window.location.href = '/#upload'} className="bg-blue-600 hover:bg-blue-700">
          Upload Data Pegawai
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Pencarian Data Pegawai
            </CardTitle>
            <div className="flex items-center gap-2">
              {lastUpdated && (
                <span className="text-xs text-gray-500">
                  Terakhir diperbarui: {lastUpdated.toLocaleTimeString('id-ID')}
                </span>
              )}
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleRefresh} 
                disabled={loading}
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="instansi">Instansi</Label>
              <Select value={selectedInstansi} onValueChange={setSelectedInstansi}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Instansi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Instansi</SelectItem>
                  {data.instansiList.map((instansi) => (
                    <SelectItem key={instansi.id} value={instansi.id}>
                      {instansi.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="search">Cari Pegawai</Label>
              <Input
                id="search"
                placeholder="Nama, NIP, atau ID Finger"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={handleKeyPress}
              />
            </div>
            <div className="flex items-end gap-2">
              <Button 
                onClick={handleSearch} 
                disabled={loading}
                className="flex-1"
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Search className="h-4 w-4 mr-2" />
                )}
                Cari
              </Button>
              <Button 
                variant="outline" 
                onClick={handleReset}
                disabled={loading}
              >
                Reset
              </Button>
            </div>
            <div className="flex items-end">
              <div className="text-sm text-gray-500">
                <p>Auto-refresh setiap 30 detik</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Pegawai</p>
                <p className="text-2xl font-bold">{data.totalRecords}</p>
                <p className="text-xs text-gray-500">Terdaftar</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Instansi</p>
                <p className="text-2xl font-bold">{data.instansiList.length}</p>
                <p className="text-xs text-gray-500">Unit Kerja</p>
              </div>
              <Building2 className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Filter Result</p>
                <p className="text-2xl font-bold">{data.karyawanList.length}</p>
                <p className="text-xs text-gray-500">Ditampilkan</p>
              </div>
              <Search className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Filter Aktif</p>
                <p className="text-2xl font-bold">
                  {(selectedInstansi !== 'all' ? 1 : 0) + (searchTerm ? 1 : 0)}
                </p>
                <p className="text-xs text-gray-500">Parameter</p>
              </div>
              <Fingerprint className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pegawai Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Data Pegawai</CardTitle>
              <CardDescription>
                Menampilkan {data.karyawanList.length} dari {data.totalRecords} pegawai
                {selectedInstansi !== 'all' && (
                  <span className="text-blue-600">
                    {' '}di {data.instansiList.find(i => i.id === selectedInstansi)?.nama}
                  </span>
                )}
                {searchTerm && (
                  <span className="text-purple-600">
                    {' '}untuk pencarian "{searchTerm}"
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={exportToCSV}
                disabled={loading || exporting || !data || data.totalRecords === 0}
                className="flex items-center gap-1"
              >
                {exporting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span className="hidden sm:inline">Exporting...</span>
                    <span className="sm:hidden">...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span className="hidden sm:inline">Export All CSV</span>
                    <span className="sm:hidden">CSV</span>
                  </>
                )}
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleRefresh} 
                disabled={loading}
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {data.karyawanList.length === 0 ? (
            <div className="text-center py-12">
              <UserCheck className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Tidak Ada Data</h3>
              <p className="text-gray-500 mb-4">
                {searchTerm || selectedInstansi !== 'all' 
                  ? 'Tidak ada pegawai yang cocok dengan filter yang dipilih.' 
                  : 'Belum ada data pegawai yang terdaftar.'}
              </p>
              {(searchTerm || selectedInstansi !== 'all') && (
                <Button onClick={handleReset} variant="outline">
                  Hapus Filter
                </Button>
              )}
            </div>
          ) : (
            <div className="rounded-md border max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleSort('nama')}
                    >
                      <div className="flex items-center gap-1">
                        Nama
                        {sortBy === 'nama' && (
                          sortOrder === 'asc' ? '↑' : '↓'
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleSort('nip')}
                    >
                      <div className="flex items-center gap-1">
                        NIP
                        {sortBy === 'nip' && (
                          sortOrder === 'asc' ? '↑' : '↓'
                        )}
                      </div>
                    </TableHead>
                    <TableHead>ID Finger</TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleSort('instansi.nama')}
                    >
                      <div className="flex items-center gap-1">
                        Instansi
                        {sortBy === 'instansi.nama' && (
                          sortOrder === 'asc' ? '↑' : '↓'
                        )}
                      </div>
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleSort('createdAt')}
                    >
                      <div className="flex items-center gap-1">
                        Tanggal Daftar
                        {sortBy === 'createdAt' && (
                          sortOrder === 'asc' ? '↑' : '↓'
                        )}
                      </div>
                    </TableHead>
                    <TableHead className="text-center">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.karyawanList.map((karyawan) => (
                    <TableRow key={karyawan.id} className="hover:bg-gray-50">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-xs font-medium text-blue-600">
                              {karyawan.nama.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          {karyawan.nama}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-mono text-sm">{karyawan.nip}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          {karyawan.fingerId}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-gray-500" />
                          <div>
                            <div className="font-medium">{karyawan.instansi.nama}</div>
                            <div className="text-xs text-gray-500">{karyawan.instansi.kode}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
                          <UserCheck className="h-3 w-3 mr-1" />
                          Aktif
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(karyawan.createdAt).toLocaleDateString('id-ID')}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-center">
                          <Button
                            onClick={() => handleEdit(karyawan)}
                            size="sm"
                            variant="outline"
                            className="h-8 px-3 text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200"
                          >
                            <Edit className="h-4 w-4 mr-1" />
                            Edit
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          
          {/* Pagination */}
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between px-2 py-4">
              <div className="text-sm text-gray-500">
                Menampilkan {((currentPage - 1) * 50) + 1} hingga {Math.min(currentPage * 50, data.totalRecords)} dari {data.totalRecords} data
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={!data.hasPreviousPage || loading}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, data.totalPages) }, (_, i) => {
                    let pageNum
                    if (data.totalPages <= 5) {
                      pageNum = i + 1
                    } else if (currentPage <= 3) {
                      pageNum = i + 1
                    } else if (currentPage >= data.totalPages - 2) {
                      pageNum = data.totalPages - 4 + i
                    } else {
                      pageNum = currentPage - 2 + i
                    }
                    
                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? "default" : "outline"}
                        size="sm"
                        onClick={() => handlePageChange(pageNum)}
                        disabled={loading}
                      >
                        {pageNum}
                      </Button>
                    )
                  })}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={!data.hasNextPage || loading}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Modal */}
      {showEditModal && editingKaryawan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Edit className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Edit Data Pegawai</h3>
                  <p className="text-sm text-gray-500">ID Finger: {editingKaryawan.fingerId}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCloseModal}
                disabled={saving}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-nama">Nama Lengkap</Label>
                <Input
                  id="edit-nama"
                  value={editForm.nama}
                  onChange={(e) => setEditForm({ ...editForm, nama: e.target.value })}
                  placeholder="Masukkan nama lengkap"
                  disabled={saving}
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-nip">NIP</Label>
                <Input
                  id="edit-nip"
                  value={editForm.nip}
                  onChange={(e) => setEditForm({ ...editForm, nip: e.target.value })}
                  placeholder="198001012005011001"
                  disabled={saving}
                  className="h-11 font-mono"
                />
                <p className="text-xs text-gray-500">Format: 18 digit angka</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-instansi">Instansi</Label>
                <Select 
                  value={editForm.instansiId} 
                  onValueChange={(value) => setEditForm({ ...editForm, instansiId: value })}
                  disabled={saving}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Pilih Instansi" />
                  </SelectTrigger>
                  <SelectContent>
                    {data?.instansiList.map((instansi) => (
                      <SelectItem key={instansi.id} value={instansi.id}>
                        {instansi.nama} ({instansi.kode})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-3 p-6 border-t bg-gray-50 rounded-b-lg">
              <Button
                variant="outline"
                onClick={handleCloseModal}
                disabled={saving}
                className="flex-1"
              >
                <X className="h-4 w-4 mr-2" />
                Batal
              </Button>
              <Button
                onClick={handleSaveEdit}
                disabled={saving}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                {saving ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Simpan
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}