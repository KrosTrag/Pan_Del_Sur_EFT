import regiones from '../data/regionesComunas.json'

const camposTexto = [
  ['run', 'RUN sin puntos ni guion', 9, 'off'],
  ['apellidos', 'Apellidos', 100, 'family-name'],
  ['direccion', 'Dirección', 300, 'street-address'],
]

function comunasDe(region) {
  return regiones.find((item) => item.nombre === region)?.comunas ?? []
}

function tieneRunValido(run) {
  if (!/^[1-9]\d{5,7}[\dK]$/.test(run)) return false

  let suma = 0
  let factor = 2

  for (let indice = run.length - 2; indice >= 0; indice -= 1) {
    suma += Number(run[indice]) * factor
    factor = factor === 7 ? 2 : factor + 1
  }

  const resto = 11 - suma % 11
  const digito = resto === 11 ? '0' : resto === 10 ? 'K' : String(resto)
  return digito === run.at(-1)
}

export function validarPerfilUsuario(datos) {
  const errores = {}

  if (!tieneRunValido(datos.run.trim().toUpperCase())) {
    errores.run = 'Ingresa un RUN válido, sin puntos ni guion.'
  }

  for (const [campo, , maximo] of camposTexto.slice(1)) {
    const valor = datos[campo].trim()
    if (!valor || valor.length > maximo) {
      errores[campo] = `Completa este campo con hasta ${maximo} caracteres.`
    }
  }

  if (!regiones.some((region) => region.nombre === datos.region)) {
    errores.region = 'Selecciona una región.'
  }

  if (!comunasDe(datos.region).includes(datos.comuna)) {
    errores.comuna = 'Selecciona una comuna de la región elegida.'
  }

  return errores
}

function MensajeCampo({ campo, errores }) {
  return errores[campo] ? (
    <p id={`usuario-${campo}-error`} className="small fw-semibold mt-1 mb-0" role="alert">
      {errores[campo]}
    </p>
  ) : null
}

export default function CamposPerfilUsuario({ region, errores, propiedadesCampo }) {
  const comunas = comunasDe(region)
  const propiedadesComuna = propiedadesCampo('comuna')

  return (
    <>
      {camposTexto.filter(([campo]) => campo !== 'apellidos').map(([campo, etiqueta, maximo, autocomplete]) => (
        <div className="col-12 col-md-6" key={campo}>
          <label htmlFor={`usuario-${campo}`} className="form-label">{etiqueta}</label>
          <input
            {...propiedadesCampo(campo)}
            className="form-control"
            maxLength={maximo}
            autoComplete={autocomplete}
            required
          />
          <MensajeCampo campo={campo} errores={errores} />
        </div>
      ))}

      <div className="col-12 col-md-6">
        <label htmlFor="usuario-region" className="form-label">Región</label>
        <select {...propiedadesCampo('region')} className="form-select" required>
          <option value="">Selecciona una región</option>
          {regiones.map(({ nombre }) => (
            <option key={nombre} value={nombre}>{nombre}</option>
          ))}
        </select>
        <MensajeCampo campo="region" errores={errores} />
      </div>

      <div className="col-12 col-md-6">
        <label htmlFor="usuario-comuna" className="form-label">Comuna</label>
        <select
          {...propiedadesComuna}
          className="form-select"
          disabled={propiedadesComuna.disabled || !region}
          required
        >
          <option value="">{region ? 'Selecciona una comuna' : 'Selecciona primero la región'}</option>
          {comunas.map((comuna) => (
            <option key={comuna} value={comuna}>{comuna}</option>
          ))}
        </select>
        <MensajeCampo campo="comuna" errores={errores} />
      </div>
    </>
  )
}