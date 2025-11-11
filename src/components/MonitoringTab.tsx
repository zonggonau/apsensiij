'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Calendar, Search, RefreshCw, Users, Clock, CheckCircle, XCircle, AlertCircle, ChevronLeft, ChevronRight, BarChart3, Table as TableIcon, Download, PlayCircle, PauseCircle, X } from 'lucide-react'
import MonitoringCharts from '@/components/charts/MonitoringCharts'

interface MonitoringData {
  summary: Array<{
    karyawan: {
      id: string
      fingerId: string
      nama: string
      nip: string
      instansi: {
        id: string
        nama: string
        kode: string
      }
    }
    masuk: Date | null
    pulang: Date | null
    totalMasuk: number
    totalPulang: number
    status: string
  }>
  instansiList: Array<{
    id: string
    nama: string
    kode: string
  }>
  totalRecords: number
  totalPegawai: number
  stats: {
    selesai: number
    sedangBekerja: number
    belumAbsen: number
    absenTidakLengkap: number
    sudahAbsen: number
    datangCepat?: number
    datangTerlambat?: number
    pulangCepat?: number
    pulangPalingLama?: number
    longestDurationEmployee?: {
      karyawan: {
        id: string
        fingerId: string
        nama: string
        nip: string
        instansi: {
          id: string
          nama: string
          kode: string
        }
      }
      masuk: Date
      pulang: Date
      duration: number
    }
  }
  instansiStats: Array<{
    instansi: {
      id: string
      nama: string
      kode: string
    }
    total: number
    sudahAbsen: number
    belumAbsen: number
    selesai: number
    sedangBekerja: number
    absenTidakLengkap: number
  }>
  currentPage: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export default function MonitoringTab() {
  const [data, setData] = useState<MonitoringData | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedInstansi, setSelectedInstansi] = useState('all')
  const [selectedDate, setSelectedDate] = useState('') // Default to empty (show all dates)
  const [selectedStatus, setSelectedStatus] = useState('all') // New status filter
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(50)
  const [viewMode, setViewMode] = useState<'charts' | 'table'>('charts') // New view mode state
  const [searchQuery, setSearchQuery] = useState('') // Search by name/NIP
  const [autoRefresh, setAutoRefresh] = useState(true) // Auto-refresh toggle
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null) // Last updated timestamp

  const fetchMonitoringData = async (resetPage = false) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedInstansi !== 'all') params.append('instansiId', selectedInstansi)
      if (selectedDate) params.append('tanggal', selectedDate)
      if (selectedStatus !== 'all') params.append('status', selectedStatus)
      if (searchQuery) params.append('search', searchQuery)
      
      const pageToUse = resetPage ? 1 : currentPage
      params.append('page', pageToUse.toString())
      params.append('limit', pageSize.toString())

      const response = await fetch(`/api/monitoring?${params}`)
      if (response.ok) {
        const result = await response.json()
        setData(result)
        setLastUpdated(new Date())
        if (resetPage) {
          setCurrentPage(1)
        }
      }
    } catch (error) {
      // Silent error - monitoring will retry
    } finally {
      setLoading(false)
    }
  }

  // Reset page when filters change
  useEffect(() => {
    fetchMonitoringData(true)
  }, [selectedInstansi, selectedDate, selectedStatus, searchQuery])

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return
    
    const interval = setInterval(() => {
      fetchMonitoringData(false)
    }, 30000) // 30 seconds
    
    return () => clearInterval(interval)
  }, [autoRefresh, selectedInstansi, selectedDate, selectedStatus, searchQuery, currentPage])

  // Fetch data when page changes
  useEffect(() => {
    if (currentPage > 1) {
      fetchMonitoringData(false)
    }
  }, [currentPage])

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; icon: React.ReactNode }> = {
      'Selesai': { color: 'bg-green-100 text-green-800', icon: <CheckCircle className="h-3 w-3" /> },
      'Sedang Bekerja': { color: 'bg-blue-100 text-blue-800', icon: <Clock className="h-3 w-3" /> },
      'Belum Absen': { color: 'bg-gray-100 text-gray-800', icon: <XCircle className="h-3 w-3" /> },
      'Absen Tidak Lengkap': { color: 'bg-yellow-100 text-yellow-800', icon: <AlertCircle className="h-3 w-3" /> }
    }

    const variant = variants[status] || variants['Belum Absen']

    return (
      <Badge className={variant.color}>
        <span className="flex items-center gap-1">
          {variant.icon}
          {status}
        </span>
      </Badge>
    )
  }

  const formatTime = (date: Date | null) => {
    if (!date) return '-'
    return new Date(date).toLocaleTimeString('id-ID', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }

  // Quick date filter helpers
  const setToday = () => {
    const today = new Date().toISOString().split('T')[0]
    setSelectedDate(today)
  }

  const setYesterday = () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    setSelectedDate(yesterday.toISOString().split('T')[0])
  }

  const setLast7Days = () => {
    // For now, just set to today as we'd need backend support for date range
    setToday()
  }

  // Get relative time string
  const getRelativeTime = (date: Date | null) => {
    if (!date) return ''
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)
    if (seconds < 60) return `${seconds} detik yang lalu`
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes} menit yang lalu`
    const hours = Math.floor(minutes / 60)
    return `${hours} jam yang lalu`
  }

  // Export to Excel function (will be fully implemented with xlsx library)
  const exportToExcel = () => {
    if (!data || data.summary.length === 0) {
      alert('Tidak ada data untuk diexport')
      return
    }

    // Simple CSV export for now
    const headers = ['Nama', 'NIP', 'Instansi', 'ID Finger', 'Jam Masuk', 'Jam Pulang', 'Status']
    const rows = data.summary.map(item => [
      item.karyawan.nama,
      item.karyawan.nip,
      item.karyawan.instansi.nama,
      item.karyawan.fingerId,
      formatTime(item.masuk),
      formatTime(item.pulang),
      item.status
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `Monitoring_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="h-6 w-6 animate-spin" />
        <span className="ml-2">Memuat data...</span>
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
              <Calendar className="h-5 w-5" />
              Filter Monitoring
            </CardTitle>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              {lastUpdated && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {getRelativeTime(lastUpdated)}
                </span>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setAutoRefresh(!autoRefresh)}
                className="flex items-center gap-1"
              >
                {autoRefresh ? (
                  <>
                    <PauseCircle className="h-4 w-4" />
                    <span className="hidden sm:inline">Pause</span>
                  </>
                ) : (
                  <>
                    <PlayCircle className="h-4 w-4" />
                    <span className="hidden sm:inline">Resume</span>
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={exportToExcel}
                className="flex items-center gap-1"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Export</span>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search Box */}
          <div className="mb-4">
            <Label htmlFor="search">Cari Pegawai</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                id="search"
                type="text"
                placeholder="Cari nama atau NIP pegawai..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-10"
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-7 w-7 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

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
              <Label htmlFor="tanggal">Tanggal</Label>
              <div className="flex gap-2">
                <Input
                  id="tanggal"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  placeholder="Semua Tanggal"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedDate('')}
                  className="whitespace-nowrap"
                >
                  Semua
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="sudah-absen">Sudah Absen</SelectItem>
                  <SelectItem value="belum-absen">Belum Absen</SelectItem>
                  <SelectItem value="sedang-bekerja">Sedang Bekerja</SelectItem>
                  <SelectItem value="selesai">Selesai</SelectItem>
                  <SelectItem value="absen-tidak-lengkap">Absen Tidak Lengkap</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Button 
                onClick={() => fetchMonitoringData(false)} 
                disabled={loading}
                className="flex-1"
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Search className="h-4 w-4 mr-2" />
                )}
                Refresh
              </Button>
            </div>
          </div>

          {/* Quick Date Filters */}
          <div className="mt-4 flex items-center gap-2">
            <span className="text-sm font-medium text-gray-600">Shortcut:</span>
            <Button
              variant="outline"
              size="sm"
              onClick={setToday}
              className="text-xs"
            >
              Hari Ini
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={setYesterday}
              className="text-xs"
            >
              Kemarin
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedDate('')}
              className="text-xs"
            >
              Semua
            </Button>
          </div>
          
          {/* View Mode Toggle */}
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Tampilan:</span>
              <div className="flex gap-1">
                <Button
                  variant={viewMode === 'charts' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('charts')}
                  className="flex items-center gap-2"
                >
                  <BarChart3 className="h-4 w-4" />
                  Grafik
                </Button>
                <Button
                  variant={viewMode === 'table' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('table')}
                  className="flex items-center gap-2"
                >
                  <TableIcon className="h-4 w-4" />
                  Tabel
                </Button>
              </div>
            </div>
            <div className="text-sm text-gray-600">
              <span className="font-medium">
                {selectedInstansi === 'all' ? 'Semua Instansi' : data.instansiList.find(i => i.id === selectedInstansi)?.nama || 'Instansi Tidak Diketahui'}
              </span>
              {' • '}
              <span className="font-medium">
                {selectedDate ? new Date(selectedDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Hari Ini'}
              </span>
              {' • '}
              Total: {data.totalPegawai} pegawai
              {data.totalRecords !== data.totalPegawai && ` • Tampil: ${data.totalRecords} (terfilter)`}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content based on view mode */}
      {viewMode === 'charts' ? (
        <MonitoringCharts data={data} selectedDate={selectedDate} />
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
            {/* <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Pegawai</p>
                    <p className="text-2xl font-bold">{data.totalPegawai}</p>
                  </div>
                  <Users className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card> */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Sudah Absen</p>
                    <p className="text-2xl font-bold text-green-600">
                      {data.stats.sudahAbsen}
                    </p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Sedang Bekerja</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {data.stats.sedangBekerja}
                    </p>
                  </div>
                  <Clock className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Belum Absen</p>
                    <p className="text-2xl font-bold text-gray-600">
                      {data.stats.belumAbsen}
                    </p>
                  </div>
                  <XCircle className="h-8 w-8 text-gray-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Selesai</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {data.stats.selesai}
                    </p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Advanced Statistics */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-l-4 border-l-green-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500">Datang Cepat</p>
                    <p className="text-2xl font-bold text-green-600">{data.stats.datangCepat || 0}</p>
                    <p className="text-xs text-gray-500 mt-1">Sebelum jam kerja</p>
                  </div>
                  <Clock className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-red-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500">Datang Terlambat</p>
                    <p className="text-2xl font-bold text-red-600">{data.stats.datangTerlambat || 0}</p>
                    <p className="text-xs text-gray-500 mt-1">Setelah jam kerja</p>
                  </div>
                  <AlertCircle className="h-8 w-8 text-red-500" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-orange-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500">Pulang Cepat</p>
                    <p className="text-2xl font-bold text-orange-600">{data.stats.pulangCepat || 0}</p>
                    <p className="text-xs text-gray-500 mt-1">Sebelum jam pulang</p>
                  </div>
                  <Clock className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-blue-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500">Pulang Paling Lama</p>
                    <p className="text-2xl font-bold text-blue-600">{data.stats.pulangPalingLama || 0}</p>
                    <p className="text-xs text-gray-500 mt-1">Setelah jam pulang</p>
                  </div>
                  <Clock className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Longest Duration Employee */}
          {data.stats.longestDurationEmployee && (
            <Card className="border-2 border-purple-200 bg-gradient-to-r from-purple-50 to-pink-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-600" />
                  🏆 Pegawai Paling Lama di Kantor
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Nama</p>
                    <p className="text-lg font-bold text-gray-900">
                      {data.stats.longestDurationEmployee.karyawan.nama}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">NIP</p>
                    <p className="text-lg font-mono font-semibold text-gray-700">
                      {data.stats.longestDurationEmployee.karyawan.nip}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Jam Masuk - Pulang</p>
                    <p className="text-lg font-semibold text-blue-600">
                      {new Date(data.stats.longestDurationEmployee.masuk).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} 
                      {' - '}
                      {new Date(data.stats.longestDurationEmployee.pulang).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Durasi</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {Math.floor(data.stats.longestDurationEmployee.duration / 60)}j {Math.floor(data.stats.longestDurationEmployee.duration % 60)}m
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Monitoring Table */}
          <Card>
            <CardHeader>
              <CardTitle>Detail Monitoring Absensi</CardTitle>
              <CardDescription>
                {selectedInstansi === 'all' ? 'Semua Instansi' : data.instansiList.find(i => i.id === selectedInstansi)?.nama || 'Instansi Tidak Diketahui'} • Total Pegawai: {data.totalPegawai}
                {data.totalRecords !== data.totalPegawai && ` • Tampil: ${data.totalRecords} (terfilter)`}
                {' • Tanggal: '}{selectedDate ? new Date(selectedDate).toLocaleDateString('id-ID') : 'Hari Ini'}
                {selectedStatus !== 'all' && ` • Status: ${selectedStatus.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}`}
                {data.totalPages > 1 && ` • Halaman ${data.currentPage} dari ${data.totalPages}`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama</TableHead>
                      <TableHead>NIP</TableHead>
                      <TableHead>Instansi</TableHead>
                      <TableHead>ID Finger</TableHead>
                      <TableHead>Jam Masuk</TableHead>
                      <TableHead>Jam Pulang</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.summary.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.karyawan.nama}</TableCell>
                        <TableCell>{item.karyawan.nip}</TableCell>
                        <TableCell>{item.karyawan.instansi.nama}</TableCell>
                        <TableCell>{item.karyawan.fingerId}</TableCell>
                        <TableCell>{formatTime(item.masuk)}</TableCell>
                        <TableCell>{formatTime(item.pulang)}</TableCell>
                        <TableCell>{getStatusBadge(item.status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              {/* Pagination */}
              {data.totalPages > 1 && (
                <div className="flex items-center justify-between px-2 py-4">
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <span>Menampilkan {((data.currentPage - 1) * pageSize) + 1} - {Math.min(data.currentPage * pageSize, data.totalRecords)} dari {data.totalRecords} pegawai</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={!data.hasPreviousPage || loading}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <span className="text-sm text-gray-600">
                      Halaman {data.currentPage} dari {data.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(data.totalPages, prev + 1))}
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
        </>
      )}
    </div>
  )
}