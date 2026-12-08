import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import Header from './components/Header.jsx'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import RutaProtegida from './components/RutaProtegida.jsx'
import Inicio from './pages/Inicio.jsx'
import Login from './pages/Login.jsx'
import Categorias from './pages/Categorias.jsx'
import CatalogoProductos from './pages/CatalogoProductos.jsx'
import Boletas from './pages/Boletas.jsx'
import OrdenesVenta from './pages/OrdenesVenta.jsx'
import OrdenesProduccion from './pages/OrdenesProduccion.jsx'
import ControlCalidad from './pages/ControlCalidad.jsx'
import ProductosIngredientes from './pages/ProductosIngredientes.jsx'
import Trazabilidad from './pages/Trazabilidad.jsx'
import Reportes from './pages/Reportes.jsx'
import Usuarios from './pages/Usuarios.jsx'
import { cerrarSesion, renovarSesion } from './services/autenticacion.js'

function App() {
  const [usuario, setUsuario] = useState(null)
  const [comprobandoSesion, setComprobandoSesion] = useState(true)
  const [cerrandoSesion, setCerrandoSesion] = useState(false)
  const [errorSesion, setErrorSesion] = useState('')
  const navegar = useNavigate()

  const rutaInicial = usuario?.rol === 'VENDEDOR' ? '/ventas' : '/'

  useEffect(() => {
    let activo = true

    renovarSesion()
      .then((usuarioRecuperado) => {
        if (activo) {
          setUsuario(usuarioRecuperado)
        }
      })
      .catch(() => {
        if (activo) {
          setErrorSesion('No pudimos comprobar tu sesión. Puedes volver a iniciar sesión.')
        }
      })
      .finally(() => {
        if (activo) {
          setComprobandoSesion(false)
        }
      })

    return () => {
      activo = false
    }
  }, [])

  function iniciarSesion(usuarioAutenticado) {
    setErrorSesion('')
    setUsuario(usuarioAutenticado)
  }

  async function finalizarSesion() {
    setErrorSesion('')
    setCerrandoSesion(true)

    try {
      await cerrarSesion()
      setUsuario(null)
      navegar('/login', { replace: true })
    } catch {
      setErrorSesion('No pudimos cerrar la sesión. Intenta nuevamente.')
    } finally {
      setCerrandoSesion(false)
    }
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <Header nombre="Pan del Sur" />
      <Navbar
        usuario={usuario}
        onCerrarSesion={finalizarSesion}
        cerrandoSesion={cerrandoSesion}
      />

      <main className="container py-4 flex-grow-1">
        {errorSesion && <p className="alert" role="alert">{errorSesion}</p>}

        {comprobandoSesion ? (
          <p role="status">Comprobando sesión…</p>
        ) : (
          <Routes>
            <Route
              path="/login"
              element={usuario
                ? <Navigate to={rutaInicial} replace />
                : <Login usuario={null} onSesionIniciada={iniciarSesion} />}
            />

            <Route element={<RutaProtegida usuario={usuario} roles={['ADMINISTRADOR', 'CLIENTE']} />}>
              <Route path="/" element={<Inicio puedeComprar={usuario?.rol === "CLIENTE"} />} />
            </Route>

            <Route element={<RutaProtegida usuario={usuario} roles={['ADMINISTRADOR']} />}>
              <Route path="/categorias" element={<Categorias />} />
              <Route path="/productos" element={<ProductosIngredientes />} />
              <Route path="/usuarios" element={<Usuarios />} />
              <Route path="/boletas" element={<Boletas />} />
              <Route path="/ordenes" element={<OrdenesProduccion />} />
              <Route path="/calidad" element={<ControlCalidad />} />
              <Route path="/trazabilidad" element={<Trazabilidad />} />
              <Route path="/reportes" element={<Reportes />} />
            </Route>

            <Route element={<RutaProtegida usuario={usuario} roles={['ADMINISTRADOR', 'VENDEDOR']} />}>
              <Route path="/catalogo" element={<CatalogoProductos />} />
              <Route path="/ventas" element={<OrdenesVenta />} />
            </Route>

            <Route
              path="*"
              element={usuario
                ? <h1 className="h3">Página no encontrada</h1>
                : <Navigate to="/login" replace />}
            />
          </Routes>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default App