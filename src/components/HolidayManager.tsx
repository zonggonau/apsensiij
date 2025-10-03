'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { CalendarPlus, Trash2, RefreshCw, Calendar, AlertCircle, CheckCircle } from 'lucide-react'
import { toast } from 'sonner'

interface Holiday {
  id: string
  tanggal: string
  nama: string
  tipe: 'nasional' | 'manual'
  keterangan?: string
  isActive: boolean
}

interface HolidayManagerProps {
  startDate: string
  endDate: string
  onHolidayChange?: () => void
}

export default function HolidayManager({ startDate, endDate, onHolidayChange }: HolidayManagerProps) {
  const [holidays, setHolidays] = useState<Holiday[]>([])
  const [loading, setLoading] = useState(false)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [newHoliday, setNewHoliday] = useState({
    tanggal: '',
    nama: '',
    keterangan: ''
  })
  const [syncingYear, setSyncingYear] = useState<number | null>(null)

  const fetchHolidays = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('startDate', startDate)
      params.append('endDate', endDate)
      
      const response = await fetch(`/api/holidays?${params}`)
      if (response.ok) {
        const data = await response.json()
        setHolidays(data.holidays || [])
      }
    } catch (error) {
      console.error('Error fetching holidays:', error)
      toast.error('❌ Gagal mengambil data hari libur')
    } finally {
      setLoading(false)
    }
  }

  const syncNationalHolidays = async (year: number) => {
    setSyncingYear(year)
    try {
      const response = await fetch(`/api/holidays?year=${year}`)
      if (response.ok) {
        const data = await response.json()
        setHolidays(data.holidays || [])
        toast.success(`✅ Hari libur nasional tahun ${year} berhasil disinkronkan`)
        onHolidayChange?.()
      }
    } catch (error) {
      console.error('Error syncing holidays:', error)
      toast.error('❌ Gagal sinkronisasi hari libur nasional')
    } finally {
      setSyncingYear(null)
    }
  }

  const addManualHoliday = async () => {
    if (!newHoliday.tanggal || !newHoliday.nama) {
      toast.error('❌ Tanggal dan nama hari libur harus diisi')
      return
    }

    try {
      const response = await fetch('/api/holidays', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newHoliday),
      })

      if (response.ok) {
        const result = await response.json()
        toast.success(`✅ ${result.message}`)
        setNewHoliday({ tanggal: '', nama: '', keterangan: '' })
        setShowAddDialog(false)
        fetchHolidays()
        onHolidayChange?.()
      } else {
        const error = await response.json()
        toast.error(`❌ ${error.message}`)
      }
    } catch (error) {
      console.error('Error adding holiday:', error)
      toast.error('❌ Gagal menambah hari libur')
    }
  }

  const deleteHoliday = async (id: string, tipe: string) => {
    if (tipe === 'nasional') {
      toast.error('❌ Hari libur nasional tidak dapat dihapus')
      return
    }

    try {
      const response = await fetch(`/api/holidays?id=${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        const result = await response.json()
        toast.success(`✅ ${result.message}`)
        fetchHolidays()
        onHolidayChange?.()
      } else {
        const error = await response.json()
        toast.error(`❌ ${error.message}`)
      }
    } catch (error) {
      console.error('Error deleting holiday:', error)
      toast.error('❌ Gagal menghapus hari libur')
    }
  }

  useEffect(() => {
    if (startDate && endDate) {
      fetchHolidays()
    }
  }, [startDate, endDate])

  const currentYear = new Date().getFullYear()
  const startYear = new Date(startDate).getFullYear()
  const endYear = new Date(endDate).getFullYear()

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Manajemen Hari Libur
          </span>
          <div className="flex items-center gap-2">
            {/* Sync buttons for different years */}
            {startYear !== endYear ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => syncNationalHolidays(startYear)}
                  disabled={syncingYear === startYear}
                >
                  {syncingYear === startYear ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  Sync {startYear}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => syncNationalHolidays(endYear)}
                  disabled={syncingYear === endYear}
                >
                  {syncingYear === endYear ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  Sync {endYear}
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => syncNationalHolidays(startYear)}
                disabled={syncingYear === startYear}
              >
                {syncingYear === startYear ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Sync Hari Libur {startYear}
              </Button>
            )}
            
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <CalendarPlus className="h-4 w-4 mr-2" />
                  Tambah Libur
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Tambah Hari Libur Manual</DialogTitle>
                  <DialogDescription>
                    Tambah hari libur khusus yang tidak termasuk dalam kalender nasional
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="tanggal">Tanggal</Label>
                    <Input
                      id="tanggal"
                      type="date"
                      value={newHoliday.tanggal}
                      onChange={(e) => setNewHoliday({ ...newHoliday, tanggal: e.target.value })}
                      min={startDate}
                      max={endDate}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nama">Nama Hari Libur</Label>
                    <Input
                      id="nama"
                      placeholder="Contoh: Libur Cuti Bersama"
                      value={newHoliday.nama}
                      onChange={(e) => setNewHoliday({ ...newHoliday, nama: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="keterangan">Keterangan (Opsional)</Label>
                    <Input
                      id="keterangan"
                      placeholder="Keterangan tambahan"
                      value={newHoliday.keterangan}
                      onChange={(e) => setNewHoliday({ ...newHoliday, keterangan: e.target.value })}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                    Batal
                  </Button>
                  <Button onClick={addManualHoliday}>
                    Tambah Hari Libur
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardTitle>
        <CardDescription>
          Kelola hari libur nasional dan tambahkan hari libur manual untuk periode {startDate} - {endDate}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin mr-2" />
            <span>Memuat data hari libur...</span>
          </div>
        ) : holidays.length === 0 ? (
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Belum ada data hari libur</p>
            <p className="text-sm text-gray-500 mt-2">
              Klik "Sync Hari Libur" untuk mengambil data hari libur nasional
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {holidays.map((holiday) => (
              <div
                key={holiday.id}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    {holiday.tipe === 'nasional' ? (
                      <CheckCircle className="h-4 w-4 text-blue-500" />
                    ) : (
                      <CalendarPlus className="h-4 w-4 text-green-500" />
                    )}
                    <Badge variant={holiday.tipe === 'nasional' ? 'default' : 'secondary'}>
                      {holiday.tipe === 'nasional' ? 'Nasional' : 'Manual'}
                    </Badge>
                  </div>
                  <div>
                    <p className="font-medium">{holiday.nama}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(holiday.tanggal).toLocaleDateString('id-ID', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                      {holiday.keterangan && ` - ${holiday.keterangan}`}
                    </p>
                  </div>
                </div>
                {holiday.tipe === 'manual' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteHoliday(holiday.id, holiday.tipe)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}