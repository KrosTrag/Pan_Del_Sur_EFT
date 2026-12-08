import { api } from './api.js'

const RUTA = '/ventas/ordenes'

export function listarBoletas() {
  return api(RUTA)
}

export function buscarBoleta(id) {
  return api(`${RUTA}/${id}`)
}

export function crearBoleta(datos) {
  return api(RUTA, { method: 'POST', body: datos })
}

export function actualizarBoleta(id, datos) {
  return api(`${RUTA}/${id}`, { method: 'PUT', body: datos })
}

export function eliminarBoleta(id) {
  return api(`${RUTA}/${id}`, { method: 'DELETE' })
}

export function agregarDetalle(boletaId, datos) {
  return api(`${RUTA}/${boletaId}/detalles`, {
    method: 'POST',
    body: datos,
  })
}

export function actualizarDetalle(boletaId, detalleId, datos) {
  return api(`${RUTA}/${boletaId}/detalles/${detalleId}`, {
    method: 'PUT',
    body: datos,
  })
}

export function eliminarDetalle(boletaId, detalleId) {
  return api(`${RUTA}/${boletaId}/detalles/${detalleId}`, {
    method: 'DELETE',
  })
}