'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Calendar, Download, Search, RefreshCw, FileText, CheckCircle, XCircle, AlertCircle, Clock, ChevronLeft, ChevronRight, X } from 'lucide-react'
import MonthlyAttendanceTable from '@/components/MonthlyAttendanceTable'

interface LaporanData {
  format?: 'daily' | 'monthly'
  reportData?: Array<{
    tanggal: string
    pegawai: {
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
    jamMasuk: Date | null
    jamPulang: Date | null
    status: string
    totalMasuk: number
    totalPulang: number
  }>
  // Monthly format properties
  dates?: string[]
  allDates?: string[]
  attendanceMatrix?: Array<{
    pegawai: {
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
    attendance: Record<string, {
      status: 'hadir' | 'alpha'
      checkIn: Date | null
      checkOut: Date | null
    }>
  }>
  holidays?: Array<{
    id: string
    tanggal: string
    nama: string
    tipe: 'nasional' | 'manual'
    keterangan?: string
  }>
  holidayDates?: string[]
  instansiList: Array<{
    id: string
    nama: string
    kode: string
  }>
  summary: {
    totalHadir: number
    totalTidakHadir: number
    totalBelumPulang: number
    totalAbsenTidakLengkap: number
    totalAlpha?: number
    totalDays?: number
    totalPegawai?: number
    datangCepat?: number
    datangTerlambat?: number
    pulangCepat?: number
    pulangPalingLama?: number
    longestDurationEmployee?: {
      pegawai: {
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
      tanggal: string
      jamMasuk: Date
      jamPulang: Date
      duration: number
    }
  }
  totalRecords: number
}

export default function LaporanTab() {
  const [data, setData] = useState<LaporanData | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedInstansi, setSelectedInstansi] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reportFormat, setReportFormat] = useState<'daily' | 'monthly'>('monthly') // Default to monthly
  const [searchQuery, setSearchQuery] = useState('') // Search by name/NIP
  const [statusFilter, setStatusFilter] = useState('all') // Filter by status
  const [currentPage, setCurrentPage] = useState(1) // Pagination for daily view
  const [pageSize] = useState(50) // Items per page

  const fetchLaporanData = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedInstansi !== 'all') params.append('instansiId', selectedInstansi)
      if (startDate) params.append('startDate', startDate)
      if (endDate) params.append('endDate', endDate)
      params.append('format', reportFormat)

      const response = await fetch(`/api/laporan?${params}`)
      if (response.ok) {
        const result = await response.json()
        setData(result)
      }
    } catch (error) {
      // Silent error - laporan will handle gracefully
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Set default date range (current month for monthly format)
    const today = new Date()
    if (reportFormat === 'monthly') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
      const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0)
      setStartDate(firstDay.toISOString().split('T')[0])
      setEndDate(lastDay.toISOString().split('T')[0])
    } else {
      const lastWeek = new Date(today)
      lastWeek.setDate(lastWeek.getDate() - 7)
      setStartDate(lastWeek.toISOString().split('T')[0])
      setEndDate(today.toISOString().split('T')[0])
    }
  }, [reportFormat])

  useEffect(() => {
    if (startDate && endDate) {
      fetchLaporanData()
    }
  }, [selectedInstansi, startDate, endDate, reportFormat])

  const exportToExcel = () => {
    if (!data || !data.reportData) return

    // Get filtered data for export
    const { paginatedData: allFilteredData } = getFilteredAndPaginatedData()
    const dataToExport = searchQuery || statusFilter !== 'all' ? allFilteredData : data.reportData

    // Create CSV content with header section
    const headerSection = [
      ['LAPORAN KEHADIRAN ASN'],
      ['BKD Kabupaten Intan Jaya'],
      [''],
      ['Periode:', `${startDate} s/d ${endDate}`],
      ['Instansi:', selectedInstansi === 'all' ? 'Semua Instansi' : data.instansiList.find(i => i.id === selectedInstansi)?.nama || '-'],
      ...(searchQuery ? [['Pencarian:', searchQuery]] : []),
      ...(statusFilter !== 'all' ? [['Filter Status:', statusFilter]] : []),
      [''],
      ['SUMMARY STATISTIK:'],
      ['Total Hadir:', data.summary.totalHadir],
      ['Total Tidak Hadir:', data.summary.totalTidakHadir],
      ['Total Belum Pulang:', data.summary.totalBelumPulang],
      ['Total Absen Tidak Lengkap:', data.summary.totalAbsenTidakLengkap],
      [''],
      ['DETAIL DATA:']
    ]

    // Data headers and rows
    const headers = ['No', 'Tanggal', 'Nama', 'NIP', 'Instansi', 'Jam Masuk', 'Jam Pulang', 'Status']
    const rows = dataToExport.map((item, index) => [
      index + 1,
      item.tanggal,
      item.pegawai.nama,
      item.pegawai.nip,
      item.pegawai.instansi.nama,
      item.jamMasuk ? new Date(item.jamMasuk).toLocaleTimeString('id-ID') : '-',
      item.jamPulang ? new Date(item.jamPulang).toLocaleTimeString('id-ID') : '-',
      item.status
    ])

    // Combine all sections
    const csvContent = [...headerSection, headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n')

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    const filename = searchQuery 
      ? `laporan-absensi-${startDate}-${endDate}-filtered.csv`
      : `laporan-absensi-${startDate}-${endDate}.csv`
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; icon: React.ReactNode }> = {
      'Hadir': { color: 'bg-green-100 text-green-800', icon: <CheckCircle className="h-3 w-3" /> },
      'Belum Pulang': { color: 'bg-blue-100 text-blue-800', icon: <Clock className="h-3 w-3" /> },
      'Tidak Hadir': { color: 'bg-red-100 text-red-800', icon: <XCircle className="h-3 w-3" /> },
      'Absen Tidak Lengkap': { color: 'bg-yellow-100 text-yellow-800', icon: <AlertCircle className="h-3 w-3" /> }
    }

    const variant = variants[status] || variants['Tidak Hadir']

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

  // Quick date filter functions
  const setCurrentMonth = () => {
    const today = new Date()
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    setStartDate(firstDay.toISOString().split('T')[0])
    setEndDate(lastDay.toISOString().split('T')[0])
  }

  const setLastMonth = () => {
    const today = new Date()
    const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1)
    const lastDay = new Date(today.getFullYear(), today.getMonth(), 0)
    setStartDate(firstDay.toISOString().split('T')[0])
    setEndDate(lastDay.toISOString().split('T')[0])
  }

  const setLast3Months = () => {
    const today = new Date()
    const firstDay = new Date(today.getFullYear(), today.getMonth() - 2, 1)
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    setStartDate(firstDay.toISOString().split('T')[0])
    setEndDate(lastDay.toISOString().split('T')[0])
  }

  const setCurrentYear = () => {
    const today = new Date()
    const firstDay = new Date(today.getFullYear(), 0, 1)
    const lastDay = new Date(today.getFullYear(), 11, 31)
    setStartDate(firstDay.toISOString().split('T')[0])
    setEndDate(lastDay.toISOString().split('T')[0])
  }

  // Filter and paginate daily data
  const getFilteredAndPaginatedData = () => {
    if (!data || !data.reportData) return { paginatedData: [], totalRecords: 0, totalPages: 0 }

    // Apply search filter
    let filtered = data.reportData.filter(item => {
      const matchSearch = searchQuery === '' || 
        item.pegawai.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.pegawai.nip.includes(searchQuery)
      
      const matchStatus = statusFilter === 'all' || item.status === statusFilter
      
      return matchSearch && matchStatus
    })

    // Apply pagination
    const totalRecords = filtered.length
    const totalPages = Math.ceil(totalRecords / pageSize)
    const startIndex = (currentPage - 1) * pageSize
    const endIndex = startIndex + pageSize
    const paginatedData = filtered.slice(startIndex, endIndex)

    return { paginatedData, totalRecords, totalPages }
  }

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, statusFilter])

  // If data is not loaded yet, show loading
  if (!data) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="h-6 w-6 animate-spin" />
        <span className="ml-2">Memuat data...</span>
      </div>
    )
  }

  // Render monthly format
  if (data.format === 'monthly') {
    return (
      <div className="space-y-6">
        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Filter Laporan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label htmlFor="format">Format Laporan</Label>
                <Select value={reportFormat} onValueChange={(value: 'daily' | 'monthly') => setReportFormat(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Tabel Bulanan</SelectItem>
                    <SelectItem value="daily">Detail Harian</SelectItem>
                  </SelectContent>
                </Select>
              </div>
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
                <Label htmlFor="startDate">Tanggal Mulai</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">Tanggal Selesai</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
              <div className="flex items-end gap-2">
                <Button 
                  onClick={fetchLaporanData} 
                  disabled={loading}
                  className="flex-1"
                >
                  {loading ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Search className="h-4 w-4 mr-2" />
                  )}
                  Filter
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Attendance Table */}
        <MonthlyAttendanceTable 
          data={data as any} 
          onRefresh={fetchLaporanData}
          loading={loading}
        />
      </div>
    )
  }

  // Render daily format (existing logic)
  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Filter Laporan
          </CardTitle>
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

          <div className="grid md:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label htmlFor="format">Format Laporan</Label>
              <Select value={reportFormat} onValueChange={(value: 'daily' | 'monthly') => setReportFormat(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Tabel Bulanan</SelectItem>
                  <SelectItem value="daily">Detail Harian</SelectItem>
                </SelectContent>
              </Select>
            </div>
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
              <Label htmlFor="startDate">Tanggal Mulai</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">Tanggal Selesai</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="statusFilter">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="Hadir">Hadir</SelectItem>
                  <SelectItem value="Tidak Hadir">Tidak Hadir</SelectItem>
                  <SelectItem value="Belum Pulang">Belum Pulang</SelectItem>
                  <SelectItem value="Absen Tidak Lengkap">Absen Tidak Lengkap</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Quick Date Filters */}
          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-gray-600">Shortcut:</span>
            <Button
              variant="outline"
              size="sm"
              onClick={setCurrentMonth}
              className="text-xs"
            >
              Bulan Ini
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={setLastMonth}
              className="text-xs"
            >
              Bulan Lalu
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={setLast3Months}
              className="text-xs"
            >
              3 Bulan Terakhir
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={setCurrentYear}
              className="text-xs"
            >
              Tahun Ini
            </Button>
          </div>
          
          <div className="mt-4 flex items-end gap-2">
            <Button 
              onClick={fetchLaporanData} 
              disabled={loading}
              className="flex-1"
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              Filter
            </Button>
            <Button 
              variant="outline"
              onClick={exportToExcel}
              disabled={!data.reportData || data.reportData.length === 0}
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Hadir</p>
                <p className="text-2xl font-bold text-green-600">{data.summary.totalHadir}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Tidak Hadir</p>
                <p className="text-2xl font-bold text-red-600">{data.summary.totalTidakHadir}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Belum Pulang</p>
                <p className="text-2xl font-bold text-blue-600">{data.summary.totalBelumPulang}</p>
              </div>
              <Clock className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Absen Tidak Lengkap</p>
                <p className="text-2xl font-bold text-yellow-600">{data.summary.totalAbsenTidakLengkap}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Advanced Statistics */}
      {reportFormat === 'daily' && (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-l-4 border-l-green-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500">Datang Cepat</p>
                    <p className="text-2xl font-bold text-green-600">{data.summary.datangCepat || 0}</p>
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
                    <p className="text-2xl font-bold text-red-600">{data.summary.datangTerlambat || 0}</p>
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
                    <p className="text-2xl font-bold text-orange-600">{data.summary.pulangCepat || 0}</p>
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
                    <p className="text-2xl font-bold text-blue-600">{data.summary.pulangPalingLama || 0}</p>
                    <p className="text-xs text-gray-500 mt-1">Setelah jam pulang</p>
                  </div>
                  <Clock className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Longest Duration Employee */}
          {data.summary.longestDurationEmployee && (
            <Card className="border-2 border-purple-200 bg-gradient-to-r from-purple-50 to-pink-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-purple-600" />
                  🏆 Pegawai Paling Lama di Kantor
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Tanggal</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {new Date(data.summary.longestDurationEmployee.tanggal).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Nama</p>
                    <p className="text-lg font-bold text-gray-900">
                      {data.summary.longestDurationEmployee.pegawai.nama}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">NIP</p>
                    <p className="text-lg font-mono font-semibold text-gray-700">
                      {data.summary.longestDurationEmployee.pegawai.nip}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Jam Masuk - Pulang</p>
                    <p className="text-lg font-semibold text-blue-600">
                      {new Date(data.summary.longestDurationEmployee.jamMasuk).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} 
                      {' - '}
                      {new Date(data.summary.longestDurationEmployee.jamPulang).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Durasi</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {Math.floor(data.summary.longestDurationEmployee.duration / 60)}j {Math.floor(data.summary.longestDurationEmployee.duration % 60)}m
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Laporan Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Detail Laporan Absensi
            </span>
            <Button 
              variant="outline" 
              size="sm"
              onClick={exportToExcel}
              disabled={!data.reportData || data.reportData.length === 0}
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </CardTitle>
          <CardDescription>
            {(() => {
              const { totalRecords, totalPages } = getFilteredAndPaginatedData()
              return (
                <>
                  Menampilkan {totalRecords} record{searchQuery && ` (hasil pencarian "${searchQuery}")`}{statusFilter !== 'all' && ` (status: ${statusFilter})`} dari {startDate} hingga {endDate}
                  {totalPages > 1 && ` • Halaman ${currentPage} dari ${totalPages}`}
                </>
              )
            })()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border max-h-96 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>NIP</TableHead>
                  <TableHead>Instansi</TableHead>
                  <TableHead>Jam Masuk</TableHead>
                  <TableHead>Jam Pulang</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(() => {
                  const { paginatedData } = getFilteredAndPaginatedData()
                  const startIndex = (currentPage - 1) * pageSize
                  return paginatedData.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{startIndex + index + 1}</TableCell>
                      <TableCell>{item.tanggal}</TableCell>
                      <TableCell className="font-medium">{item.pegawai.nama}</TableCell>
                      <TableCell>{item.pegawai.nip}</TableCell>
                      <TableCell>{item.pegawai.instansi.nama}</TableCell>
                      <TableCell>{formatTime(item.jamMasuk)}</TableCell>
                      <TableCell>{formatTime(item.jamPulang)}</TableCell>
                      <TableCell>{getStatusBadge(item.status)}</TableCell>
                    </TableRow>
                  ))
                })()}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Controls */}
          {(() => {
            const { totalRecords, totalPages } = getFilteredAndPaginatedData()
            if (totalPages <= 1) return null
            
            const startIndex = (currentPage - 1) * pageSize
            const endIndex = Math.min(startIndex + pageSize, totalRecords)
            
            return (
              <div className="flex items-center justify-between px-2 py-4">
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <span>Menampilkan {startIndex + 1} - {endIndex} dari {totalRecords} record</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <span className="text-sm text-gray-600">
                    Halaman {currentPage} dari {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage >= totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })()}
        </CardContent>
      </Card>
    </div>
  )
}