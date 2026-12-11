import { useState } from 'react'
import { useAuth } from './context/AuthContext.js'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import RoleLanding from './pages/RoleLanding.jsx'

function AuthScreens() {
  const [view, setView] = useState('login')

  if (view === 'register') {
    return <Register onIrALogin={() => setView('login')} />
  }

  return <Login onIrARegistro={() => setView('register')} />
}

function App() {
  const { estaAutenticado } = useAuth()

  return estaAutenticado ? <RoleLanding /> : <AuthScreens />
}

export default App
