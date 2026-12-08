const BASE_API = '/api/v1'

let tokenAcceso = null

export function guardarTokenAcceso(token) {
  tokenAcceso = token
}

export async function api(ruta, opciones = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    usarToken = true,
  } = opciones

  const cabeceras = new Headers(headers)
  cabeceras.set('Accept', 'application/json')

  if (body !== undefined) {
    cabeceras.set('Content-Type', 'application/json')
  }

  if (usarToken && tokenAcceso) {
    cabeceras.set('Authorization', `Bearer ${tokenAcceso}`)
  }

  const respuesta = await fetch(`${BASE_API}${ruta}`, {
    method,
    headers: cabeceras,
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (respuesta.status === 204) {
    return null
  }

  const tipoContenido = respuesta.headers.get('Content-Type') ?? ''
  const datos = tipoContenido.includes('json') ? await respuesta.json() : null

  if (!respuesta.ok) {
    const error = new Error(datos?.mensaje ?? `La API respondió con error ${respuesta.status}.`)
    error.codigo = respuesta.status
    throw error
  }

  return datos
}