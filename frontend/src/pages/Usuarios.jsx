import { useEffect, useState } from 'react'
import CamposPerfilUsuario, { validarPerfilUsuario } from './CamposPerfilUsuario.jsx'
import {
  actualizarUsuario,
  crearUsuario,
  eliminarUsuario,
  listarUsuarios,
} from '../services/usuarios.js'

const ROLES = {
  ADMINISTRADOR: 'Administrador',
  VENDEDOR: 'Vendedor',
  CLIENTE: 'Cliente',
}

const FORMULARIO_VACIO = {
  nombre: '',
  correo: '',
  contrasena: '',
  rol: '',
  run: '',
  apellidos: '',
  direccion: '',
  region: '',
  comuna: '',
}

function validar(datos, editando) {
  const errores = validarPerfilUsuario(datos)
  const nombre = datos.nombre.trim()
  const correo = datos.correo.trim()

  if (!nombre || nombre.length > 50) {
    errores.nombre = 'Ingresa un nombre de hasta 50 caracteres.'
  }

  if (correo.length > 100 || !/^[^\s@]+@(?:duoc\.cl|profesor\.duoc\.cl|gmail\.com)$/i.test(correo)) {
    errores.correo = 'Usa un correo de duoc.cl, profesor.duoc.cl o gmail.com de hasta 100 caracteres.'
  }

  if (!editando || datos.contrasena !== '') {
    if (!datos.contrasena.trim() || datos.contrasena.length < 8) {
      errores.contrasena = 'Ingresa una contraseña de al menos 8 caracteres.'
    } else if (new TextEncoder().encode(datos.contrasena).length > 72) {
      errores.contrasena = 'La contraseña puede tener hasta 72 bytes.'
    }
  }

  if (!Object.hasOwn(ROLES, datos.rol)) {
    errores.rol = 'Selecciona un rol.'
  }

  return errores
}

function ErrorCampo({ campo, mensaje }) {
  if (!mensaje) {
    return null
  }

  return (
    <p id={`usuario-${campo}-error`} className="small fw-semibold mt-1 mb-0" role="alert">
      {mensaje}
    </p>
  )
}

function Usuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO)
  const [idEdicion, setIdEdicion] = useState(null)
  const [errores, setErrores] = useState({})
  const [aviso, setAviso] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [procesando, setProcesando] = useState(false)

  const editando = idEdicion !== null

  useEffect(() => {
    let activo = true

    listarUsuarios()
      .then((resultado) => {
        if (activo) {
          setUsuarios(resultado)
        }
      })
      .catch((error) => {
        if (activo) {
          setErrorCarga(error.codigo ? error.message : 'No se pudieron cargar los usuarios.')
        }
      })
      .finally(() => {
        if (activo) {
          setCargando(false)
        }
      })

    return () => {
      activo = false
    }
  }, [])

  function cambiar(evento) {
    const { name, value } = evento.target

    setFormulario((actual) => ({
      ...actual,
      [name]: value,
      ...(name === 'region' ? { comuna: '' } : {}),
    }))
    setErrores((actuales) => ({ ...actuales, [name]: undefined }))
    setAviso(null)
  }

  function limpiarFormulario() {
    setFormulario(FORMULARIO_VACIO)
    setIdEdicion(null)
    setErrores({})
  }

  function editar(usuario) {
    setFormulario({
      nombre: usuario.nombre,
      correo: usuario.correo,
      contrasena: '',
      rol: usuario.rol,
      run: usuario.run ?? '',
      apellidos: usuario.apellidos ?? '',
      direccion: usuario.direccion ?? '',
      region: usuario.region ?? '',
      comuna: usuario.comuna ?? '',
    })
    setIdEdicion(usuario.id)
    setErrores({})
    setAviso(null)
    document.getElementById('usuario-nombre')?.focus()
  }

  async function guardar(evento) {
    evento.preventDefault()
    setAviso(null)

    const nuevosErrores = validar(formulario, editando)
    setErrores(nuevosErrores)

    if (Object.keys(nuevosErrores).length > 0) {
      return
    }

    const datos = {
      nombre: formulario.nombre.trim(),
      correo: formulario.correo.trim(),
      rol: formulario.rol,
      run: formulario.run.trim().toUpperCase(),
      apellidos: formulario.apellidos.trim(),
      direccion: formulario.direccion.trim(),
      region: formulario.region,
      comuna: formulario.comuna,
    }

    if (formulario.contrasena !== '') {
      datos.contrasena = formulario.contrasena
    }

    setProcesando(true)

    try {
      const guardado = editando
        ? await actualizarUsuario(idEdicion, datos)
        : await crearUsuario(datos)

      setUsuarios((actuales) => [
        ...actuales.filter((usuario) => usuario.id !== guardado.id),
        guardado,
      ].sort((primero, segundo) => primero.nombre.localeCompare(segundo.nombre, 'es-CL')))

      limpiarFormulario()
      setAviso({ texto: editando ? 'Usuario actualizado.' : 'Usuario creado.', error: false })
    } catch (error) {
      if (error.codigo === 409 && error.message.includes('correo')) {
        setErrores({ correo: error.message })
      } else {
        setAviso({
          texto: error.codigo ? error.message : 'No se pudo guardar el usuario.',
          error: true,
        })
      }
    } finally {
      setProcesando(false)
    }
  }

  async function eliminar(usuario) {
    if (!window.confirm(`¿Eliminar a ${usuario.nombre}?`)) {
      return
    }

    setAviso(null)
    setProcesando(true)

    try {
      await eliminarUsuario(usuario.id)
      setUsuarios((actuales) => actuales.filter((item) => item.id !== usuario.id))

      if (idEdicion === usuario.id) {
        limpiarFormulario()
      }

      setAviso({ texto: 'Usuario eliminado.', error: false })
    } catch (error) {
      setAviso({
        texto: error.codigo ? error.message : 'No se pudo eliminar el usuario.',
        error: true,
      })
    } finally {
      setProcesando(false)
    }
  }

  function propiedadesCampo(campo, ayuda) {
    const descripcion = [ayuda, errores[campo] && `usuario-${campo}-error`]
      .filter(Boolean)
      .join(' ')

    return {
      id: `usuario-${campo}`,
      name: campo,
      value: formulario[campo],
      onChange: cambiar,
      disabled: procesando,
      'aria-invalid': Boolean(errores[campo]),
      'aria-describedby': descripcion || undefined,
    }
  }

  return (
    <section className="card shadow-sm">
      <div className="card-body p-4">
        <h1 className="h3 mb-3">Usuarios</h1>

        {cargando && <p role="status">Cargando usuarios…</p>}
        {errorCarga && <p className="alert" role="alert">{errorCarga}</p>}

        {!cargando && !errorCarga && (
          <>
            <h2 className="h5">{editando ? 'Editar usuario' : 'Agregar usuario'}</h2>

            <form onSubmit={guardar} noValidate className="mb-4">
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label htmlFor="usuario-nombre" className="form-label">Nombre</label>
                  <input
                    {...propiedadesCampo('nombre')}
                    className="form-control"
                    maxLength={50}
                    required
                  />
                  <ErrorCampo campo="nombre" mensaje={errores.nombre} />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="usuario-apellidos" className="form-label">Apellidos</label>
                  <input
                    {...propiedadesCampo('apellidos')}
                    className="form-control"
                    maxLength={100}
                    autoComplete="family-name"
                    required
                  />
                  <ErrorCampo campo="apellidos" mensaje={errores.apellidos} />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="usuario-correo" className="form-label">Correo electrónico</label>
                  <input
                    {...propiedadesCampo('correo')}
                    className="form-control"
                    type="email"
                    autoComplete="off"
                    maxLength={100}
                    required
                  />
                  <ErrorCampo campo="correo" mensaje={errores.correo} />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="usuario-contrasena" className="form-label">Contraseña</label>
                  <input
                    {...propiedadesCampo('contrasena', editando ? 'usuario-contrasena-ayuda' : undefined)}
                    className="form-control"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    required={!editando}
                  />
                  {editando && (
                    <p id="usuario-contrasena-ayuda" className="small mt-1 mb-0">
                      Déjala en blanco para conservar la contraseña actual.
                    </p>
                  )}
                  <ErrorCampo campo="contrasena" mensaje={errores.contrasena} />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="usuario-rol" className="form-label">Rol</label>
                  <select {...propiedadesCampo('rol')} className="form-select" required>
                    <option value="">Selecciona un rol</option>
                    {Object.entries(ROLES).map(([valor, etiqueta]) => (
                      <option key={valor} value={valor}>{etiqueta}</option>
                    ))}
                  </select>
                  <ErrorCampo campo="rol" mensaje={errores.rol} />
                </div>

                <CamposPerfilUsuario
                  region={formulario.region}
                  errores={errores}
                  propiedadesCampo={propiedadesCampo}
                />
              </div>

              <div className="d-flex flex-wrap gap-2 mt-3">
                <button type="submit" className="btn" disabled={procesando}>
                  {editando ? 'Guardar cambios' : 'Crear usuario'}
                </button>
                {editando && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={limpiarFormulario}
                    disabled={procesando}
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              {aviso ? (
                <p className="alert mt-3 mb-0" role={aviso.error ? 'alert' : 'status'}>
                  {aviso.texto}
                </p>
              ) : Object.values(errores).some(Boolean) && (
                <p className="alert mt-3 mb-0" role="alert">
                  Revisa los campos indicados antes de guardar.
                </p>
              )}
            </form>

            {usuarios.length === 0 ? (
              <p className="mb-0" role="status">Aún no hay usuarios registrados.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-striped align-middle mb-0">
                  <caption className="visually-hidden">Usuarios de Pan del Sur</caption>
                  <thead>
                    <tr>
                      <th scope="col">Nombre</th>
                      <th scope="col">Correo</th>
                      <th scope="col">Rol</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuarios.map((usuario) => (
                      <tr key={usuario.id}>
                        <th scope="row">{usuario.nombre}</th>
                        <td>{usuario.correo}</td>
                        <td><span className="badge">{ROLES[usuario.rol]}</span></td>
                        <td>
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-outline-secondary"
                              aria-label={`Editar ${usuario.nombre}`}
                              onClick={() => editar(usuario)}
                              disabled={procesando}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary"
                              aria-label={`Eliminar ${usuario.nombre}`}
                              onClick={() => eliminar(usuario)}
                              disabled={procesando}
                            >
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export default Usuarios