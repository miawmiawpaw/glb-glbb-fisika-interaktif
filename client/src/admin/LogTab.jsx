import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Status } from '@/content/shared.jsx'
import { useList } from '@/guru/ui.jsx'

const labels = { login: 'Masuk', role_change: 'Ubah peran', content_delete: 'Hapus konten', account_deactivate: 'Nonaktifkan akun' }
const kinds = { user: 'Pengguna', class: 'Kelas', question: 'Soal', quiz: 'Kuis', material: 'Materi' }
const roleLabel = { siswa: 'Siswa', guru: 'Guru', admin: 'Admin' }
// "user:42 siswa->guru" -> "Pengguna #42: Siswa → Guru"; bentuk lain (email login) apa adanya.
function describe(target) {
  if (!target) return '–'
  const m = /^(\w+):(\d+)(?: (.+))?$/.exec(target)
  if (!m || !kinds[m[1]]) return target
  const detail = m[3]?.replace(/^(\w+)->(\w+)$/, (_, a, b) => `${roleLabel[a] ?? a} → ${roleLabel[b] ?? b}`)
  return `${kinds[m[1]]} #${m[2]}${detail ? `: ${detail}` : ''}`
}
const when = (iso) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

export default function LogTab() {
  const [{ data, error }] = useList('/admin/logs')
  if (!data) return <Status error={error} />
  if (!data.length) return <p className="text-sm text-muted-foreground">Belum ada aktivitas.</p>
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Waktu</TableHead>
          <TableHead>Pelaku</TableHead>
          <TableHead>Aktivitas</TableHead>
          <TableHead>Sasaran</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((l) => (
          <TableRow key={l.id}>
            <TableCell className="font-mono text-sm tabular-nums">{when(l.createdAt)}</TableCell>
            <TableCell>{l.user ? <><span className="block font-medium">{l.user.name}</span><span className="text-sm text-muted-foreground">{l.user.email}</span></> : <span className="text-muted-foreground">Akun terhapus</span>}</TableCell>
            <TableCell>{labels[l.action] ?? l.action}</TableCell>
            <TableCell>{describe(l.target)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
