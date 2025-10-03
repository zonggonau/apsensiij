'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Calendar, Search, RefreshCw, Users, Clock, CheckCircle, XCircle, AlertCircle, ChevronLeft, ChevronRight, BarChart3, Table as TableIcon } from 'lucide-react'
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

  const fetchMonitoringData = async (resetPage = false) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedInstansi !== 'all') params.append('instansiId', selectedInstansi)
      if (selectedDate) params.append('tanggal', selectedDate)
      if (selectedStatus !== 'all') params.append('status', selectedStatus)
      
      const pageToUse = resetPage ? 1 : currentPage
      params.append('page', pageToUse.toString())
      params.append('limit', pageSize.toString())

      const response = await fetch(`/api/monitoring?${params}`)
      if (response.ok) {
        const result = await response.json()
        setData(result)
        if (resetPage) {
          setCurrentPage(1)
        }
      }
    } catch (error) {
      console.error('Error fetching monitoring data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Reset page when filters change
  useEffect(() => {
    fetchMonitoringData(true)
  }, [selectedInstansi, selectedDate, selectedStatus])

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
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Filter Monitoring
          </CardTitle>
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
                onClick={fetchMonitoringData} 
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
              {selectedInstansi === 'all' ? 'Semua Instansi' : data.instansiList.find(i => i.id === selectedInstansi)?.nama || 'Instansi Tidak Diketahui'} • {data.totalPegawai} pegawai • {data.summary.filter(s => s.status !== 'Belum Absen').length} sudah absen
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
          <div className="grid md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Pegawai</p>
                    <p className="text-2xl font-bold">{data.totalPegawai}</p>
                  </div>
                  <Users className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Sudah Absen</p>
                    <p className="text-2xl font-bold text-green-600">
                      {data.summary.filter(s => s.status !== 'Belum Absen').length}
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
                      {data.summary.filter(s => s.status === 'Sedang Bekerja').length}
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
                      {data.summary.filter(s => s.status === 'Belum Absen').length}
                    </p>
                  </div>
                  <XCircle className="h-8 w-8 text-gray-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Monitoring Table */}
          <Card>
            <CardHeader>
              <CardTitle>Detail Monitoring Absensi</CardTitle>
              <CardDescription>
                {selectedInstansi === 'all' ? 'Semua Instansi' : data.instansiList.find(i => i.id === selectedInstansi)?.nama || 'Instansi Tidak Diketahui'} • Total {data.totalRecords} pegawai
                {selectedDate && ` pada tanggal ${new Date(selectedDate).toLocaleDateString('id-ID')}`}
                {!selectedDate && ' (semua tanggal)'}
                {selectedStatus !== 'all' && ` • Status: ${selectedStatus.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}`}
                {data.totalPages > 1 && ` - Halaman ${data.currentPage} dari ${data.totalPages}`}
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