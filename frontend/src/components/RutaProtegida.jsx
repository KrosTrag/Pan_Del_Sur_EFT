import { Navigate, Outlet } from 'react-router-dom'

function RutaProtegida({ usuario, roles }) {
  if (!usuario) {
    return <Navigate to="/login" replace />
  }

  if (!roles.includes(usuario.rol)) {
    return (
      <section className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <h1 className="h4">Acceso restringido</h1>
          <p className="mb-0" role="alert">
            Tu rol no tiene permiso para abrir esta página.
          </p>
        </div>
      </section>
    )
  }

  return <Outlet />
}

export default RutaProtegida