import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { h1 } from '@/content/shared.jsx'

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className={h1}>Halaman tidak ditemukan</h1>
        <p className="mt-2 leading-relaxed text-muted-foreground">Alamatnya mungkin salah ketik, atau halamannya sudah dipindahkan.</p>
      </div>
      <Button asChild><Link to="/">Kembali ke Beranda</Link></Button>
    </section>
  )
}
