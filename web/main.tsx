import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './app.tsx'
import './styles.css'
import './carbon.scss'

addEventListener('vite:preloadError', (e) => {
  const last = Number(sessionStorage.getItem('reloaded') ?? 0)
  if (Date.now() - last > 30_000) { e.preventDefault(); sessionStorage.setItem('reloaded', String(Date.now())); location.reload() }
})

createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>)
