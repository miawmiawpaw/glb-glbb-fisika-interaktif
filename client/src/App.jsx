import { Route, Routes } from 'react-router-dom'
import { RequireRole } from '@/auth/AuthContext.jsx'
import Layout from '@/layout/Layout.jsx'
import Beranda from '@/pages/Beranda.jsx'
import Materi from '@/pages/Materi.jsx'
import SimGlb from '@/pages/SimGlb.jsx'
import SimGlbb from '@/pages/SimGlbb.jsx'
import SimParabola from '@/pages/SimParabola.jsx'
import Contoh from '@/pages/Contoh.jsx'
import Kuis from '@/pages/Kuis.jsx'
import KuisAttempt from '@/pages/KuisAttempt.jsx'
import Progres from '@/pages/Progres.jsx'
import Guru from '@/pages/Guru.jsx'
import Admin from '@/pages/Admin.jsx'
import Login from '@/pages/Login.jsx'
import Daftar from '@/pages/Daftar.jsx'
import Verifikasi from '@/pages/Verifikasi.jsx'
import LupaSandi from '@/pages/LupaSandi.jsx'
import ResetSandi from '@/pages/ResetSandi.jsx'
import Privasi from '@/pages/Privasi.jsx'
import Syarat from '@/pages/Syarat.jsx'
import Panduan from '@/pages/Panduan.jsx'
import NotFound from '@/pages/NotFound.jsx'
import DesignPreview from '@/pages/DesignPreview.jsx'
import MockBeranda from '@/pages/design/MockBeranda.jsx'
import MockSimulasi from '@/pages/design/MockSimulasi.jsx'
import MockKuis from '@/pages/design/MockKuis.jsx'

const only = (roles, el) => <RequireRole roles={roles}>{el}</RequireRole>

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Beranda />} />
        <Route path="materi/:slug" element={<Materi />} />
        <Route path="simulasi/glb" element={<SimGlb />} />
        <Route path="simulasi/glbb" element={<SimGlbb />} />
        <Route path="simulasi/parabola" element={<SimParabola />} />
        <Route path="contoh/:slug" element={<Contoh />} />
        <Route path="kuis" element={only(['siswa'], <Kuis />)} />
        <Route path="kuis/:attemptId" element={<KuisAttempt />} />
        <Route path="progres" element={only(['siswa'], <Progres />)} />
        <Route path="guru/*" element={only(['guru'], <Guru />)} />
        <Route path="admin/*" element={only(['admin'], <Admin />)} />
        <Route path="login" element={<Login />} />
        <Route path="daftar" element={<Daftar />} />
        <Route path="verifikasi" element={<Verifikasi />} />
        <Route path="lupa-sandi" element={<LupaSandi />} />
        <Route path="reset-sandi" element={<ResetSandi />} />
        <Route path="privasi" element={<Privasi />} />
        <Route path="syarat" element={<Syarat />} />
        <Route path="panduan" element={<Panduan />} />
        {import.meta.env.DEV && (
          <>
            <Route path="_design" element={<DesignPreview />} />
            <Route path="_design/beranda" element={<MockBeranda />} />
            <Route path="_design/simulasi" element={<MockSimulasi />} />
            <Route path="_design/kuis" element={<MockKuis />} />
          </>
        )}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
