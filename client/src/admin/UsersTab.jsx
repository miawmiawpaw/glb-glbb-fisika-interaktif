import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { api } from '@/api.js'
import { useAuth } from '@/auth/AuthContext.jsx'
import { Field } from '@/auth/AuthShell.jsx'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Status } from '@/content/shared.jsx'
import { ErrorAlert, useAction, useList } from '@/guru/ui.jsx'

const roles = [['siswa', 'Siswa'], ['guru', 'Guru'], ['admin', 'Admin']]
const roleLabel = Object.fromEntries(roles)
const empty = { name: '', email: '', password: '' }

function NewTeacher({ onCreated, onClose }) {
  const [form, setForm] = useState(empty)
  const { error, busy, run, fields } = useAction()
  const bind = (name) => ({ name, value: form[name], error: fields[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) })
  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      await api('/admin/users', { method: 'POST', body: form })
      onCreated()
    })
  }
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Buat akun guru</DialogTitle>
          <DialogDescription>Akun langsung terverifikasi. Sampaikan email dan kata sandinya kepada guru yang bersangkutan.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field label="Nama" autoComplete="off" maxLength={100} {...bind('name')} />
          <Field label="Email" type="email" autoComplete="off" maxLength={190} {...bind('email')} />
          <Field label="Kata sandi (minimal 8 karakter)" type="password" autoComplete="new-password" {...bind('password')} />
          {!Object.keys(fields).length && <ErrorAlert error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={busy}>Buat akun</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Confirm({ title, text, action, destructive, body, id, onDone, onClose }) {
  const { error, busy, run } = useAction()
  const go = () => run(async () => {
    await api(`/admin/users/${id}`, { method: 'PATCH', body })
    onDone()
  })
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        <ErrorAlert error={error} />
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onClose}>Batal</Button>
          <Button variant={destructive ? 'destructive' : 'default'} disabled={busy} onClick={go}>{action}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function UsersTab() {
  const me = useAuth().user
  const [input, setInput] = useState('')
  const [q, setQ] = useState('')
  const [{ data, error: loadError }, reload] = useList(q ? `/admin/users?q=${encodeURIComponent(q)}` : '/admin/users')
  const [creating, setCreating] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const { error, busy, run } = useAction()
  const done = () => {
    setCreating(false)
    setConfirm(null)
    reload()
  }
  const changeRole = (u, role) => setConfirm({
    id: u.id, body: { role }, action: 'Ubah peran', title: `Ubah peran ${u.name}?`,
    text: `Peran ${u.email} berubah dari ${roleLabel[u.role]} menjadi ${roleLabel[role]}. Hak aksesnya langsung berubah.`,
  })
  const toggle = (u) => u.isActive
    ? setConfirm({ id: u.id, body: { isActive: false }, destructive: true, action: 'Nonaktifkan', title: `Nonaktifkan akun ${u.name}?`, text: `${u.email} tidak akan bisa masuk sampai akunnya diaktifkan kembali.` })
    : run(async () => {
        await api(`/admin/users/${u.id}`, { method: 'PATCH', body: { isActive: true } })
        reload()
      })
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form role="search" className="flex min-w-0 gap-2 sm:w-96" onSubmit={(e) => { e.preventDefault(); setQ(input.trim()); reload() }}>
          <Input type="search" aria-label="Cari nama atau email" placeholder="Cari nama atau email" value={input} onChange={(e) => setInput(e.target.value)} />
          <Button type="submit" variant="outline"><Search data-icon="inline-start" /> Cari</Button>
        </form>
        <Button onClick={() => setCreating(true)}><Plus data-icon="inline-start" /> Buat akun guru</Button>
      </div>
      <ErrorAlert error={error} />
      {!data || loadError ? <Status error={loadError} /> : !data.length ? (
        <p className="text-sm text-muted-foreground">{q ? `Tidak ada pengguna yang cocok dengan "${q}".` : 'Belum ada pengguna.'}</p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pengguna</TableHead>
                <TableHead>Peran</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <span className="block font-medium">{u.name}{u.id === me?.id && ' (kamu)'}</span>
                    <span className="text-xs text-muted-foreground">{u.email}{!u.isVerified && ' · belum verifikasi'}</span>
                  </TableCell>
                  <TableCell>
                    <Select value={u.role} disabled={u.id === me?.id} onValueChange={(role) => changeRole(u, role)}>
                      <SelectTrigger className="w-28" aria-label={`Peran ${u.name}`}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {roles.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell><Badge variant={u.isActive ? 'default' : 'outline'}>{u.isActive ? 'Aktif' : 'Nonaktif'}</Badge></TableCell>
                  <TableCell className="text-right">
                    {u.id === me?.id
                      ? <span className="text-xs text-muted-foreground">Akunmu sendiri</span>
                      : <Button variant="outline" disabled={busy} aria-label={`${u.isActive ? 'Nonaktifkan' : 'Aktifkan'} ${u.name}`} onClick={() => toggle(u)}>{u.isActive ? 'Nonaktifkan' : 'Aktifkan'}</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {data.length >= 100 && <p className="text-xs text-muted-foreground">Menampilkan 100 akun terbaru. Gunakan pencarian untuk menemukan akun lain.</p>}
        </>
      )}
      {creating && <NewTeacher onCreated={() => { setInput(''); setQ(''); done() }} onClose={() => setCreating(false)} />}
      {confirm && <Confirm {...confirm} onDone={done} onClose={() => setConfirm(null)} />}
    </div>
  )
}
