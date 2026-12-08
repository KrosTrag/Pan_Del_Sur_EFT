import { useRef, useState } from 'react'
import { confirmarCompra } from '../services/compras.js'

const moneda = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
})

export default function TiendaCompra({ productos, cargando, errorCatalogo, onCompra }) {
  const [carrito, setCarrito] = useState({})
  const [comprando, setComprando] = useState(false)
  const [error, setError] = useState('')
  const [boleta, setBoleta] = useState(null)
  const compraEnCurso = useRef(false)

  const lineas = productos
    .filter((producto) => carrito[producto.id] > 0)
    .map((producto) => ({ producto, cantidad: carrito[producto.id] }))

  const totalEstimado = lineas.reduce(
    (total, { producto, cantidad }) => total + producto.precio * cantidad,
    0,
  )

  function cambiarCantidad(producto, diferencia) {
    setBoleta(null)
    setError('')

    setCarrito((actual) => {
      const cantidad = (actual[producto.id] ?? 0) + diferencia

      if (cantidad < 0 || cantidad > producto.stock) {
        return actual
      }

      return { ...actual, [producto.id]: cantidad }
    })
  }

  async function comprar(evento) {
    evento.preventDefault()

    if (compraEnCurso.current || lineas.length === 0) {
      return
    }

    const detalles = lineas.map(({ producto, cantidad }) => ({
      productoId: producto.id,
      cantidad,
    }))

    compraEnCurso.current = true
    setComprando(true)
    setError('')
    setBoleta(null)

    try {
      const respuesta = await confirmarCompra(detalles)
      setBoleta(respuesta)
      setCarrito({})
      onCompra(detalles)
    } catch (fallo) {
      setError(fallo.message || 'No se pudo confirmar la compra.')
    } finally {
      compraEnCurso.current = false
      setComprando(false)
    }
  }

  return (
    <section className="mb-4" aria-labelledby="titulo-tienda">
      <h2 id="titulo-tienda">Catálogo de la tienda</h2>

      {cargando && <p role="status">Cargando catálogo…</p>}
      {errorCatalogo && <p className="alert" role="alert">{errorCatalogo}</p>}
      {!cargando && !errorCatalogo && productos.length === 0 &&
        <p role="status">El catálogo está vacío.</p>}

      <div className="row g-3">
        {productos.map((producto) => (
          <div className="col-12 col-md-6 col-xl-4" key={producto.id}>
            <article className="card h-100">
              <div className="card-body">
                <h3 className="h5">{producto.nombre}</h3>
                <p className="mb-1">{moneda.format(producto.precio)}</p>
                <p className="mb-3">Stock disponible: {producto.stock}</p>
                <button
                  type="button"
                  className="btn"
                  disabled={comprando || (carrito[producto.id] ?? 0) >= producto.stock}
                  onClick={() => cambiarCantidad(producto, 1)}
                >
                  Agregar al carrito
                </button>
              </div>
            </article>
          </div>
        ))}
      </div>

      <form className="card mt-4" onSubmit={comprar}>
        <div className="card-body">
          <h3 className="h5">Carrito</h3>

          {lineas.length === 0 ? (
            <p>Tu carrito está vacío.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col">Cantidad</th>
                    <th scope="col">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {lineas.map(({ producto, cantidad }) => (
                    <tr key={producto.id}>
                      <th scope="row">{producto.nombre}</th>
                      <td>
                        <div className="d-inline-flex align-items-center gap-2">
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            aria-label={`Quitar una unidad de ${producto.nombre}`}
                            disabled={comprando}
                            onClick={() => cambiarCantidad(producto, -1)}
                          >
                            −
                          </button>
                          <span>{cantidad}</span>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            aria-label={`Agregar una unidad de ${producto.nombre}`}
                            disabled={comprando || cantidad >= producto.stock}
                            onClick={() => cambiarCantidad(producto, 1)}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td>{moneda.format(producto.precio * cantidad)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="fw-semibold">Total estimado: {moneda.format(totalEstimado)}</p>

          <button type="submit" className="btn" disabled={comprando || lineas.length === 0}>
            {comprando ? 'Registrando compra…' : 'Confirmar compra'}
          </button>

          {error && <p className="alert mt-3 mb-0" role="alert">{error}</p>}

          {boleta && (
            <p className="alert mt-3 mb-0" role="status">
              Compra registrada. Boleta #{boleta.id}. Total: {moneda.format(boleta.total)}.
            </p>
          )}
        </div>
      </form>
    </section>
  )
}