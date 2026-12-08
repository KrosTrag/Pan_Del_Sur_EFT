import { api } from './api.js'

export function devolverProducto(boletaId, detalleId, cantidad) {
  return api(`/ventas/ordenes/${boletaId}/devoluciones`, {
    method: 'POST',
    body: { detalleId, cantidad },
  })
}