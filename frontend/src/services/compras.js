import { api } from './api.js'

export function confirmarCompra(detalles) {
  return api('/ventas/ordenes/checkout', {
    method: 'POST',
    body: { detalles },
  })
}