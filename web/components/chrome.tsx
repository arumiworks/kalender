import { Header as Shell, HeaderContainer, HeaderMenuButton, HeaderMenuItem, HeaderName, HeaderNavigation, HeaderSideNavItems, SideNav, SideNavItems, SkipToContent } from '@carbon/react'
import { Link, useLocation } from 'react-router'

const LINKS = [['/', 'Bulan'], ['/tahun', 'Tahun'], ['/panduan', 'API']] as const
export function Header() {
  const { pathname, search } = useLocation()
  const wilayah = new URLSearchParams(search).get('wilayah')
  const href = (to: string) => (wilayah && (to === '/' || to === '/tahun') ? `${to}?wilayah=${wilayah}` : to)
  const here = (to: string) => (to === '/' ? pathname === '/' || pathname.startsWith('/hari/') : pathname.startsWith(to))
  return (
    <HeaderContainer render={({ isSideNavExpanded, onClickSideNavExpand }) => {
      const items = (close?: () => void) => LINKS.map(([to, name]) => <HeaderMenuItem key={to} as={Link} to={href(to)} isActive={here(to)} {...(close ? { onClick: close } : {})}>{name}</HeaderMenuItem>)
      return (
        <Shell aria-label="Kalender">
          <SkipToContent href="#isi">Langsung ke isi</SkipToContent>
          <HeaderMenuButton aria-label={isSideNavExpanded ? 'Tutup menu' : 'Buka menu'} onClick={onClickSideNavExpand} isActive={isSideNavExpanded} aria-expanded={isSideNavExpanded} />
          <HeaderName as={Link} to="/" prefix="">Kalender</HeaderName>
          <HeaderNavigation aria-label="Utama">{items()}</HeaderNavigation>
          <SideNav aria-label="Menu" expanded={isSideNavExpanded} isPersistent={false} onSideNavBlur={onClickSideNavExpand} onOverlayClick={onClickSideNavExpand}><SideNavItems><HeaderSideNavItems>{items(onClickSideNavExpand)}</HeaderSideNavItems></SideNavItems></SideNav>
        </Shell>
      )
    }} />
  )
}
export const Footer = () => (
  <footer className="bg-muted">
    <div className="cds--css-grid py-10">
      <p className="type-body cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-8 text-secondary">Kalender dibuat Arumi Works dengan lisensi MIT. Setiap hari Minggu dihitung hari libur.</p>
      <div className="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-8 max-lg:mt-6"><nav aria-label="Lainnya" className="flex flex-wrap gap-x-6 lg:justify-end"><a className="cds--link py-1" href="/llms.txt">Panduan agent</a><a className="cds--link py-1" href="https://github.com/arumiworks/kalender">Kode sumber</a></nav></div>
    </div>
  </footer>
)
