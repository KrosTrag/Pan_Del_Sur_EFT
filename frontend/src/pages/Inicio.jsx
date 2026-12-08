import { useEffect, useState } from 'react'
import { listarProductos } from '../services/productos.js'
import TiendaCompra from './TiendaCompra.jsx'

const presentacionPorCodigo = {
  PR001: { imagen: 'amasado.jpg', unidad: 'kg' },
  PR002: { imagen: 'molde.jpg', unidad: 'unidad' },
  PR003: { imagen: 'marraqueta.jpg', unidad: 'kg' },
}

function moneda(valor) {
  return Number(valor).toLocaleString('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  })
}

function TarjetaCotizador({ producto }) {
  const [cantidad, setCantidad] = useState('1')
  const [mostrarResumen, setMostrarResumen] = useState(false)
  const { imagen, unidad = 'unidad' } = presentacionPorCodigo[producto.codigo] ?? {}

  const numero = Number(cantidad)
  const cantidadValida =
    cantidad.trim() !== '' &&
    Number.isFinite(numero) &&
    numero > 0 &&
    (unidad === 'kg' || Number.isInteger(numero))

  const total = cantidadValida ? numero * Number(producto.precio) : 0

  function cotizar(evento) {
    evento.preventDefault()
    setMostrarResumen(cantidadValida)
  }

  return (
    <article className="card h-100 border-0 shadow-sm">
      {imagen && (
        <img
          src={`${import.meta.env.BASE_URL}images/${imagen}`}
          alt={producto.nombre}
          className="card-img-top"
          style={{ height: 190, objectFit: 'cover' }}
        />
      )}

      <div className="card-body d-flex flex-column">
        <h3 className="h5">{producto.nombre}</h3>
        <p className="small mb-1">{producto.codigo} · {producto.categoria.nombre}</p>
        <p className="mb-1">
          <strong>{moneda(producto.precio)}</strong> / {unidad}
        </p>
        <p>Stock disponible: {producto.stock}</p>

        <form onSubmit={cotizar} noValidate className="mt-auto">
          <label htmlFor={`cantidad-${producto.id}`} className="form-label">
            Cantidad ({unidad})
          </label>
          <input
            id={`cantidad-${producto.id}`}
            type="number"
            min={unidad === 'kg' ? '0.01' : '1'}
            step={unidad === 'kg' ? '0.01' : '1'}
            className={`form-control${cantidadValida ? '' : ' is-invalid'}`}
            value={cantidad}
            aria-invalid={!cantidadValida}
            aria-describedby={cantidadValida ? undefined : `error-${producto.id}`}
            onChange={(evento) => {
              setCantidad(evento.target.value)
              setMostrarResumen(false)
            }}
          />

          {!cantidadValida && (
            <div id={`error-${producto.id}`} className="invalid-feedback">
              {unidad === 'kg'
                ? 'Ingresa una cantidad mayor que cero.'
                : 'Ingresa una cantidad entera mayor que cero.'}
            </div>
          )}

          <div className="rounded p-3 my-3" style={{ backgroundColor: 'var(--bg-pan)' }}>
            <p className="small mb-1">Total estimado</p>
            <p className="h4 mb-0">{cantidadValida ? moneda(total) : '—'}</p>
          </div>

          <button type="submit" className="btn btn-primary w-100">
            Ver cotización
          </button>
        </form>

        {mostrarResumen && cantidadValida && (
          <div className="alert alert-success mt-3 mb-0" role="status">
            {producto.nombre}: {numero.toLocaleString('es-CL')} {unidad}. Total: {moneda(total)}.
          </div>
        )}
      </div>
    </article>
  )
}

function Inicio({ puedeComprar = false }) {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true

    listarProductos()
      .then((resultado) => {
        if (activo) {
          setProductos(resultado)
        }
      })
      .catch((errorApi) => {
        if (activo) {
          setError(errorApi.codigo ? errorApi.message : 'No se pudo cargar el catálogo.')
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

  return (
    <>
      <section className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <h2>Nuestra historia</h2>
          <p className="mb-0">
            Desde hace más de 20 años, en Pan del Sur trabajamos
            con pasión para llevar la magia del pan artesanal a
            miles de familias y locales. Con base en San Bernardo,
            producimos más de 15.000 unidades diarias combinando
            tradición, sabor e innovación digital en cada horneada.
          </p>
        </div>
      </section>

      <section className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <h2>Tiendas y sucursales</h2>
          <p>Conoce nuestras plantas y puntos de distribución:</p>
          <ul className="mb-0">
            <li>
              <strong>Planta Central San Bernardo: </strong>
              Av. Industrial 1200, San Bernardo.
            </li>
            <li>
              <strong>Sucursal Santiago Centro: </strong>
              Av. Matta 450, Santiago.
            </li>
            <li>
              <strong>Sucursal Providencia: </strong>
              Av. Holanda 123, Providencia.
            </li>
          </ul>
        </div>
      </section>

      {puedeComprar ? (
        <TiendaCompra
          productos={productos}
          cargando={cargando}
          errorCatalogo={error}
          onCompra={(detalles) => {
            const cantidades = new Map(detalles.map(({ productoId, cantidad }) => [
              productoId, cantidad,
            ]))

            setProductos((actuales) => actuales.map((producto) => {
              const cantidad = cantidades.get(producto.id)
              if (!cantidad) return producto

              return { ...producto, stock: Math.max(0, producto.stock - cantidad) }
            }))
          }}
        />
      ) : (
        <section className="mb-4">
          <div className="card border-0 shadow-sm mb-3">
            <div className="card-body p-4">
              <h2>Catálogo y cotizador</h2>
              <p className="mb-0">Ingresa la cantidad para consultar el costo estimado.</p>
            </div>
          </div>

          {cargando && <p role="status">Cargando catálogo…</p>}
          {error && <p className="alert alert-danger" role="alert">{error}</p>}
          {!cargando && !error && productos.length === 0 && (
            <p role="status">El catálogo está vacío.</p>
          )}

          {!cargando && !error && (
            <div className="row g-3">
              {productos.map((producto) => (
                <div className="col-12 col-md-6 col-xl-4" key={producto.id}>
                  <TarjetaCotizador producto={producto} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <h2>Nuestros servicios</h2>
          <ul className="mb-0">
            <li>
              Envío diario y trazabilidad asegurada a locales comerciales
              en la Región Metropolitana.
            </li>
            <li>
              Inspección y control de calidad bajo normas de inocuidad alimentaria.
            </li>
            <li>Devolución garantizada en caso de lote no conforme.</li>
          </ul>
        </div>
      </section>
    </>
  )
}

export default Inicio