export default function Placeholder({ title, children }) {
  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 text-muted-foreground">{children ?? 'Halaman ini sedang disiapkan.'}</p>
    </section>
  )
}
