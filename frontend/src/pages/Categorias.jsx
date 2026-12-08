import { useEffect, useState } from 'react'
import {
  actualizarCategoria,
  crearCategoria,
  eliminarCategoria,
  listarCategorias,
} from '../services/categorias.js'

function ordenarCategorias(categorias) {
  return [...categorias].sort((primera, segunda) =>
    primera.nombre.localeCompare(segunda.nombre, 'es-CL'),
  )
}

function Categorias() {
  const [categorias, setCategorias] = useState([])
  const [nombre, setNombre] = useState('')
  const [idEnEdicion, setIdEnEdicion] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(false)
  const [errorCampo, setErrorCampo] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    let activo = true

    listarCategorias()
      .then((resultado) => {
        if (activo) {
          setCategorias(resultado)
        }
      })
      .catch((errorApi) => {
        if (activo) {
          setError(errorApi.codigo ? errorApi.message : 'No se pudieron cargar las categorías.')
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

  function limpiarFormulario() {
    setIdEnEdicion(null)
    setNombre('')
    setErrorCampo('')
  }

  function empezarEdicion(categoria) {
    setIdEnEdicion(categoria.id)
    setNombre(categoria.nombre)
    setErrorCampo('')
    setError('')
    setMensaje('')
  }

  async function guardar(evento) {
    evento.preventDefault()
    setErrorCampo('')
    setError('')
    setMensaje('')

    const nombreLimpio = nombre.trim()

    if (nombreLimpio === '' || nombreLimpio.length > 80) {
      setErrorCampo(nombreLimpio === ''
        ? 'Ingresa el nombre de la categoría.'
        : 'El nombre debe tener como máximo 80 caracteres.')
      return
    }

    const editando = idEnEdicion !== null
    setProcesando(true)

    try {
      const guardada = editando
        ? await actualizarCategoria(idEnEdicion, nombreLimpio)
        : await crearCategoria(nombreLimpio)

      setCategorias((actuales) => ordenarCategorias([
        ...actuales.filter((categoria) => categoria.id !== guardada.id),
        guardada,
      ]))
      limpiarFormulario()
      setMensaje(editando ? 'Categoría actualizada.' : 'Categoría creada.')
    } catch (errorApi) {
      if (errorApi.codigo === 409) {
        setErrorCampo(errorApi.message)
      } else {
        setError(errorApi.codigo ? errorApi.message : 'No se pudo guardar la categoría.')
      }
    } finally {
      setProcesando(false)
    }
  }

  async function quitar(categoria) {
    if (!window.confirm(`¿Eliminar la categoría «${categoria.nombre}»?`)) {
      return
    }

    setError('')
    setMensaje('')
    setProcesando(true)

    try {
      await eliminarCategoria(categoria.id)
      setCategorias((actuales) => actuales.filter((item) => item.id !== categoria.id))

      if (idEnEdicion === categoria.id) {
        limpiarFormulario()
      }

      setMensaje('Categoría eliminada.')
    } catch (errorApi) {
      setError(errorApi.codigo ? errorApi.message : 'No se pudo eliminar la categoría.')
    } finally {
      setProcesando(false)
    }
  }

  return (
    <section className="card shadow-sm">
      <div className="card-body p-4">
        <h1 className="h3 mb-3">Categorías</h1>

        {error && <p className="alert" role="alert">{error}</p>}
        {mensaje && <p className="alert" role="status">{mensaje}</p>}

        <form onSubmit={guardar} noValidate className="mb-4">
          <label htmlFor="categoria-nombre" className="form-label">
            Nombre de la categoría
          </label>
          <input
            id="categoria-nombre"
            className="form-control form-control-lg"
            value={nombre}
            onChange={(evento) => {
              setNombre(evento.target.value)
              setErrorCampo('')
            }}
            required
            maxLength={80}
            aria-invalid={Boolean(errorCampo)}
            aria-describedby={errorCampo ? 'categoria-nombre-error' : undefined}
            disabled={cargando || procesando}
          />

          {errorCampo && (
            <p id="categoria-nombre-error" className="small fw-semibold mt-2 mb-0" role="alert">
              {errorCampo}
            </p>
          )}

          <div className="d-flex flex-wrap gap-2 mt-3">
            <button type="submit" className="btn" disabled={cargando || procesando}>
              {idEnEdicion === null ? 'Crear categoría' : 'Guardar cambios'}
            </button>
            {idEnEdicion !== null && (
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
        </form>

        {cargando && <p className="mb-0" role="status">Cargando categorías…</p>}

        {!cargando && !error && categorias.length === 0 && (
          <p className="mb-0" role="status">Aún no hay categorías registradas.</p>
        )}

        {categorias.length > 0 && (
          <div className="table-responsive">
            <table className="table table-striped align-middle mb-0">
              <caption className="visually-hidden">Categorías del catálogo</caption>
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {categorias.map((categoria) => (
                  <tr key={categoria.id}>
                    <th scope="row">{categoria.nombre}</th>
                    <td>
                      <div className="d-flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          aria-label={`Editar ${categoria.nombre}`}
                          onClick={() => empezarEdicion(categoria)}
                          disabled={procesando}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          aria-label={`Eliminar ${categoria.nombre}`}
                          onClick={() => quitar(categoria)}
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
      </div>
    </section>
  )
}

export default Categorias