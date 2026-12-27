import { Component, Suspense, lazy, useEffect } from 'react'
import type { ReactNode } from 'react'
import { Route, Routes, useLocation, useNavigationType } from 'react-router'
import { Footer, Header } from './components/chrome.tsx'
import { Loading, Notice } from './components/states.tsx'
import Home from './pages/home.tsx'

const Year = lazy(() => import('./pages/year.tsx'))
const Day = lazy(() => import('./pages/day.tsx'))
const School = lazy(() => import('./pages/school.tsx'))
const Guide = lazy(() => import('./pages/guide.tsx'))

class Guard extends Component<{ children: ReactNode; at: string }, { broken: boolean }> {
  override state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  override componentDidUpdate(p: { at: string }) { if (p.at !== this.props.at && this.state.broken) this.setState({ broken: false }) }
  override render() { return this.state.broken ? <Notice title="Halaman ini gagal ditampilkan" body="Muat ulang halaman. Kalau masih gagal, buka kalender bulan ini." action={{ label: 'Muat ulang', run: () => location.reload() }} /> : this.props.children }
}
export function App() {
  const { pathname } = useLocation(), kind = useNavigationType()
  useEffect(() => { if (kind !== 'POP') scrollTo({ top: 0, behavior: 'instant' }) }, [pathname, kind])
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main id="isi" className="flex-1">
        <Guard at={pathname}><Suspense fallback={<Loading />}><Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tahun" element={<Year />} />
          <Route path="/tahun/:year" element={<Year />} />
          <Route path="/hari/:date" element={<Day />} />
          <Route path="/sekolah" element={<School />} />
          <Route path="/panduan" element={<Guide />} />
          <Route path="*" element={<Notice title="Halaman ini tidak ditemukan" body="Periksa alamatnya, atau buka kalender." action={{ label: 'Buka kalender', to: '/' }} />} />
        </Routes></Suspense></Guard>
      </main>
      <Footer />
    </div>
  )
}
