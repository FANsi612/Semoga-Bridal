import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { BridalProvider } from './context/BridalContext'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BridalProvider>
      <App />
    </BridalProvider>
  </React.StrictMode>,
)
