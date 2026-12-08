import { NavLink } from 'react-router-dom'

const enlacesPorRol = {
  ADMINISTRADOR: [
    { ruta: '/', texto: 'Tienda' },
    { ruta: '/categorias', texto: 'Categorías' },
    { ruta: '/productos', texto: 'Productos e ingredientes' },
    { ruta: '/usuarios', texto: 'Usuarios' },
    { ruta: '/boletas', texto: 'Boletas' },
    { ruta: '/ordenes', texto: 'Órdenes de producción' },
    { ruta: '/calidad', texto: 'Control de calidad' },
    { ruta: '/trazabilidad', texto: 'Trazabilidad' },
    { ruta: '/reportes', texto: 'Reportes' },
  ],
  VENDEDOR: [
    { ruta: '/catalogo', texto: 'Productos' },
    { ruta: '/ventas', texto: 'Órdenes' },
  ],
  CLIENTE: [
    { ruta: '/', texto: 'Tienda' },
  ],
}

function Navbar({ usuario, onCerrarSesion, cerrandoSesion }) {
  if (!usuario) {
    return null
  }

  const enlaces = enlacesPorRol[usuario.rol] ?? []

  return (
    <nav className="main-nav" aria-label="Navegación principal">
      <div className="container">
        <ul className="nav flex-column flex-md-row">
          {enlaces.map(({ ruta, texto }) => (
            <li key={ruta} className="nav-item">
              <NavLink to={ruta} end className="nav-link">
                {texto}
              </NavLink>
            </li>
          ))}

          <li className="nav-item ms-md-auto">
            <button
              type="button"
              className="nav-link text-start w-100 border-0"
              onClick={onCerrarSesion}
              disabled={cerrandoSesion}
            >
              {cerrandoSesion ? 'Cerrando sesión…' : 'Cerrar sesión'}
            </button>
          </li>
        </ul>
      </div>
    </nav>
  )
}

export default Navbar