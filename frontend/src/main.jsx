import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import { AuthProvider } from './context/AuthProvider.jsx'
import { PerfilProvider } from './context/PerfilProvider.jsx'
import { ThemeProvider } from './context/ThemeProvider.jsx'
import './styles/variables.css'
import './styles/global.css'
import './styles/theme.css'
import './styles/auth.css'
import './styles/login-motion.css'
import './styles/layout.css'
import './styles/header.css'
import './styles/admin.css'
import './styles/perfil.css'
import './styles/atenciones.css'
import './styles/home.css'
import './styles/carousel.css'
import './styles/motion-details.css'
import './styles/paciente-motion.css'
import './styles/especialidades.css'
import './styles/turnos.css'
import './styles/agenda.css'
import './styles/home-motion.css'
import './styles/historia.css'
import './styles/recetas.css'
import './styles/widgets.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <PerfilProvider>
            <App />
          </PerfilProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)
