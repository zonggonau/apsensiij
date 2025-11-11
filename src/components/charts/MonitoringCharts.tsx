'use client'

import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart as RePieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { BarChart3, PieChart, TrendingUp, Users, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react'
import FullscreenChart from './FullscreenChart'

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
  totalPegawai: number
  totalRecords: number
  stats: {
    selesai: number
    sedangBekerja: number
    belumAbsen: number
    absenTidakLengkap: number
    sudahAbsen: number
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
}

interface MonitoringChartsProps {
  data: MonitoringData
  selectedDate?: string
}

const COLORS = {
  'Selesai': '#10b981',
  'Sedang Bekerja': '#3b82f6', 
  'Belum Absen': '#6b7280',
  'Absen Tidak Lengkap': '#f59e0b'
}

const CHART_COLORS = ['#10b981', '#3b82f6', '#6b7280', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#f97316']

export default function MonitoringCharts({ data, selectedDate }: MonitoringChartsProps) {
  // Prepare data for status pie chart using stats from API
  const statusData = [
    { name: 'Selesai', value: data.stats.selesai, color: COLORS['Selesai'] },
    { name: 'Sedang Bekerja', value: data.stats.sedangBekerja, color: COLORS['Sedang Bekerja'] },
    { name: 'Belum Absen', value: data.stats.belumAbsen, color: COLORS['Belum Absen'] },
    { name: 'Absen Tidak Lengkap', value: data.stats.absenTidakLengkap, color: COLORS['Absen Tidak Lengkap'] }
  ].filter(item => item.value > 0)

  // Prepare data for instansi bar chart using instansiStats from API
  const instansiData = data.instansiStats.map(stat => ({
    name: stat.instansi.nama.length > 15 ? stat.instansi.nama.substring(0, 15) + '...' : stat.instansi.nama,
    fullName: stat.instansi.nama,
    total: stat.total,
    sudahAbsen: stat.sudahAbsen,
    belumAbsen: stat.belumAbsen,
    selesai: stat.selesai,
    sedangBekerja: stat.sedangBekerja
  })).sort((a, b) => b.sudahAbsen - a.sudahAbsen).slice(0, 10) // Top 10 instansi

  // Calculate percentages using stats from API
  const totalKaryawan = data.totalPegawai // FIXED: Use totalPegawai from API instead of summary.length
  const sudahAbsenCount = data.stats.sudahAbsen // FIXED: Use stats from API
  const belumAbsenCount = data.stats.belumAbsen // FIXED: Use stats from API
  const persentaseSudahAbsen = totalKaryawan > 0 ? ((sudahAbsenCount / totalKaryawan) * 100).toFixed(1) : '0'
  const persentaseBelumAbsen = totalKaryawan > 0 ? ((belumAbsenCount / totalKaryawan) * 100).toFixed(1) : '0'

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded-lg shadow-lg">
          <p className="font-medium">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  const CustomPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const RADIAN = Math.PI / 180
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    if (percent < 0.05) return null // Don't show label for very small slices

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        className="font-medium"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Pegawai</p>
                <p className="text-2xl font-bold">{totalKaryawan}</p>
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
                <p className="text-2xl font-bold text-green-600">{sudahAbsenCount}</p>
                <p className="text-xs text-green-600">{persentaseSudahAbsen}%</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Belum Absen</p>
                <p className="text-2xl font-bold text-gray-600">{belumAbsenCount}</p>
                <p className="text-xs text-gray-600">{persentaseBelumAbsen}%</p>
              </div>
              <XCircle className="h-8 w-8 text-gray-500" />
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
      </div>

      {/* Charts Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Status Pie Chart */}
        <FullscreenChart
          title="Distribusi Status Absensi"
          description={`Total ${totalKaryawan} pegawai${selectedDate ? ` pada ${new Date(selectedDate).toLocaleDateString('id-ID')}` : ' hari ini'}`}
          icon={<PieChart className="h-5 w-5 text-blue-500" />}
        >
          <ResponsiveContainer width="100%" height="100%">
            <RePieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={CustomPieLabel}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </RePieChart>
          </ResponsiveContainer>
        </FullscreenChart>

        {/* Instansi Bar Chart */}
        <FullscreenChart
          title="Top 10 Instansi - Kehadiran Pegawai"
          description="Peringkat instansi berdasarkan jumlah pegawai yang sudah absen"
          icon={<BarChart3 className="h-5 w-5 text-green-500" />}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={instansiData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="name" 
                angle={-45}
                textAnchor="end"
                height={80}
                interval={0}
                tick={{ fontSize: 10 }}
              />
              <YAxis />
              <Tooltip 
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload
                    return (
                      <div className="bg-white p-3 border rounded-lg shadow-lg">
                        <p className="font-medium">{data.fullName}</p>
                        <p className="text-sm">Total: {data.total}</p>
                        <p className="text-sm text-green-600">Sudah Absen: {data.sudahAbsen}</p>
                        <p className="text-sm text-red-600">Belum Absen: {data.belumAbsen}</p>
                      </div>
                    )
                  }
                  return null
                }}
              />
              <Legend />
              <Bar dataKey="sudahAbsen" stackId="a" fill="#10b981" name="Sudah Absen" />
              <Bar dataKey="belumAbsen" stackId="a" fill="#ef4444" name="Belum Absen" />
            </BarChart>
          </ResponsiveContainer>
        </FullscreenChart>
      </div>

      {/* Detailed Status Chart */}
      <FullscreenChart
        title="Detail Status per Instansi"
        description="Breakdown status absensi untuk setiap instansi"
        icon={<TrendingUp className="h-5 w-5 text-purple-500" />}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={instansiData} 
            margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
            layout="horizontal"
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis 
              dataKey="name" 
              type="category"
              width={100}
              tick={{ fontSize: 10 }}
            />
            <Tooltip 
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload
                  return (
                    <div className="bg-white p-3 border rounded-lg shadow-lg">
                      <p className="font-medium">{data.fullName}</p>
                      <p className="text-sm text-green-600">Selesai: {data.selesai}</p>
                      <p className="text-sm text-blue-600">Sedang Bekerja: {data.sedangBekerja}</p>
                      <p className="text-sm text-red-600">Belum Absen: {data.belumAbsen}</p>
                    </div>
                  )
                }
                return null
              }}
            />
            <Legend />
            <Bar dataKey="selesai" fill="#10b981" name="Selesai" />
            <Bar dataKey="sedangBekerja" fill="#3b82f6" name="Sedang Bekerja" />
            <Bar dataKey="belumAbsen" fill="#ef4444" name="Belum Absen" />
          </BarChart>
        </ResponsiveContainer>
      </FullscreenChart>
    </div>
  )
}