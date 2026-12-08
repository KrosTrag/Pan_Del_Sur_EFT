import { useEffect, useState } from 'react'
import { buscarProducto, listarProductos } from '../services/productos.js'

function moneda(valor) {
  return Number(valor).toLocaleString('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  })
}

function CatalogoProductos() {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorListado, setErrorListado] = useState('')
  const [detalle, setDetalle] = useState(null)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)
  const [errorDetalle, setErrorDetalle] = useState('')

  useEffect(() => {
    let activo = true

    listarProductos()
      .then((resultado) => {
        if (activo) {
          setProductos(resultado)
        }
      })
      .catch((error) => {
        if (activo) {
          setErrorListado(error.codigo ? error.message : 'No se pudo cargar el catálogo.')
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
    setCargandoDetalle(true)
    setErrorDetalle('')
    setDetalle(null)

    try {
      setDetalle(await buscarProducto(id))
    } catch (error) {
      setErrorDetalle(error.codigo ? error.message : 'No se pudo consultar el producto.')
    } finally {
      setCargandoDetalle(false)
    }
  }

  return (
    <>
      <section className="card shadow-sm">
        <div className="card-body p-4">
          <h1 className="h3 mb-3">Productos</h1>

          {cargando && <p role="status">Cargando productos…</p>}
          {errorListado && <p className="alert mb-0" role="alert">{errorListado}</p>}

          {!cargando && !errorListado && productos.length === 0 && (
            <p className="mb-0" role="status">No hay productos en el catálogo.</p>
          )}

          {productos.length > 0 && (
            <div className="table-responsive">
              <table className="table table-striped table-hover align-middle mb-0">
                <caption className="visually-hidden">Catálogo de Pan del Sur</caption>
                <thead>
                  <tr>
                    <th scope="col">Código</th>
                    <th scope="col">Producto</th>
                    <th scope="col">Categoría</th>
                    <th scope="col" className="text-end">Precio</th>
                    <th scope="col" className="text-end">Stock</th>
                    <th scope="col">Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {productos.map((producto) => (
                    <tr key={producto.id}>
                      <th scope="row">{producto.codigo}</th>
                      <td>{producto.nombre}</td>
                      <td>{producto.categoria.nombre}</td>
                      <td className="text-end text-nowrap">{moneda(producto.precio)}</td>
                      <td className="text-end">{producto.stock}</td>
                      <td>
                        <button
                          type="button"
                          className="btn text-nowrap"
                          aria-label={`Ver detalle de ${producto.nombre}`}
                          disabled={cargandoDetalle}
                          onClick={() => verDetalle(producto.id)}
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
        <section className="card shadow-sm mt-4" aria-labelledby="titulo-detalle-producto">
          <div className="card-body p-4">
            <h2 id="titulo-detalle-producto" className="h4" aria-live="polite">
              {detalle.nombre}
            </h2>

            <dl className="row mb-3">
              <dt className="col-sm-5">Código</dt>
              <dd className="col-sm-7">{detalle.codigo}</dd>
              <dt className="col-sm-5">Categoría</dt>
              <dd className="col-sm-7">{detalle.categoria.nombre}</dd>
              <dt className="col-sm-5">Precio</dt>
              <dd className="col-sm-7">{moneda(detalle.precio)}</dd>
              <dt className="col-sm-5">Stock disponible</dt>
              <dd className="col-sm-7">{detalle.stock}</dd>
              <dt className="col-sm-5">Tiempo de producción</dt>
              <dd className="col-sm-7">{detalle.tiempoProduccionMinutos} minutos</dd>
            </dl>

            <button type="button" className="btn" onClick={() => setDetalle(null)}>
              Cerrar detalle
            </button>
          </div>
        </section>
      )}
    </>
  )
}

export default CatalogoProductos