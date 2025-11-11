'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Calendar, Download, Search, RefreshCw, FileText, Check, X, ChevronLeft, ChevronRight } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import HolidayManager from './HolidayManager'

interface MonthlyAttendanceData {
  format: 'monthly'
  dates: string[]
  allDates: string[]
  attendanceMatrix: Array<{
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
  holidays: Array<{
    id: string
    tanggal: string
    nama: string
    tipe: 'nasional' | 'manual'
    keterangan?: string
  }>
  holidayDates: string[]
  instansiList: Array<{
    id: string
    nama: string
    kode: string
  }>
  summary: {
    totalHadir: number
    totalAlpha: number
    totalDays: number
    totalPegawai: number
  }
  totalRecords: number
}

interface MonthlyAttendanceTableProps {
  data: MonthlyAttendanceData
  onRefresh: () => void
  loading: boolean
}

export default function MonthlyAttendanceTable({ data, onRefresh, loading }: MonthlyAttendanceTableProps) {
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(25)
  const [showHolidayManager, setShowHolidayManager] = useState(false)

  // Calculate pagination
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = startIndex + pageSize
  const paginatedData = data.attendanceMatrix.slice(startIndex, endIndex)
  const totalPages = Math.ceil(data.attendanceMatrix.length / pageSize)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.getDate().toString()
  }

  const getDayName = (dateString: string) => {
    const date = new Date(dateString)
    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
    return days[date.getDay()]
  }

  const isHoliday = (dateString: string) => {
    return data.holidayDates.includes(dateString)
  }

  const getHolidayInfo = (dateString: string) => {
    return data.holidays.find(h => h.tanggal === dateString)
  }

  const formatTime = (date: Date | null) => {
    if (!date) return '-'
    return new Date(date).toLocaleTimeString('id-ID', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }

  const getAttendanceCell = (attendance: any, dateString: string) => {
    // If it's a holiday, show a special icon
    if (isHoliday(dateString)) {
      const holiday = getHolidayInfo(dateString)
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex flex-col items-center cursor-help">
              <span className="text-xs text-purple-600 font-bold">LIBUR</span>
              {holiday && (
                <span className="text-xs text-purple-500 truncate max-w-[30px]">
                  {holiday.tipe === 'nasional' ? 'N' : 'M'}
                </span>
              )}
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-xs space-y-1">
              <p className="font-semibold">{holiday?.nama || 'Hari Libur'}</p>
              <p className="text-gray-500">
                {holiday?.tipe === 'nasional' ? 'Libur Nasional' : 'Libur Manual'}
              </p>
            </div>
          </TooltipContent>
        </Tooltip>
      )
    }
    
    const hasAttendance = attendance.checkIn || attendance.checkOut
    
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex justify-center cursor-help">
            {attendance.status === 'hadir' ? (
              <Check className="h-4 w-4 text-green-600" />
            ) : (
              <X className="h-4 w-4 text-red-600" />
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <div className="text-xs space-y-1">
            {hasAttendance ? (
              <>
                {attendance.checkIn && (
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">Masuk:</span>
                    <span>{formatTime(attendance.checkIn)}</span>
                  </div>
                )}
                {attendance.checkOut && (
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">Pulang:</span>
                    <span>{formatTime(attendance.checkOut)}</span>
                  </div>
                )}
                {!attendance.checkOut && attendance.checkIn && (
                  <p className="text-yellow-500 italic">Belum pulang</p>
                )}
              </>
            ) : (
              <p className="text-gray-500 italic">Tidak ada absensi</p>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    )
  }

  const getDateHeaderClass = (dateString: string) => {
    if (isHoliday(dateString)) {
      return 'bg-purple-50 text-purple-700 border-purple-200'
    }
    return 'bg-gray-50'
  }

  const getDateCellClass = (dateString: string) => {
    if (isHoliday(dateString)) {
      return 'bg-purple-50 border-purple-200'
    }
    return 'bg-white'
  }

  const exportToCSV = () => {
    // Create CSV content
    const headers = ['Nama', 'NIP', ...data.dates.map(date => {
      const d = new Date(date)
      return `${d.getDate()}/${d.getMonth() + 1}`
    })]

    const rows = data.attendanceMatrix.map(row => [
      row.pegawai.nama,
      row.pegawai.nip,
      ...data.dates.map(date => {
        const attendance = row.attendance[date]
        return attendance.status === 'hadir' ? 'V' : 'X'
      })
    ])

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n')

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `laporan-kehadiran-bulanan-${data.dates[0]}-${data.dates[data.dates.length - 1]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleHolidayChange = () => {
    onRefresh() // Refresh the main data when holidays change
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
      {/* Holiday Manager */}
      <HolidayManager
        startDate={data.dates[0]}
        endDate={data.dates[data.dates.length - 1]}
        onHolidayChange={handleHolidayChange}
      />
      {/* Summary Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Pegawai</p>
                <p className="text-2xl font-bold">{data.summary.totalPegawai}</p>
              </div>
              <FileText className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Hadir</p>
                <p className="text-2xl font-bold text-green-600">{data.summary.totalHadir}</p>
                <p className="text-xs text-green-600">
                  {data.summary.totalDays > 0 && data.summary.totalPegawai > 0 
                    ? `${((data.summary.totalHadir / (data.summary.totalDays * data.summary.totalPegawai)) * 100).toFixed(1)}%`
                    : '0%'
                  }
                </p>
              </div>
              <Check className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Alpha</p>
                <p className="text-2xl font-bold text-red-600">{data.summary.totalAlpha}</p>
                <p className="text-xs text-red-600">
                  {data.summary.totalDays > 0 && data.summary.totalPegawai > 0 
                    ? `${((data.summary.totalAlpha / (data.summary.totalDays * data.summary.totalPegawai)) * 100).toFixed(1)}%`
                    : '0%'
                  }
                </p>
              </div>
              <X className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Hari Kerja</p>
                <p className="text-2xl font-bold">{data.summary.totalDays}</p>
                <p className="text-xs text-gray-600">Tanpa Sabtu/Minggu</p>
              </div>
              <Calendar className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Attendance Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Tabel Kehadiran Bulanan
            </span>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={exportToCSV}
                disabled={data.attendanceMatrix.length === 0}
              >
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={onRefresh}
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
          </CardTitle>
          <CardDescription>
            Menampilkan kehadiran {data.attendanceMatrix.length} pegawai untuk {data.summary.totalDays} hari kerja
            {data.dates.length > 0 && ` dari ${new Date(data.dates[0]).toLocaleDateString('id-ID')} hingga ${new Date(data.dates[data.dates.length - 1]).toLocaleDateString('id-ID')}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-200 p-2 text-left font-medium text-sm">
                    No
                  </th>
                  <th className="border border-gray-200 p-2 text-left font-medium text-sm min-w-[200px]">
                    Nama
                  </th>
                  <th className="border border-gray-200 p-2 text-left font-medium text-sm min-w-[120px]">
                    NIP
                  </th>
                  {data.dates.map((date, index) => {
                    const holiday = getHolidayInfo(date)
                    return (
                      <th key={date} className={`border p-1 text-center font-medium text-xs min-w-[35px] ${getDateHeaderClass(date)}`}>
                        <div>{formatDate(date)}</div>
                        <div className="text-xs">{getDayName(date)}</div>
                        {holiday && (
                          <div className="text-xs text-purple-600 truncate" title={holiday.nama}>
                            {holiday.tipe === 'nasional' ? '🇮🇩' : '📅'}
                          </div>
                        )}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((row, rowIndex) => (
                  <tr key={row.pegawai.id} className="hover:bg-gray-50">
                    <td className="border border-gray-200 p-2 text-sm">
                      {startIndex + rowIndex + 1}
                    </td>
                    <td className="border border-gray-200 p-2 text-sm font-medium">
                      {row.pegawai.nama}
                    </td>
                    <td className="border border-gray-200 p-2 text-sm">
                      {row.pegawai.nip}
                    </td>
                    {data.dates.map(date => {
                      const attendance = row.attendance[date]
                      return (
                        <td 
                          key={date} 
                          className={`border p-1 text-center ${getDateCellClass(date)}`}
                        >
                          {getAttendanceCell(attendance, date)}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-2 py-4">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <span>Menampilkan {startIndex + 1} - {Math.min(endIndex, data.attendanceMatrix.length)} dari {data.attendanceMatrix.length} pegawai</span>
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
          )}

          {/* Legend */}
          <div className="mt-4 flex items-center justify-center gap-6 text-sm flex-wrap">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-600" />
              <span>Hadir</span>
            </div>
            <div className="flex items-center gap-2">
              <X className="h-4 w-4 text-red-600" />
              <span>Alpha</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-purple-50 border border-purple-200 rounded flex items-center justify-center">
                <span className="text-xs text-purple-600 font-bold">L</span>
              </div>
              <span>Libur</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs">🇮🇩</span>
              <span>Nasional</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs">📅</span>
              <span>Manual</span>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>
    </TooltipProvider>
  )
}