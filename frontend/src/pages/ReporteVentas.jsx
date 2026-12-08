import { useState } from 'react'
import { consultarVentas } from '../services/reportes.js'

const pesosChilenos = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
})

export default function ReporteVentas() {
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [resultado, setResultado] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  function cambiarFecha(actualizar, valor) {
    actualizar(valor)
    setResultado(null)
    setError('')
  }

  async function generarReporte(evento) {
    evento.preventDefault()
    setResultado(null)
    setError('')

    if (!desde || !hasta) {
      setError('Selecciona la fecha de inicio y la fecha de término.')
      return
    }

    if (desde > hasta) {
      setError('La fecha de término debe ser igual o posterior a la de inicio.')
      return
    }

    setCargando(true)

    try {
      setResultado(await consultarVentas(desde, hasta))
    } catch (fallo) {
      setError(fallo.message || 'No se pudo cargar el reporte de ventas.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <section className="border-top pt-4 mt-4" aria-labelledby="titulo-reporte-ventas">
      <h3 id="titulo-reporte-ventas" className="h5">Reporte de ventas</h3>

      <form onSubmit={generarReporte} noValidate>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label className="form-label" htmlFor="ventas-desde">Desde</label>
            <input
              id="ventas-desde"
              className="form-control"
              type="date"
              value={desde}
              required
              disabled={cargando}
              onChange={(evento) => cambiarFecha(setDesde, evento.target.value)}
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label" htmlFor="ventas-hasta">Hasta</label>
            <input
              id="ventas-hasta"
              className="form-control"
              type="date"
              value={hasta}
              required
              disabled={cargando}
              onChange={(evento) => cambiarFecha(setHasta, evento.target.value)}
            />
          </div>
        </div>

        <button className="btn mt-3" type="submit" disabled={cargando}>
          {cargando ? 'Consultando…' : 'Consultar ventas'}
        </button>
      </form>

      {error && <p className="alert mt-3 mb-0" role="alert">{error}</p>}

      {resultado && (
        <div className="table-responsive mt-3">
          <table className="table align-middle mb-0">
            <caption>Período del {resultado.desde} al {resultado.hasta}</caption>
            <thead>
              <tr>
                <th scope="col">Ventas brutas</th>
                <th scope="col">Devoluciones</th>
                <th scope="col">Ventas netas</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{pesosChilenos.format(resultado.ventasBrutas)}</td>
                <td>{pesosChilenos.format(resultado.devoluciones)}</td>
                <td>{pesosChilenos.format(resultado.ventasNetas)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}