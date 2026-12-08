import { api } from './api.js'

const RUTA = '/catalogo/categorias'

export function listarCategorias() {
  return api(RUTA)
}

export function crearCategoria(nombre) {
  return api(RUTA, {
    method: 'POST',
    body: { nombre },
  })
}

export function actualizarCategoria(id, nombre) {
  return api(`${RUTA}/${id}`, {
    method: 'PUT',
    body: { nombre },
  })
}

export function eliminarCategoria(id) {
  return api(`${RUTA}/${id}`, {
    method: 'DELETE',
  })
}