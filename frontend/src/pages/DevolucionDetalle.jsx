import { useState } from 'react'

export default function DevolucionDetalle({ detalle, bloqueado, onDevolver }) {
  const [cantidad, setCantidad] = useState('1')
  const [error, setError] = useState('')
  const idCantidad = `devolver-cantidad-${detalle.id}`

  if (detalle.fechaDevolucion) {
    return (
      <span className="fw-semibold">
        Unidades devueltas: {detalle.cantidadDevuelta}
      </span>
    )
  }

  async function registrar(evento) {
    evento.preventDefault()
    setError('')

    if (bloqueado) return

    const valor = Number(cantidad)
    if (!Number.isInteger(valor) || valor < 1 || valor > detalle.cantidad) {
      setError(`Ingresa una cantidad entera entre 1 y ${detalle.cantidad}.`)
      return
    }

    if (!window.confirm(`¿Devolver ${valor} de ${detalle.nombreProducto}?`)) {
      return
    }

    await onDevolver(detalle, valor)
  }

  return (
    <form onSubmit={registrar} noValidate className="mt-2">
      <label htmlFor={idCantidad} className="form-label small mb-1">
        Cantidad a devolver de {detalle.nombreProducto}
      </label>

      <div className="d-flex flex-wrap gap-2">
        <input
          id={idCantidad}
          className="form-control form-control-sm w-auto"
          type="number"
          min={1}
          max={detalle.cantidad}
          step={1}
          value={cantidad}
          disabled={bloqueado}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${idCantidad}-error` : undefined}
          onChange={(evento) => {
            setCantidad(evento.target.value)
            setError('')
          }}
        />
        <button type="submit" className="btn btn-sm" disabled={bloqueado}>
          Registrar devolución
        </button>
      </div>

      {error && (
        <p id={`${idCantidad}-error`} className="small fw-semibold mt-1 mb-0" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}