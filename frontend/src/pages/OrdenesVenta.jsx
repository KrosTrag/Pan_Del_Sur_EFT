import { useEffect, useState } from 'react'
import { buscarBoleta, listarBoletas } from '../services/boletas.js'

function moneda(valor) {
  return Number(valor).toLocaleString('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  })
}

function fechaEmision(valor) {
  return new Date(valor).toLocaleString('es-CL', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

function OrdenesVenta() {
  const [boletas, setBoletas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorListado, setErrorListado] = useState('')
  const [detalle, setDetalle] = useState(null)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)
  const [errorDetalle, setErrorDetalle] = useState('')

  useEffect(() => {
    let activo = true

    listarBoletas()
      .then((resultado) => {
        if (activo) {
          setBoletas(resultado)
        }
      })
      .catch((error) => {
        if (activo) {
          setErrorListado(error.codigo ? error.message : 'No se pudieron cargar las órdenes.')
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

  async function verDetalle(id) {
    setDetalle(null)
    setErrorDetalle('')
    setCargandoDetalle(true)

    try {
      setDetalle(await buscarBoleta(id))
    } catch (error) {
      setErrorDetalle(error.codigo ? error.message : 'No se pudo consultar la orden.')
    } finally {
      setCargandoDetalle(false)
    }
  }

  return (
    <>
      <section className="card shadow-sm">
        <div className="card-body p-4">
          <h1 className="h3 mb-3">Órdenes</h1>

          {cargando && <p className="mb-0" role="status">Cargando órdenes…</p>}
          {errorListado && <p className="alert mb-0" role="alert">{errorListado}</p>}

          {!cargando && !errorListado && boletas.length === 0 && (
            <p className="mb-0" role="status">Aún no hay boletas registradas.</p>
          )}

          {boletas.length > 0 && (
            <div className="table-responsive">
              <table className="table table-striped table-hover align-middle mb-0">
                <caption className="visually-hidden">Órdenes registradas en Pan del Sur</caption>
                <thead>
                  <tr>
                    <th scope="col">Boleta</th>
                    <th scope="col">Cliente</th>
                    <th scope="col">Fecha</th>
                    <th scope="col" className="text-end">Total</th>
                    <th scope="col">Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {boletas.map((boleta) => (
                    <tr key={boleta.id}>
                      <th scope="row">#{boleta.id}</th>
                      <td>{boleta.nombreCliente}</td>
                      <td className="text-nowrap">{fechaEmision(boleta.fechaEmision)}</td>
                      <td className="text-end text-nowrap">{moneda(boleta.total)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn text-nowrap"
                          aria-label={`Ver detalle de la boleta ${boleta.id}`}
                          disabled={cargandoDetalle}
                          onClick={() => verDetalle(boleta.id)}
                        >
                          Ver detalle
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {cargandoDetalle && <p className="mt-3" role="status">Cargando detalle…</p>}
      {errorDetalle && <p className="alert mt-3" role="alert">{errorDetalle}</p>}

      {detalle && (
        <section className="card shadow-sm mt-4" aria-labelledby="titulo-detalle-orden">
          <div className="card-body p-4">
            <h2 id="titulo-detalle-orden" className="h4" aria-live="polite">
              Boleta #{detalle.id}
            </h2>
            <p className="mb-1"><strong>Cliente:</strong> {detalle.nombreCliente}</p>
            <p><strong>Fecha:</strong> {fechaEmision(detalle.fechaEmision)}</p>

            <div className="table-responsive">
              <table className="table table-striped align-middle">
                <caption className="visually-hidden">Productos de la boleta {detalle.id}</caption>
                <thead>
                  <tr>
                    <th scope="col">Código</th>
                    <th scope="col">Producto</th>
                    <th scope="col" className="text-end">Cantidad</th>
                    <th scope="col" className="text-end">Precio unitario</th>
                    <th scope="col" className="text-end">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {detalle.detalles.map((linea) => (
                    <tr key={linea.id}>
                      <td>{linea.codigoProducto}</td>
                      <th scope="row">{linea.nombreProducto}</th>
                      <td className="text-end">{linea.cantidad}</td>
                      <td className="text-end text-nowrap">{moneda(linea.precioUnitario)}</td>
                      <td className="text-end text-nowrap">{moneda(linea.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="h5 mb-3">Total: {moneda(detalle.total)}</p>

            <button type="button" className="btn" onClick={() => setDetalle(null)}>
              Cerrar detalle
            </button>
          </div>
        </section>
      )}
    </>
  )
}

export default OrdenesVenta