import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { installWebApi } from './lib/webApi'

// Desktop gets window.api from Electron's preload; the Android app has none.
if (!window.api) installWebApi()

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
