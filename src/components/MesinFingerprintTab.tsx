'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { 
  Fingerprint, 
  Plus, 
  Edit, 
  Trash2, 
  Copy, 
  CheckCircle, 
  XCircle, 
  Server,
  MapPin,
  Globe,
  Shield
} from 'lucide-react'
import { toast } from 'sonner'

interface MesinFingerprint {
  id: string
  nama: string
  sn: string
  password: string
  lokasi: string | null
  url: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export default function MesinFingerprintTab() {
  const [mesinList, setMesinList] = useState<MesinFingerprint[]>([])
  const [loading, setLoading] = useState(false)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [selectedMesin, setSelectedMesin] = useState<MesinFingerprint | null>(null)
  const [formData, setFormData] = useState({
    nama: '',
    sn: '',
    password: '',
    lokasi: '',
    url: '',
    isActive: true
  })

  const fetchMesinList = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/mesin')
      if (response.ok) {
        const data = await response.json()
        setMesinList(data)
      }
    } catch (error) {
      console.error('Error fetching mesin list:', error)
      toast.error('❌ Gagal mengambil data mesin')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMesinList()
  }, [])

  const handleAddMesin = async () => {
    if (!formData.nama || !formData.sn || !formData.password) {
      toast.error('❌ Nama, SN, dan password wajib diisi')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/mesin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (response.ok) {
        toast.success('✅ Mesin fingerprint berhasil ditambahkan')
        setShowAddDialog(false)
        setFormData({
          nama: '',
          sn: '',
          password: '',
          lokasi: '',
          url: '',
          isActive: true
        })
        fetchMesinList()
      } else {
        toast.error(`❌ ${result.message}`)
      }
    } catch (error) {
      console.error('Error adding mesin:', error)
      toast.error('❌ Terjadi kesalahan saat menambah mesin')
    } finally {
      setLoading(false)
    }
  }

  const handleEditMesin = async () => {
    if (!selectedMesin || !formData.nama || !formData.sn || !formData.password) {
      toast.error('❌ Nama, SN, dan password wajib diisi')
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`/api/mesin/${selectedMesin.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (response.ok) {
        toast.success('✅ Mesin fingerprint berhasil diperbarui')
        setShowEditDialog(false)
        setSelectedMesin(null)
        setFormData({
          nama: '',
          sn: '',
          password: '',
          lokasi: '',
          url: '',
          isActive: true
        })
        fetchMesinList()
      } else {
        toast.error(`❌ ${result.message}`)
      }
    } catch (error) {
      console.error('Error updating mesin:', error)
      toast.error('❌ Terjadi kesalahan saat memperbarui mesin')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteMesin = async (mesin: MesinFingerprint) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus mesin "${mesin.nama}"?`)) {
      return
    }

    try {
      const response = await fetch(`/api/mesin/${mesin.id}`, {
        method: 'DELETE',
      })

      const result = await response.json()

      if (response.ok) {
        toast.success('✅ Mesin fingerprint berhasil dihapus')
        fetchMesinList()
      } else {
        toast.error(`❌ ${result.message}`)
      }
    } catch (error) {
      console.error('Error deleting mesin:', error)
      toast.error('❌ Terjadi kesalahan saat menghapus mesin')
    }
  }

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`✅ ${type} berhasil disalin`)
    } catch (error) {
      toast.error(`❌ Gagal menyalin ${type}`)
    }
  }

  const openEditDialog = (mesin: MesinFingerprint) => {
    setSelectedMesin(mesin)
    setFormData({
      nama: mesin.nama,
      sn: mesin.sn,
      password: mesin.password,
      lokasi: mesin.lokasi || '',
      url: mesin.url || '',
      isActive: mesin.isActive
    })
    setShowEditDialog(true)
  }

  const getStatusBadge = (isActive: boolean) => {
    return (
      <Badge className={isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
        <span className="flex items-center gap-1">
          {isActive ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
          {isActive ? 'Aktif' : 'Non-Aktif'}
        </span>
      </Badge>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Fingerprint className="h-5 w-5" />
                Manajemen Mesin Fingerprint
              </CardTitle>
              <CardDescription>
                Kelola mesin fingerprint untuk sistem absensi
              </CardDescription>
            </div>
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Tambah Mesin
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Tambah Mesin Fingerprint</DialogTitle>
                  <DialogDescription>
                    Tambahkan mesin fingerprint baru ke sistem
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="nama">Nama Mesin *</Label>
                    <Input
                      id="nama"
                      value={formData.nama}
                      onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                      placeholder="Contoh: Mesin Utama Kantor"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sn">Serial Number (SN) *</Label>
                    <Input
                      id="sn"
                      value={formData.sn}
                      onChange={(e) => setFormData({ ...formData, sn: e.target.value })}
                      placeholder="Contoh: ABC123456789"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password *</Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Password mesin"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lokasi">Lokasi</Label>
                    <Input
                      id="lokasi"
                      value={formData.lokasi}
                      onChange={(e) => setFormData({ ...formData, lokasi: e.target.value })}
                      placeholder="Contoh: Lantai 1, Ruang Utama"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="url">URL Cloud</Label>
                    <Input
                      id="url"
                      value={formData.url}
                      onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                      placeholder="https://mesin-fingerprint.example.com"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                    Batal
                  </Button>
                  <Button onClick={handleAddMesin} disabled={loading}>
                    {loading ? 'Menyimpan...' : 'Simpan'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
      </Card>

      {/* Mesin List */}
      <Card>
        <CardHeader>
          <CardTitle>Daftar Mesin Fingerprint</CardTitle>
          <CardDescription>
            Total {mesinList.length} mesin fingerprint terdaftar
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2">Memuat data...</span>
            </div>
          ) : mesinList.length === 0 ? (
            <div className="text-center py-8">
              <Fingerprint className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Belum ada mesin fingerprint terdaftar</p>
              <p className="text-sm text-gray-400">Tambahkan mesin fingerprint untuk memulai</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Mesin</TableHead>
                    <TableHead>Serial Number</TableHead>
                    <TableHead>Password</TableHead>
                    <TableHead>Lokasi</TableHead>
                    <TableHead>Cloud Server</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mesinList.map((mesin) => (
                    <TableRow key={mesin.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Fingerprint className="h-4 w-4 text-blue-600" />
                          {mesin.nama}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                            {mesin.sn}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(mesin.sn, 'SN')}
                            className="h-6 w-6 p-0"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                            {'*'.repeat(mesin.password.length)}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(mesin.password, 'Password')}
                            className="h-6 w-6 p-0"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        {mesin.lokasi ? (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-gray-400" />
                            <span className="text-sm">{mesin.lokasi}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {mesin.url ? (
                          <div className="flex items-center gap-1">
                            <Globe className="h-3 w-3 text-gray-400" />
                            <a
                              href={mesin.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs bg-gray-100 px-1 py-0.5 rounded max-w-32 truncate hover:bg-gray-200 hover:text-blue-600 transition-colors cursor-pointer underline"
                              title={`Klik untuk membuka ${mesin.url} di tab baru`}
                            >
                              {mesin.url}
                            </a>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(mesin.isActive)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(mesin)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteMesin(mesin)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Mesin Fingerprint</DialogTitle>
            <DialogDescription>
              Perbarui informasi mesin fingerprint
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-nama">Nama Mesin *</Label>
              <Input
                id="edit-nama"
                value={formData.nama}
                onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                placeholder="Contoh: Mesin Utama Kantor"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-sn">Serial Number (SN) *</Label>
              <Input
                id="edit-sn"
                value={formData.sn}
                onChange={(e) => setFormData({ ...formData, sn: e.target.value })}
                placeholder="Contoh: ABC123456789"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-password">Password *</Label>
              <Input
                id="edit-password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Password mesin"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-lokasi">Lokasi</Label>
              <Input
                id="edit-lokasi"
                value={formData.lokasi}
                onChange={(e) => setFormData({ ...formData, lokasi: e.target.value })}
                placeholder="Contoh: Lantai 1, Ruang Utama"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-url">URL Cloud</Label>
              <Input
                id="edit-url"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="https://mesin-fingerprint.example.com"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="edit-isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
              />
              <Label htmlFor="edit-isActive">Mesin Aktif</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Batal
            </Button>
            <Button onClick={handleEditMesin} disabled={loading}>
              {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}