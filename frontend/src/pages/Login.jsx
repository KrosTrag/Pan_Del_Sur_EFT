import { useState } from 'react'
import { iniciarSesion } from '../services/autenticacion.js'

function Login({ usuario, onSesionIniciada }) {
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function ingresar(evento) {
    evento.preventDefault()

    const correoLimpio = correo.trim()
    const erroresFormulario = {}

    if (correoLimpio === '') {
      erroresFormulario.correo = 'Ingresa tu correo.'
    } else if (correoLimpio.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      erroresFormulario.correo = 'Ingresa un correo válido de hasta 150 caracteres.'
    }

    if (contrasena.trim() === '') {
      erroresFormulario.contrasena = 'Ingresa tu contraseña.'
    } else if (contrasena.length < 8 || contrasena.length > 72) {
      erroresFormulario.contrasena = 'La contraseña debe tener entre 8 y 72 caracteres.'
    }

    setErrores(erroresFormulario)
    setMensaje('')

    if (Object.keys(erroresFormulario).length > 0) {
      return
    }

    setEnviando(true)

    try {
      const usuarioAutenticado = await iniciarSesion(correoLimpio, contrasena)
      setContrasena('')
      onSesionIniciada(usuarioAutenticado)
    } catch (error) {
      setMensaje(error.codigo
        ? error.message
        : 'No pudimos conectar con el servidor. Intenta nuevamente.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="card border-0 shadow-sm mx-auto" style={{ maxWidth: 480 }}>
      <div className="card-body p-4">
        <h1 className="h3 mb-3">Iniciar sesión</h1>

        {usuario ? (
          <p className="mb-0" role="status">
            Sesión iniciada como <strong>{usuario.nombre}</strong>
            {' · '}{usuario.rol}
          </p>
        ) : (
          <form onSubmit={ingresar} noValidate>
            {mensaje && (
              <p className="alert alert-danger" role="alert">{mensaje}</p>
            )}

            <div className="mb-3">
              <label htmlFor="login-correo" className="form-label">
                Correo electrónico
              </label>
              <input
                id="login-correo"
                type="email"
                autoComplete="username"
                className={`form-control form-control-lg${errores.correo ? ' is-invalid' : ''}`}
                value={correo}
                aria-invalid={Boolean(errores.correo)}
                aria-describedby={errores.correo ? 'login-correo-error' : undefined}
                onChange={(evento) => setCorreo(evento.target.value)}
                disabled={enviando}
                required
              />
              {errores.correo && (
                <div id="login-correo-error" className="invalid-feedback">
                  {errores.correo}
                </div>
              )}
            </div>

            <div className="mb-4">
              <label htmlFor="login-contrasena" className="form-label">
                Contraseña
              </label>
              <input
                id="login-contrasena"
                type="password"
                autoComplete="current-password"
                className={`form-control form-control-lg${errores.contrasena ? ' is-invalid' : ''}`}
                value={contrasena}
                aria-invalid={Boolean(errores.contrasena)}
                aria-describedby={errores.contrasena ? 'login-contrasena-error' : undefined}
                onChange={(evento) => setContrasena(evento.target.value)}
                disabled={enviando}
                required
              />
              {errores.contrasena && (
                <div id="login-contrasena-error" className="invalid-feedback">
                  {errores.contrasena}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-lg w-100"
              style={{
                backgroundColor: 'var(--cafe-oscuro)',
                color: 'var(--blanco)',
              }}
              disabled={enviando}
            >
              {enviando ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>
        )}
      </div>
    </section>
  )
}

export default Login