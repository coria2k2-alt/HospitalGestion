import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import { AuthProvider } from './context/AuthProvider.jsx'
import { PerfilProvider } from './context/PerfilProvider.jsx'
import './styles/variables.css'
import './styles/global.css'
import './styles/auth.css'
import './styles/login-motion.css'
import './styles/layout.css'
import './styles/header.css'
import './styles/admin.css'
import './styles/perfil.css'
import './styles/atenciones.css'
import './styles/home.css'
import './styles/paciente-motion.css'
import './styles/especialidades.css'
import './styles/turnos.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PerfilProvider>
          <App />
        </PerfilProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
