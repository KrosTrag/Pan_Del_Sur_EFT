import { useEffect, useState } from 'react'
import { listarCategorias } from '../services/categorias.js'
import {
  actualizarProducto,
  crearProducto,
  eliminarProducto,
  listarProductos,
} from '../services/productos.js'
import {
  eliminarRegistro,
  guardarRegistro,
  obtenerCatalogo,
} from '../services/catalogo.js'

const UNIDADES = ['kg', 'litros', 'unidades']
const MAXIMO_ENTERO = 2147483647

const CAMPOS_COMUNES = [
  { clave: 'codigo', etiqueta: 'Código', tipo: 'text' },
  { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text' },
]

const CAMPOS_PRODUCTO = [
  ...CAMPOS_COMUNES,
  { clave: 'categoriaId', etiqueta: 'Categoría' },
  { clave: 'tiempoProduccionMinutos', etiqueta: 'Tiempo de producción (min)', tipo: 'number', min: 1, max: MAXIMO_ENTERO },
  { clave: 'precio', etiqueta: 'Precio (CLP)', tipo: 'number', min: 1, max: 999999999999 },
  { clave: 'stock', etiqueta: 'Stock actual', tipo: 'number', min: 0, max: MAXIMO_ENTERO },
]

const CAMPOS_INGREDIENTE = [
  ...CAMPOS_COMUNES,
  { clave: 'unidad', etiqueta: 'Unidad' },
  { clave: 'stock', etiqueta: 'Stock actual', tipo: 'number', min: 0 },
  { clave: 'minimo', etiqueta: 'Stock mínimo', tipo: 'number', min: 0 },
]

function formularioVacio(campos) {
  return Object.fromEntries(campos.map(({ clave }) => [clave, '']))
}

function mensajeError(error, alternativa) {
  return error.codigo ? error.message : alternativa
}

function validar(formulario, campos, categorias, esProducto) {
  const errores = {}

  for (const campo of campos) {
    const valor = formulario[campo.clave].trim()

    if (!valor) {
      errores[campo.clave] = 'Completa este campo.'
      continue
    }

    if (campo.tipo === 'number') {
      const numero = Number(valor)
      const entero = esProducto || formulario.unidad === 'unidades'

      if (!Number.isFinite(numero) || numero < campo.min) {
        errores[campo.clave] = `Ingresa un número mayor o igual a ${campo.min}.`
      } else if (entero && !Number.isInteger(numero)) {
        errores[campo.clave] = 'Ingresa un número entero.'
      } else if (campo.max !== undefined && numero > campo.max) {
        errores[campo.clave] = `El máximo permitido es ${campo.max.toLocaleString('es-CL')}.`
      }
    }
  }

  const codigo = formulario.codigo.trim()
  const nombre = formulario.nombre.trim()

  if (codigo && !/^[A-Za-z0-9-]{3,}$/.test(codigo)) {
    errores.codigo = 'Usa al menos 3 letras, números o guiones.'
  } else if (esProducto && codigo.length > 20) {
    errores.codigo = 'El código debe tener como máximo 20 caracteres.'
  }

  if (nombre && nombre.length < 3) {
    errores.nombre = 'Ingresa al menos 3 caracteres.'
  } else if (esProducto && nombre.length > 120) {
    errores.nombre = 'El nombre debe tener como máximo 120 caracteres.'
  }

  if (esProducto && formulario.categoriaId &&
      !categorias.some((categoria) => String(categoria.id) === formulario.categoriaId)) {
    errores.categoriaId = 'Selecciona una categoría válida.'
  }

  if (!esProducto && formulario.unidad && !UNIDADES.includes(formulario.unidad)) {
    errores.unidad = 'Selecciona una unidad válida.'
  }

  return errores
}

function mostrarValor(registro, campo) {
  if (campo.clave === 'categoriaId') {
    return registro.categoria.nombre
  }

  const valor = registro[campo.clave]

  if (campo.clave === 'precio') {
    return Number(valor).toLocaleString('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    })
  }

  return campo.tipo === 'number' ? Number(valor).toLocaleString('es-CL') : valor
}

function EditorCatalogo({ tipo }) {
  const esProducto = tipo === 'productos'
  const campos = esProducto ? CAMPOS_PRODUCTO : CAMPOS_INGREDIENTE
  const singular = esProducto ? 'producto' : 'ingrediente'

  const [registros, setRegistros] = useState([])
  const [categorias, setCategorias] = useState([])
  const [formulario, setFormulario] = useState(() => formularioVacio(campos))
  const [idEdicion, setIdEdicion] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [errores, setErrores] = useState({})
  const [aviso, setAviso] = useState(null)
  const [errorCarga, setErrorCarga] = useState('')
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(false)

  useEffect(() => {
    let activo = true

    async function cargar() {
      try {
        const [lista, categoriasDisponibles] = esProducto
          ? await Promise.all([listarProductos(), listarCategorias()])
          : [obtenerCatalogo('ingredientes'), []]

        if (activo) {
          setRegistros(lista)
          setCategorias(categoriasDisponibles)
        }
      } catch (error) {
        if (activo) {
          setErrorCarga(mensajeError(error, 'No se pudieron cargar los registros.'))
        }
      } finally {
        if (activo) {
          setCargando(false)
        }
      }
    }

    cargar()

    return () => {
      activo = false
    }
  }, [esProducto])

  function limpiarFormulario() {
    setFormulario(formularioVacio(campos))
    setIdEdicion(null)
    setErrores({})
  }

  function cambiar(evento) {
    const { name, value } = evento.target
    setFormulario((actual) => ({ ...actual, [name]: value }))
    setErrores((actuales) => ({ ...actuales, [name]: undefined }))
    setAviso(null)
  }

  function editar(registro) {
    setFormulario(Object.fromEntries(campos.map(({ clave }) => [
      clave,
      String(clave === 'categoriaId' ? registro.categoria.id : registro[clave]),
    ])))
    setIdEdicion(registro.id)
    setErrores({})
    setAviso(null)
    document.getElementById(`${tipo}-codigo`)?.focus()
  }

  async function guardar(evento) {
    evento.preventDefault()
    setAviso(null)

    const nuevosErrores = validar(formulario, campos, categorias, esProducto)
    setErrores(nuevosErrores)

    if (Object.keys(nuevosErrores).length > 0) {
      return
    }

    const editando = idEdicion !== null
    setProcesando(true)

    try {
      if (esProducto) {
        const datos = {
          codigo: formulario.codigo.trim(),
          nombre: formulario.nombre.trim(),
          categoriaId: Number(formulario.categoriaId),
          tiempoProduccionMinutos: Number(formulario.tiempoProduccionMinutos),
          precio: Number(formulario.precio),
          stock: Number(formulario.stock),
        }

        const guardado = editando
          ? await actualizarProducto(idEdicion, datos)
          : await crearProducto(datos)

        setRegistros((actuales) => [
          ...actuales.filter((item) => item.id !== guardado.id),
          guardado,
        ].sort((primero, segundo) => primero.codigo.localeCompare(segundo.codigo, 'es-CL')))
      } else {
        setRegistros(guardarRegistro('ingredientes', formulario, idEdicion))
      }

      limpiarFormulario()
      setAviso({
        esError: false,
        texto: editando ? 'Cambios guardados.' : 'Registro agregado.',
      })
    } catch (error) {
      setAviso({
        esError: true,
        texto: mensajeError(error, error.message === 'Ese código ya existe.'
          ? error.message
          : 'No se pudo guardar. Revisa los datos e intenta nuevamente.'),
      })
    } finally {
      setProcesando(false)
    }
  }

  async function eliminar(registro) {
    if (!window.confirm(`¿Eliminar ${registro.nombre}?`)) {
      return
    }

    setAviso(null)
    setProcesando(true)

    try {
      if (esProducto) {
        await eliminarProducto(registro.id)
        setRegistros((actuales) => actuales.filter((item) => item.id !== registro.id))
      } else {
        setRegistros(eliminarRegistro('ingredientes', registro.id))
      }

      if (idEdicion === registro.id) {
        limpiarFormulario()
      }

      setAviso({ esError: false, texto: 'Registro eliminado.' })
    } catch (error) {
      setAviso({
        esError: true,
        texto: mensajeError(error, 'No se pudo eliminar el registro.'),
      })
    } finally {
      setProcesando(false)
    }
  }

  if (cargando) {
    return <p role="status">Cargando catálogo…</p>
  }

  if (errorCarga) {
    return <p className="alert mb-0" role="alert">{errorCarga}</p>
  }

  const consulta = busqueda.trim().toLocaleLowerCase('es-CL')
  const visibles = registros.filter((registro) =>
    `${registro.codigo} ${registro.nombre} ${registro.categoria?.nombre ?? registro.unidad ?? ''}`
      .toLocaleLowerCase('es-CL')
      .includes(consulta),
  )

  return (
    <>
      {aviso && (
        <p className="alert" role={aviso.esError ? 'alert' : 'status'}>
          {aviso.texto}
        </p>
      )}

      {esProducto && categorias.length === 0 && (
        <p className="alert" role="status">
          Crea una categoría desde el menú Categorías para poder guardar productos.
        </p>
      )}

      <h2 className="h5">{idEdicion === null ? `Agregar ${singular}` : `Editar ${singular}`}</h2>

      <form onSubmit={guardar} noValidate>
        <div className="row g-3">
          {campos.map((campo) => {
            const id = `${tipo}-${campo.clave}`
            const opciones = campo.clave === 'categoriaId'
              ? categorias.map(({ id, nombre }) => ({ valor: id, texto: nombre }))
              : campo.clave === 'unidad'
                ? UNIDADES.map((unidad) => ({ valor: unidad, texto: unidad }))
                : null
            const propiedades = {
              id,
              name: campo.clave,
              value: formulario[campo.clave],
              onChange: cambiar,
              required: true,
              disabled: procesando,
              className: opciones ? 'form-select' : 'form-control',
              'aria-invalid': Boolean(errores[campo.clave]),
              'aria-describedby': errores[campo.clave] ? `${id}-error` : undefined,
            }

            return (
              <div key={campo.clave} className="col-12 col-md-6">
                <label htmlFor={id} className="form-label">{campo.etiqueta}</label>

                {opciones ? (
                  <select {...propiedades}>
                    <option value="">Selecciona una opción</option>
                    {opciones.map(({ valor, texto }) => (
                      <option key={valor} value={valor}>{texto}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    {...propiedades}
                    type={campo.tipo}
                    min={campo.min}
                    max={campo.max}
                    step={campo.tipo === 'number'
                      ? (esProducto || formulario.unidad === 'unidades' ? 1 : 'any')
                      : undefined}
                  />
                )}

                {errores[campo.clave] && (
                  <p id={`${id}-error`} className="small fw-semibold mt-1 mb-0" role="alert">
                    {errores[campo.clave]}
                  </p>
                )}
              </div>
            )
          })}
        </div>

        <div className="d-flex flex-wrap gap-2 mt-4">
          <button
            type="submit"
            className="btn"
            disabled={procesando || (esProducto && categorias.length === 0)}
          >
            {idEdicion === null ? `Guardar ${singular}` : 'Guardar cambios'}
          </button>
          {idEdicion !== null && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={procesando}
              onClick={limpiarFormulario}
            >
              Cancelar edición
            </button>
          )}
        </div>
      </form>

      <hr className="my-4" />

      <label htmlFor={`${tipo}-buscar`} className="form-label">
        Buscar por código, nombre o {esProducto ? 'categoría' : 'unidad'}
      </label>
      <input
        id={`${tipo}-buscar`}
        type="search"
        className="form-control mb-3"
        value={busqueda}
        onChange={(evento) => setBusqueda(evento.target.value)}
      />

      {visibles.length === 0 ? (
        <p className="mb-0" role="status">No hay registros que mostrar.</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-striped align-middle mb-0">
            <caption>{visibles.length} registros visibles de {registros.length}.</caption>
            <thead>
              <tr>
                {campos.map(({ clave, etiqueta }) => <th key={clave} scope="col">{etiqueta}</th>)}
                {!esProducto && <th scope="col">Estado</th>}
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((registro) => (
                <tr key={registro.id}>
                  {campos.map((campo) => (
                    <td key={campo.clave}>{mostrarValor(registro, campo)}</td>
                  ))}
                  {!esProducto && (
                    <td>
                      <span className="badge">
                        {registro.stock < registro.minimo ? 'Bajo stock' : 'Stock suficiente'}
                      </span>
                    </td>
                  )}
                  <td>
                    <div className="d-flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        aria-label={`Editar ${registro.nombre}`}
                        disabled={procesando}
                        onClick={() => editar(registro)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        aria-label={`Eliminar ${registro.nombre}`}
                        disabled={procesando}
                        onClick={() => eliminar(registro)}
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
  )
}

function ProductosIngredientes() {
  const [tipo, setTipo] = useState('productos')

  return (
    <section className="card shadow-sm">
      <div className="card-body p-4">
        <h1 className="h3">Productos e ingredientes</h1>

        <div className="d-flex flex-wrap gap-2 my-4" role="group" aria-label="Seleccionar catálogo">
          <button
            type="button"
            className={tipo === 'productos' ? 'btn' : 'btn btn-outline-secondary'}
            aria-pressed={tipo === 'productos'}
            onClick={() => setTipo('productos')}
          >
            Productos
          </button>
          <button
            type="button"
            className={tipo === 'ingredientes' ? 'btn' : 'btn btn-outline-secondary'}
            aria-pressed={tipo === 'ingredientes'}
            onClick={() => setTipo('ingredientes')}
          >
            Ingredientes
          </button>
        </div>

        <EditorCatalogo key={tipo} tipo={tipo} />
      </div>
    </section>
  )
}

export default ProductosIngredientes