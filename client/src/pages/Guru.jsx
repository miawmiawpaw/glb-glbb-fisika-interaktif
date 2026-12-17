import { useSearchParams } from 'react-router-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { eyebrow, h1 } from '@/content/shared.jsx'
import KelasTab from '@/guru/KelasTab.jsx'
import KuisTab from '@/guru/KuisTab.jsx'
import MateriTab from '@/guru/MateriTab.jsx'
import SoalTab from '@/guru/SoalTab.jsx'
import { leaveOk } from '@/guru/ui.jsx'

const tabs = [['materi', 'Materi', MateriTab], ['soal', 'Bank soal', SoalTab], ['kuis', 'Kuis', KuisTab], ['kelas', 'Kelas', KelasTab]]

export default function Guru() {
  const [query, setQuery] = useSearchParams()
  const tab = tabs.find(([id]) => id === query.get('tab'))?.[0] ?? 'materi'
  return (
    <div className="space-y-6">
      <div>
        <p className={eyebrow}>Guru · Lab Gerak</p>
        <h1 className={h1}>Dasbor Guru</h1>
      </div>
      <Tabs value={tab} activationMode="manual" onValueChange={(t) => (!document.querySelector('form[data-dirty]') || leaveOk()) && setQuery({ tab: t }, { replace: true })} className="gap-6">
        <TabsList className="w-full max-w-lg">
          {tabs.map(([id, label]) => <TabsTrigger key={id} value={id} className="min-w-0 px-1">{label}</TabsTrigger>)}
        </TabsList>
        {tabs.map(([id, , Panel]) => <TabsContent key={id} value={id}><Panel /></TabsContent>)}
      </Tabs>
    </div>
  )
}
