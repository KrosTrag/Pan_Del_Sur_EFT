/* global describe, it, expect, beforeEach, afterEach, spyOn */

import { act } from 'react'
import { createRoot } from 'react-dom/client'
import DevolucionDetalle from '../src/pages/DevolucionDetalle.jsx'
import ReporteVentas from '../src/pages/ReporteVentas.jsx'
import TiendaCompra from '../src/pages/TiendaCompra.jsx'
import { validarPerfilUsuario } from '../src/pages/CamposPerfilUsuario.jsx'

describe('Funciones de la EFT', () => {
  let contenedor
  let root

  beforeEach(() => {
    window.IS_REACT_ACT_ENVIRONMENT = true
    contenedor = document.createElement('div')
    document.body.appendChild(contenedor)
    root = createRoot(contenedor)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    contenedor.remove()
  })

  async function mostrar(componente) {
    await act(async () => root.render(componente))
  }

  async function pulsar(texto) {
    const boton = [...contenedor.querySelectorAll('button')]
      .find((elemento) => elemento.textContent.trim() === texto)

    if (!boton) throw new Error(`No encontré el botón ${texto}.`)

    await act(async () => boton.click())
  }

  async function ingresarFecha(id, valor) {
    const campo = contenedor.querySelector(`#${id}`)
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set

    await act(async () => {
      setter.call(campo, valor)
      campo.dispatchEvent(new Event('input', { bubbles: true }))
    })
  }

  it('confirma una compra por el alias y muestra la boleta', async () => {
    const fetchSimulado = spyOn(window, 'fetch').and.resolveTo(
      Response.json({ id: 7, total: 1200 }, { status: 201 }),
    )
    const comprasConfirmadas = []

    await mostrar(
      <TiendaCompra
        productos={[{ id: 3, nombre: 'Marraqueta', precio: 1200, stock: 2 }]}
        cargando={false}
        errorCatalogo=""
        onCompra={(detalles) => comprasConfirmadas.push(detalles)}
      />,
    )

    await pulsar('Agregar al carrito')
    await pulsar('Confirmar compra')

    const [url, opciones] = fetchSimulado.calls.mostRecent().args
    expect(url).toBe('/api/v1/ventas/ordenes/checkout')
    expect(opciones.method).toBe('POST')
    expect(JSON.parse(opciones.body)).toEqual({
      detalles: [{ productoId: 3, cantidad: 1 }],
    })
    expect(comprasConfirmadas).toEqual([[{ productoId: 3, cantidad: 1 }]])
    expect(contenedor.textContent).toContain('Boleta #7')
    expect(contenedor.textContent).toContain('Tu carrito está vacío.')
  })

  it('rechaza un rango invertido antes de consultar la API', async () => {
    const fetchSimulado = spyOn(window, 'fetch')

    await mostrar(<ReporteVentas />)
    await ingresarFecha('ventas-desde', '2026-12-06')
    await ingresarFecha('ventas-hasta', '2026-12-05')
    await pulsar('Consultar ventas')

    expect(fetchSimulado).not.toHaveBeenCalled()
    expect(contenedor.querySelector('[role="alert"]').textContent)
      .toContain('igual o posterior')
  })

  it('muestra los tres montos que devuelve el reporte', async () => {
    const fetchSimulado = spyOn(window, 'fetch').and.resolveTo(Response.json({
      desde: '2026-12-05',
      hasta: '2026-12-05',
      ventasBrutas: 6700,
      devoluciones: 1200,
      ventasNetas: 5500,
    }))

    await mostrar(<ReporteVentas />)
    await ingresarFecha('ventas-desde', '2026-12-05')
    await ingresarFecha('ventas-hasta', '2026-12-05')
    await pulsar('Consultar ventas')

    const [url, opciones] = fetchSimulado.calls.mostRecent().args
    expect(url).toBe('/api/v1/reportes/ventas?desde=2026-12-05&hasta=2026-12-05')
    expect(opciones.method).toBe('GET')
    expect([...contenedor.querySelectorAll('td')].map((celda) => celda.textContent))
      .toEqual(['$6.700', '$1.200', '$5.500'])
  })

  it('muestra la cantidad devuelta y retira el formulario de esa línea', async () => {
    await mostrar(
      <DevolucionDetalle
        detalle={{
          id: 5,
          nombreProducto: 'Marraqueta',
          cantidad: 2,
          cantidadDevuelta: 1,
          fechaDevolucion: '2026-12-05T22:28:32',
        }}
        bloqueado={false}
        onDevolver={() => {}}
      />,
    )

    expect(contenedor.textContent).toContain('Unidades devueltas: 1')
    expect(contenedor.querySelector('form')).toBeNull()
  })

  it('valida el dígito del RUN y la comuna de la región seleccionada', () => {
    const perfil = {
      run: '123456785',
      apellidos: 'Prueba EFT',
      direccion: 'Dirección de prueba 123',
      region: 'Región Metropolitana de Santiago',
      comuna: 'San Bernardo',
    }

    expect(validarPerfilUsuario(perfil)).toEqual({})
    expect(validarPerfilUsuario({ ...perfil, run: '123456784' }).run).toBeDefined()
    expect(validarPerfilUsuario({ ...perfil, comuna: 'Punta Arenas' }).comuna).toBeDefined()
  })
})