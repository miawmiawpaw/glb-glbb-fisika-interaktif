import { api } from '@/api.js'

const read = (key) => {
  try {
    const v = JSON.parse(localStorage.getItem(key))
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

// Isi cadangan yang berbeda dari jawaban yang dinilai server.
export function unsentAnswers(id, results) {
  const saved = new Map(results.map((r) => [String(r.questionId), r.answer ?? '']))
  return Object.fromEntries(Object.entries(read(`attempt:${id}`)).filter(([k, v]) => saved.has(k) && saved.get(k) !== v))
}

// Jawaban yang belum diterima server hidup di localStorage[attempt:<id>] sampai PUT berhasil.
export function createSaver(id) {
  const key = `attempt:${id}`
  let pending = read(key)
  let chain = Promise.resolve()
  const persist = () => {
    if (Object.keys(pending).length) localStorage.setItem(key, JSON.stringify(pending))
    else localStorage.removeItem(key)
  }
  return {
    pending: () => pending,
    set(qid, value) {
      pending = { ...pending, [qid]: value }
      persist()
    },
    // Berantai: dua PUT tidak pernah jalan bersamaan, jadi nilai lama tidak menimpa yang baru.
    flush() {
      const run = chain.then(async () => {
        const sent = pending
        if (!Object.keys(sent).length) return false
        await api(`/attempts/${id}/answers`, { method: 'PUT', body: { answers: sent } })
        pending = Object.fromEntries(Object.entries(pending).filter(([k, v]) => sent[k] !== v))
        persist()
        return true
      })
      chain = run.catch(() => {})
      return run
    },
  }
}
