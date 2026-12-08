import { api } from './api.js'

const RUTA = '/administracion/usuarios'

export function listarUsuarios() {
  return api(RUTA)
}

export function crearUsuario(datos) {
  return api(RUTA, { method: 'POST', body: datos })
}

export function actualizarUsuario(id, datos) {
  return api(`${RUTA}/${id}`, { method: 'PUT', body: datos })
}

export function eliminarUsuario(id) {
  return api(`${RUTA}/${id}`, { method: 'DELETE' })
}