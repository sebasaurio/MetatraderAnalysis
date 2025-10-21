import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import './index.css'
import App from './App.jsx'

// Mejora de logging en desarrollo: captura errores globales
if (import.meta.env.DEV) {
  const logError = (label, err) => {
    console.group(`%c${label}`, 'color:#fff;background:#c00;padding:2px 6px;border-radius:4px')
    console.error(err)
    if (err?.stack) console.log(err.stack)
    console.groupEnd()
  }
  window.addEventListener('error', (e) => {
    logError('Uncaught Error', e.error || e.message)
  })
  window.addEventListener('unhandledrejection', (e) => {
    logError('Unhandled Promise Rejection', e.reason)
  })
}



createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* ColorModeScript removed for Chakra v3; theme sets initial color mode */}
    <ChakraProvider value={defaultSystem}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ChakraProvider>
  </StrictMode>,
)
