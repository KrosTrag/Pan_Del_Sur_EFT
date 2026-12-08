import { api } from './api.js'

const RUTA = '/catalogo/productos'

export function listarProductos() {
  return api(RUTA)
}

export function buscarProducto(id) {
  return api(`${RUTA}/${id}`)
}

export function crearProducto(datos) {
  return api(RUTA, { method: 'POST', body: datos })
}

export function actualizarProducto(id, datos) {
  return api(`${RUTA}/${id}`, { method: 'PUT', body: datos })
}

export function eliminarProducto(id) {
  return api(`${RUTA}/${id}`, { method: 'DELETE' })
}