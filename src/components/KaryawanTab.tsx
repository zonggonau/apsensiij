'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Search, RefreshCw, Users, Building2, Fingerprint, UserCheck, Calendar, Mail, ChevronLeft, ChevronRight } from 'lucide-react'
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
        console.error('API Error:', error)
        toast.error(`❌ ${error.message || 'Gagal mengambil data pegawai'}`)
      }
    } catch (error) {
      console.error('Error fetching pegawai data:', error)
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
    </div>
  )
}