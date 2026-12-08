import { api, guardarTokenAcceso } from './api.js'

const CABECERAS_SESION = { 'X-PanDelSur-Session': '1' }

let renovacionEnCurso = null

export async function iniciarSesion(correo, contrasena) {
  const sesion = await api('/sesion/login', {
    method: 'POST',
    headers: CABECERAS_SESION,
    body: { correo: correo.trim(), contrasena },
    usarToken: false,
  })

  guardarTokenAcceso(sesion.token)
  return sesion.usuario
}

export function renovarSesion() {
  if (renovacionEnCurso === null) {
    renovacionEnCurso = api('/sesion/renovar', {
      method: 'POST',
      headers: CABECERAS_SESION,
      usarToken: false,
    })
      .then((sesion) => {
        guardarTokenAcceso(sesion.token)
        return sesion.usuario
      })
      .catch((error) => {
        if (error.codigo === 401) {
          guardarTokenAcceso(null)
          return null
        }

        throw error
      })
      .finally(() => {
        renovacionEnCurso = null
      })
  }

  return renovacionEnCurso
}

export async function cerrarSesion() {
  await api('/sesion/logout', {
    method: 'POST',
    headers: CABECERAS_SESION,
    usarToken: false,
  })

  guardarTokenAcceso(null)
}