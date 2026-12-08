import { useEffect, useState } from 'react'
import DevolucionDetalle from './DevolucionDetalle.jsx'
import { devolverProducto } from '../services/devoluciones.js'
import {
  actualizarBoleta,
  actualizarDetalle,
  agregarDetalle,
  buscarBoleta,
  crearBoleta,
  eliminarBoleta,
  eliminarDetalle,
  listarBoletas,
} from '../services/boletas.js'
import { listarProductos } from '../services/productos.js'
import { listarUsuarios } from '../services/usuarios.js'

const MAX_CANTIDAD = 2147483647
const LINEA_VACIA = { productoId: '', cantidad: '1' }
const BOLETA_VACIA = { clienteId: '', ...LINEA_VACIA }

function moneda(valor) {
  return Number(valor).toLocaleString('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  })
}

function mensajeError(error, alternativa) {
  return error.codigo ? error.message : alternativa
}

function validarLinea(datos, productos) {
  const errores = {}
  const cantidad = Number(datos.cantidad)

  if (!productos.some((producto) => producto.id === Number(datos.productoId))) {
    errores.productoId = 'Selecciona un producto.'
  }

  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_CANTIDAD) {
    errores.cantidad = 'Ingresa una cantidad entera entre 1 y 2.147.483.647.'
  }

  return errores
}

function convertirLinea(datos) {
  return {
    productoId: Number(datos.productoId),
    cantidad: Number(datos.cantidad),
  }
}

function ErrorCampo({ id, mensaje }) {
  return mensaje ? (
    <p id={`${id}-error`} className="small fw-semibold mt-1 mb-0" role="alert">
      {mensaje}
    </p>
  ) : null
}

function CamposProducto({ prefijo, datos, productos, errores, onChange, disabled }) {
  return (
    <>
      <div className="col-12 col-md">
        <label htmlFor={`${prefijo}-producto`} className="form-label">Producto</label>
        <select
          id={`${prefijo}-producto`}
          name="productoId"
          className="form-select"
          value={datos.productoId}
          onChange={onChange}
          disabled={disabled}
          aria-invalid={Boolean(errores.productoId)}
          aria-describedby={errores.productoId ? `${prefijo}-producto-error` : undefined}
          required
        >
          <option value="">Selecciona un producto</option>
          {productos.map((producto) => (
            <option key={producto.id} value={producto.id}>
              {producto.codigo} · {producto.nombre} · {moneda(producto.precio)}
            </option>
          ))}
        </select>
        <ErrorCampo id={`${prefijo}-producto`} mensaje={errores.productoId} />
      </div>

      <div className="col-12 col-md-3">
        <label htmlFor={`${prefijo}-cantidad`} className="form-label">Cantidad</label>
        <input
          id={`${prefijo}-cantidad`}
          name="cantidad"
          className="form-control"
          type="number"
          min={1}
          max={MAX_CANTIDAD}
          step={1}
          value={datos.cantidad}
          onChange={onChange}
          disabled={disabled}
          aria-invalid={Boolean(errores.cantidad)}
          aria-describedby={errores.cantidad ? `${prefijo}-cantidad-error` : undefined}
          required
        />
        <ErrorCampo id={`${prefijo}-cantidad`} mensaje={errores.cantidad} />
      </div>
    </>
  )
}

function EditorDetalles({ boleta, productos, onActualizar, onCerrar }) {
  const [formulario, setFormulario] = useState(LINEA_VACIA)
  const [idEdicion, setIdEdicion] = useState(null)
  const [errores, setErrores] = useState({})
  const [aviso, setAviso] = useState(null)
  const [procesando, setProcesando] = useState(false)
  const [requiereRecarga, setRequiereRecarga] = useState(false)

  const editando = idEdicion !== null
  const bloqueado = procesando || requiereRecarga
  const tieneDevoluciones = boleta.detalles.some((detalle) => detalle.fechaDevolucion)
  const edicionBloqueada = bloqueado || tieneDevoluciones

  function limpiarFormulario() {
    setFormulario(LINEA_VACIA)
    setIdEdicion(null)
    setErrores({})
  }

  function cambiar(evento) {
    const { name, value } = evento.target
    setFormulario((actual) => ({ ...actual, [name]: value }))
    setErrores((actuales) => ({ ...actuales, [name]: undefined }))
    setAviso(null)
  }

  function editar(detalle) {
    setIdEdicion(detalle.id)
    setFormulario({
      productoId: String(detalle.productoId),
      cantidad: String(detalle.cantidad),
    })
    setErrores({})
    setAviso(null)
    document.getElementById('detalle-producto')?.focus()
  }

  async function aplicarCambio(operacion, mensaje) {
    setAviso(null)
    setProcesando(true)

    try {
      await operacion()
      limpiarFormulario()

      try {
        onActualizar(await buscarBoleta(boleta.id))
        setAviso({ texto: mensaje, error: false })
      } catch {
        setRequiereRecarga(true)
        setAviso({
          texto: 'El cambio se guardó. Recarga la página para consultar el total actualizado.',
          error: true,
        })
      }
    } catch (error) {
      setAviso({
        texto: mensajeError(error, 'No se pudo modificar el detalle.'),
        error: true,
      })
    } finally {
      setProcesando(false)
    }
  }

  async function guardar(evento) {
    evento.preventDefault()
    setAviso(null)

    const nuevosErrores = validarLinea(formulario, productos)
    setErrores(nuevosErrores)

    if (Object.keys(nuevosErrores).length > 0) {
      return
    }

    const datos = convertirLinea(formulario)

    await aplicarCambio(
      () => editando
        ? actualizarDetalle(boleta.id, idEdicion, datos)
        : agregarDetalle(boleta.id, datos),
      editando ? 'Detalle actualizado.' : 'Producto agregado a la boleta.',
    )
  }

  async function devolver(detalle, cantidad) {
    await aplicarCambio(
      () => devolverProducto(boleta.id, detalle.id, cantidad),
      'Devolución registrada. El stock fue repuesto.',
    )
  }

  async function quitar(detalle) {
    if (!window.confirm(`¿Quitar ${detalle.nombreProducto} de la boleta #${boleta.id}?`)) {
      return
    }

    await aplicarCambio(
      () => eliminarDetalle(boleta.id, detalle.id),
      'Detalle eliminado. El stock fue repuesto.',
    )
  }

  return (
    <section className="card mt-4" aria-labelledby="titulo-detalles">
      <div className="card-body p-3 p-md-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h2 id="titulo-detalles" className="h5 mb-0">Detalles de la boleta #{boleta.id}</h2>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onCerrar}
            disabled={procesando}
          >
            Cerrar detalle
          </button>
        </div>

        {aviso && (
          <p className="alert" role={aviso.error ? 'alert' : 'status'}>{aviso.texto}</p>
        )}

        <form onSubmit={guardar} noValidate className="mb-4">
          <div className="row g-3">
            <CamposProducto
              prefijo="detalle"
              datos={formulario}
              productos={productos}
              errores={errores}
              onChange={cambiar}
              disabled={edicionBloqueada}
            />
          </div>

          <div className="d-flex flex-wrap gap-2 mt-3">
            <button type="submit" className="btn" disabled={edicionBloqueada}>
              {editando ? 'Guardar detalle' : 'Agregar producto'}
            </button>
            {editando && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={limpiarFormulario}
                disabled={edicionBloqueada}
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>

        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <caption className="visually-hidden">Productos de la boleta #{boleta.id}</caption>
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Cantidad</th>
                <th scope="col">Precio unitario</th>
                <th scope="col">Subtotal</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {boleta.detalles.map((detalle) => (
                <tr key={detalle.id}>
                  <th scope="row">{detalle.nombreProducto}</th>
                  <td>{detalle.cantidad}</td>
                  <td className="text-nowrap">{moneda(detalle.precioUnitario)}</td>
                  <td className="text-nowrap">{moneda(detalle.subtotal)}</td>
                  <td>
                    <div className="d-flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        aria-label={`Editar detalle ${detalle.id}: ${detalle.nombreProducto}`}
                        onClick={() => editar(detalle)}
                        disabled={edicionBloqueada}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        aria-label={`Quitar detalle ${detalle.id}: ${detalle.nombreProducto}`}
                        onClick={() => quitar(detalle)}
                        disabled={edicionBloqueada}
                      >
                        Quitar
                      </button>
                    </div>
                    <DevolucionDetalle
                      detalle={detalle}
                      bloqueado={bloqueado}
                      onDevolver={devolver}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!requiereRecarga && <p className="h5 mb-0">Total: {moneda(boleta.total)}</p>}
      </div>
    </section>
  )
}

function Boletas() {
  const [boletas, setBoletas] = useState([])
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [formulario, setFormulario] = useState(BOLETA_VACIA)
  const [idEdicion, setIdEdicion] = useState(null)
  const [idDetalleAbierto, setIdDetalleAbierto] = useState(null)
  const [errores, setErrores] = useState({})
  const [aviso, setAviso] = useState(null)
  const [errorCarga, setErrorCarga] = useState('')
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(false)

  const editando = idEdicion !== null
  const boletaAbierta = boletas.find((boleta) => boleta.id === idDetalleAbierto)

  useEffect(() => {
    let activo = true

    Promise.all([listarBoletas(), listarUsuarios(), listarProductos()])
      .then(([ventas, usuarios, catalogo]) => {
        if (activo) {
          setBoletas(ventas)
          setClientes(usuarios.filter((usuario) => usuario.rol === 'CLIENTE'))
          setProductos(catalogo)
        }
      })
      .catch((error) => {
        if (activo) {
          setErrorCarga(mensajeError(error, 'No se pudieron cargar las boletas.'))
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
    setFormulario((actual) => ({ ...actual, [name]: value }))
    setErrores((actuales) => ({ ...actuales, [name]: undefined }))
    setAviso(null)
  }

  function limpiarFormulario() {
    setFormulario(BOLETA_VACIA)
    setIdEdicion(null)
    setErrores({})
  }

  function editarCliente(boleta) {
    setFormulario({ ...BOLETA_VACIA, clienteId: String(boleta.clienteId) })
    setIdEdicion(boleta.id)
    setErrores({})
    setAviso(null)
    document.getElementById('boleta-cliente')?.focus()
  }

  function reemplazarBoleta(actualizada) {
    setBoletas((actuales) => actuales.map(
      (boleta) => boleta.id === actualizada.id ? actualizada : boleta,
    ))
  }

  async function guardar(evento) {
    evento.preventDefault()
    setAviso(null)

    const clienteId = Number(formulario.clienteId)
    const nuevosErrores = editando ? {} : validarLinea(formulario, productos)

    if (!clientes.some((cliente) => cliente.id === clienteId)) {
      nuevosErrores.clienteId = 'Selecciona un cliente.'
    }

    setErrores(nuevosErrores)

    if (Object.keys(nuevosErrores).length > 0) {
      return
    }

    setProcesando(true)

    try {
      if (editando) {
        reemplazarBoleta(await actualizarBoleta(idEdicion, { clienteId }))
        setAviso({ texto: 'Cliente actualizado.', error: false })
      } else {
        const guardada = await crearBoleta({
          clienteId,
          detalles: [convertirLinea(formulario)],
        })
        setBoletas((actuales) => [guardada, ...actuales])
        setAviso({ texto: `Boleta #${guardada.id} creada.`, error: false })
      }

      limpiarFormulario()
    } catch (error) {
      setAviso({
        texto: mensajeError(error, 'No se pudo guardar la boleta.'),
        error: true,
      })
    } finally {
      setProcesando(false)
    }
  }

  async function eliminar(boleta) {
    if (!window.confirm(`¿Eliminar la boleta #${boleta.id} y reponer el stock?`)) {
      return
    }

    setAviso(null)
    setProcesando(true)

    try {
      await eliminarBoleta(boleta.id)
      setBoletas((actuales) => actuales.filter((item) => item.id !== boleta.id))

      if (idEdicion === boleta.id) {
        limpiarFormulario()
      }

      setAviso({ texto: 'Boleta eliminada. El stock fue repuesto.', error: false })
    } catch (error) {
      setAviso({
        texto: mensajeError(error, 'No se pudo eliminar la boleta.'),
        error: true,
      })
    } finally {
      setProcesando(false)
    }
  }

  return (
    <section className="card shadow-sm">
      <div className="card-body p-4">
        <h1 className="h3 mb-3">Boletas</h1>

        {cargando && <p role="status">Cargando boletas…</p>}
        {errorCarga && <p className="alert" role="alert">{errorCarga}</p>}
        {aviso && (
          <p className="alert" role={aviso.error ? 'alert' : 'status'}>{aviso.texto}</p>
        )}

        {!cargando && !errorCarga && (
          <>
            {boletaAbierta ? (
              <EditorDetalles
                key={boletaAbierta.id}
                boleta={boletaAbierta}
                productos={productos}
                onActualizar={reemplazarBoleta}
                onCerrar={() => setIdDetalleAbierto(null)}
              />
            ) : (
              <>
                <h2 className="h5">
                  {editando ? `Cambiar cliente de la boleta #${idEdicion}` : 'Registrar boleta'}
                </h2>

                <form onSubmit={guardar} noValidate className="mb-4">
                  <div className="row g-3">
                    <div className="col-12 col-md-4">
                      <label htmlFor="boleta-cliente" className="form-label">Cliente</label>
                      <select
                        id="boleta-cliente"
                        name="clienteId"
                        className="form-select"
                        value={formulario.clienteId}
                        onChange={cambiar}
                        disabled={procesando}
                        aria-invalid={Boolean(errores.clienteId)}
                        aria-describedby={errores.clienteId ? 'boleta-cliente-error' : undefined}
                        required
                      >
                        <option value="">Selecciona un cliente</option>
                        {clientes.map((cliente) => (
                          <option key={cliente.id} value={cliente.id}>{cliente.nombre}</option>
                        ))}
                      </select>
                      <ErrorCampo id="boleta-cliente" mensaje={errores.clienteId} />
                    </div>

                    {!editando && (
                      <CamposProducto
                        prefijo="boleta"
                        datos={formulario}
                        productos={productos}
                        errores={errores}
                        onChange={cambiar}
                        disabled={procesando}
                      />
                    )}
                  </div>

                  <div className="d-flex flex-wrap gap-2 mt-3">
                    <button type="submit" className="btn" disabled={procesando}>
                      {editando ? 'Guardar cliente' : 'Crear boleta'}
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
                </form>
              </>
            )}

            {boletas.length === 0 ? (
              <p className="mb-0" role="status">Aún no hay boletas registradas.</p>
            ) : (
              <div className="table-responsive mt-4">
                <table className="table table-striped align-middle mb-0">
                  <caption className="visually-hidden">Boletas registradas en Pan del Sur</caption>
                  <thead>
                    <tr>
                      <th scope="col">Boleta</th>
                      <th scope="col">Cliente</th>
                      <th scope="col" className="text-end">Total</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {boletas.map((boleta) => (
                      <tr key={boleta.id}>
                        <th scope="row">#{boleta.id}</th>
                        <td>{boleta.nombreCliente}</td>
                        <td className="text-end text-nowrap">
                          {boleta.id === idDetalleAbierto
                            ? <span className="visually-hidden">Total en el detalle abierto</span>
                            : moneda(boleta.total)}
                        </td>
                        <td>
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-outline-secondary"
                              onClick={() => {
                                setAviso(null)
                                limpiarFormulario()
                                setIdDetalleAbierto(boleta.id)
                              }}
                              disabled={procesando || Boolean(boletaAbierta)}
                            >
                              Editar detalles
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary"
                              onClick={() => editarCliente(boleta)}
                              disabled={procesando || Boolean(boletaAbierta) || boleta.detalles.some((detalle) => detalle.fechaDevolucion)}
                            >
                              Cambiar cliente
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary"
                              onClick={() => eliminar(boleta)}
                              disabled={procesando || Boolean(boletaAbierta) || boleta.detalles.some((detalle) => detalle.fechaDevolucion)}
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

export default Boletas