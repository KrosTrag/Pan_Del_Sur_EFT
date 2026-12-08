import { api } from './api.js'

export function consultarVentas(desde, hasta) {
  const parametros = new URLSearchParams({ desde, hasta })
  return api(`/reportes/ventas?${parametros}`)
}