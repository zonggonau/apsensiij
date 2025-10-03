'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Calendar, Download, Search, RefreshCw, FileText, CheckCircle, XCircle, AlertCircle, Clock } from 'lucide-react'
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
      console.error('Error fetching laporan data:', error)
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

    // Create CSV content
    const headers = ['Tanggal', 'Nama', 'NIP', 'Instansi', 'Jam Masuk', 'Jam Pulang', 'Status']
    const rows = data.reportData.map(item => [
      item.tanggal,
      item.pegawai.nama,
      item.pegawai.nip,
      item.pegawai.instansi.nama,
      item.jamMasuk ? new Date(item.jamMasuk).toLocaleTimeString('id-ID') : '-',
      item.jamPulang ? new Date(item.jamPulang).toLocaleTimeString('id-ID') : '-',
      item.status
    ])

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n')

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `laporan-absensi-${startDate}-${endDate}.csv`)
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
          data={data} 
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
              <Button 
                variant="outline"
                onClick={exportToExcel}
                disabled={!data.reportData || data.reportData.length === 0}
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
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
            Menampilkan {data.reportData?.length || 0} record absensi dari {startDate} hingga {endDate}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border max-h-96 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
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
                {data.reportData?.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell>{item.tanggal}</TableCell>
                    <TableCell className="font-medium">{item.pegawai.nama}</TableCell>
                    <TableCell>{item.pegawai.nip}</TableCell>
                    <TableCell>{item.pegawai.instansi.nama}</TableCell>
                    <TableCell>{formatTime(item.jamMasuk)}</TableCell>
                    <TableCell>{formatTime(item.jamPulang)}</TableCell>
                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}