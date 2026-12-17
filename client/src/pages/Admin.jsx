import { useSearchParams } from 'react-router-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { eyebrow, h1 } from '@/content/shared.jsx'
import LogTab from '@/admin/LogTab.jsx'
import UsersTab from '@/admin/UsersTab.jsx'

const tabs = [['pengguna', 'Pengguna', UsersTab], ['log', 'Log aktivitas', LogTab]]

export default function Admin() {
  const [query, setQuery] = useSearchParams()
  const tab = tabs.find(([id]) => id === query.get('tab'))?.[0] ?? 'pengguna'
  return (
    <div className="space-y-6">
      <div>
        <p className={eyebrow}>Admin · Lab Gerak</p>
        <h1 className={h1}>Dasbor Admin</h1>
      </div>
      <Tabs value={tab} onValueChange={(t) => setQuery({ tab: t }, { replace: true })} className="gap-6">
        <TabsList className="w-full max-w-sm">
          {tabs.map(([id, label]) => <TabsTrigger key={id} value={id} className="min-w-0 px-1">{label}</TabsTrigger>)}
        </TabsList>
        {tabs.map(([id, , Panel]) => <TabsContent key={id} value={id}><Panel /></TabsContent>)}
      </Tabs>
    </div>
  )
}
