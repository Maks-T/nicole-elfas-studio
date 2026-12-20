import { createRoot } from 'react-dom/client'

import { App } from './App'
import './styles/app.css'

createRoot(document.getElementById('root')!).render(<App />)
if ('serviceWorker' in navigator)
    void navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {})
