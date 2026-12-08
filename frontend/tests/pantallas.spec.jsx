import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import Inicio from '../src/pages/Inicio.jsx'
import ProductosIngredientes from '../src/pages/ProductosIngredientes.jsx'
import Trazabilidad from '../src/pages/Trazabilidad.jsx'
import Reportes from '../src/pages/Reportes.jsx'

describe('Pantallas restantes de Pan del Sur', () => {
  let contenedor
  let root
  let almacenamiento

  beforeEach(() => {
    window.IS_REACT_ACT_ENVIRONMENT = true
    almacenamiento = new Map()

    spyOn(Storage.prototype, 'getItem').and.callFake(
      (clave) => almacenamiento.get(String(clave)) ?? null,
    )

    spyOn(Storage.prototype, 'setItem').and.callFake(
      (clave, valor) => almacenamiento.set(String(clave), String(valor)),
    )

    contenedor = document.createElement('div')
    document.body.appendChild(contenedor)
    root = createRoot(contenedor)
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })

    contenedor.remove()
  })

  async function mostrar(componente) {
    await act(async () => {
      root.render(componente)
    })
  }

  async function cambiar(selector, valor) {
    const elemento = contenedor.querySelector(selector)

    if (!elemento) {
      throw new Error(`No se encontró ${selector}`)
    }

    const esSelect = elemento instanceof HTMLSelectElement
    const prototipo = esSelect
      ? HTMLSelectElement.prototype
      : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(prototipo, 'value').set

    await act(async () => {
      setter.call(elemento, valor)
      elemento.dispatchEvent(
        new Event(esSelect ? 'change' : 'input', { bubbles: true }),
      )
    })
  }

  async function enviar() {
    await act(async () => {
      contenedor.querySelector('form').dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
    })
  }

  async function pulsar(texto) {
    const boton = [...contenedor.querySelectorAll('button')].find(
      (elemento) => elemento.textContent.trim() === texto,
    )

    if (!boton) {
      throw new Error(`No se encontró el botón ${texto}`)
    }

    await act(async () => {
      boton.click()
    })
  }

  function productosDePrueba() {
    return [
      ['Pan amasado', 1500],
      ['Pan de molde', 2200],
      ['Marraqueta', 1200],
      ['Hallulla', 1000],
      ['Pastel de manzana', 6500],
      ['Queque de vainilla', 5500],
    ].map(([nombre, precio], indice) => ({
      id: indice + 1,
      codigo: `PR00${indice + 1}`,
      nombre,
      precio,
      stock: 10,
      tiempoProduccionMinutos: 30,
      categoria: { id: 1, nombre: 'Pan' },
    }))
  }

  function respuestaJson(datos, status = 200) {
    return Promise.resolve({
      status,
      ok: status >= 200 && status < 300,
      headers: new Headers({ 'Content-Type': 'application/json' }),
      json: () => Promise.resolve(datos),
    })
  }

  function simularCatalogoApi(productos = productosDePrueba()) {
    return spyOn(window, 'fetch').and.callFake((solicitud, opciones = {}) => {
      const url = new URL(String(solicitud), window.location.origin)
      const metodo = opciones.method ?? 'GET'

      if (url.pathname === '/api/v1/catalogo/productos' && metodo === 'GET') {
        return respuestaJson(productos)
      }

      if (url.pathname === '/api/v1/catalogo/categorias' && metodo === 'GET') {
        return respuestaJson([{ id: 1, nombre: 'Pan' }])
      }

      if (url.pathname === '/api/v1/catalogo/productos' && metodo === 'POST') {
        const datos = JSON.parse(opciones.body)

        if (productos.some((producto) => producto.codigo === datos.codigo)) {
          return respuestaJson(
            { mensaje: 'Ya existe un producto con ese código.' },
            409,
          )
        }

        return respuestaJson({
          ...datos,
          id: 99,
          categoria: { id: datos.categoriaId, nombre: 'Pan' },
        }, 201)
      }

      return Promise.reject(
        new Error(`Solicitud inesperada en la prueba: ${metodo} ${url.pathname}`),
      )
    })
  }

  async function completarProducto(codigo, nombre, precio) {
    await cambiar('#productos-codigo', codigo)
    await cambiar('#productos-nombre', nombre)
    await cambiar('#productos-categoriaId', '1')
    await cambiar('#productos-tiempoProduccionMinutos', '30')
    await cambiar('#productos-precio', precio)
    await cambiar('#productos-stock', '10')
  }

  it('13. Inicio carga tres productos de la API y calcula la cotización', async () => {
    simularCatalogoApi(productosDePrueba().slice(0, 3))

    await mostrar(
      <MemoryRouter>
        <Inicio />
      </MemoryRouter>,
    )

    expect(contenedor.querySelectorAll('article').length).toBe(3)
    await cambiar('#cantidad-1', '2')

    const total = (3000).toLocaleString('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    })

    expect(contenedor.querySelector('article').textContent).toContain(total)
  })

  it('14. El catálogo lista productos de la API y permite buscar', async () => {
    simularCatalogoApi()

    await mostrar(<ProductosIngredientes />)
    expect(contenedor.querySelectorAll('tbody tr').length).toBe(6)

    await cambiar('#productos-buscar', 'Marraqueta')

    expect(contenedor.querySelectorAll('tbody tr').length).toBe(1)
    expect(contenedor.querySelector('tbody').textContent).toContain('Marraqueta')
  })

  it('15. El catálogo muestra el conflicto si la API rechaza un código duplicado', async () => {
    const fetchSimulado = simularCatalogoApi()

    await mostrar(<ProductosIngredientes />)
    await completarProducto('PR001', 'Producto repetido', '1000')
    await enviar()

    const [url, opciones] = fetchSimulado.calls.mostRecent().args
    expect(url).toBe('/api/v1/catalogo/productos')
    expect(opciones.method).toBe('POST')
    expect(contenedor.querySelector('[role="alert"]').textContent)
      .toContain('Ya existe un producto con ese código.')
    expect(contenedor.querySelectorAll('tbody tr').length).toBe(6)
  })

  it('16. El catálogo envía el alta y muestra el producto devuelto por la API', async () => {
    const fetchSimulado = simularCatalogoApi()

    await mostrar(<ProductosIngredientes />)
    await completarProducto('PR999', 'Pan integral', '1800')
    await enviar()

    const [url, opciones] = fetchSimulado.calls.mostRecent().args
    expect(url).toBe('/api/v1/catalogo/productos')
    expect(opciones.method).toBe('POST')
    expect(JSON.parse(opciones.body)).toEqual({
      codigo: 'PR999',
      nombre: 'Pan integral',
      categoriaId: 1,
      tiempoProduccionMinutos: 30,
      precio: 1800,
      stock: 10,
    })
    expect(contenedor.querySelectorAll('tbody tr').length).toBe(7)
    expect(contenedor.querySelector('tbody').textContent).toContain('Pan integral')
  })

  it('17. Ingredientes muestra ocho registros y detecta bajo stock', async () => {
    simularCatalogoApi()

    await mostrar(<ProductosIngredientes />)
    await pulsar('Ingredientes')

    expect(contenedor.querySelectorAll('tbody tr').length).toBe(8)

    const filaMantequilla = [...contenedor.querySelectorAll('tbody tr')]
      .find((fila) => fila.textContent.includes('Mantequilla'))

    expect(filaMantequilla.textContent).toContain('Bajo stock')
  })

  it('18. Trazabilidad encuentra el lote por su insumo', async () => {
    await mostrar(<Trazabilidad />)
    await cambiar('#buscar-lote', 'HAR-20260920-A')
    await enviar()

    expect(contenedor.textContent).toContain('LOT-20261012-001')
    expect(contenedor.textContent).toContain('Molinos del Centro')
    expect(contenedor.textContent).toContain('Supermercados San Bernardo')
  })

  it('19. Trazabilidad consulta inspecciones guardadas y sus nombres', async () => {
    almacenamiento.set(
      'pan-del-sur-inspecciones',
      JSON.stringify([
        {
          id: 'inspeccion-prueba',
          lote: 'LOT-NUEVO-001',
          producto: 'producto-nuevo',
          productoNombre: 'Pan especial',
          fechaInspeccion: '2026-10-18',
          tecnico: 'Ana Perez',
          pesoEspecificado: '',
          pesoRegistrado: '',
          humedad: '37',
          color: '',
          textura: '',
          sabor: '',
          resultado: 'Conforme',
          observaciones: '',
          fechaRegistro: '2026-10-18T12:00:00Z',
        },
      ]),
    )

    await mostrar(<Trazabilidad />)
    await cambiar('#buscar-lote', 'lot-nuevo-001')
    await enviar()

    expect(contenedor.textContent).toContain('Pan especial')
    expect(contenedor.textContent).toContain('Ana Perez')
    expect(contenedor.textContent).toContain('Conforme')
    expect(contenedor.textContent).not.toContain('Molinos del Centro')
  })

  it('20. Reportes rechaza un período invertido', async () => {
    await mostrar(<Reportes />)
    await cambiar('#inicio', '2026-10-20')
    await cambiar('#fin', '2026-10-01')
    await enviar()

    expect(contenedor.querySelector('#error-fin').textContent)
      .toContain('Debe ser igual o posterior al inicio')
  })

  it('21. Reportes muestra solo órdenes dentro del período', async () => {
    almacenamiento.set(
      'pan-del-sur-ordenes',
      JSON.stringify([
        {
          id: 'orden-dentro',
          codigo: 'PR001',
          producto: 'pan_amasado',
          cantidad: 10,
          pesoUnidad: 60,
          fechaProduccion: '2026-10-15',
          estado: 'Programado',
          prioridad: 'Media',
        },
        {
          id: 'orden-fuera',
          codigo: 'PR002',
          producto: 'pan_molde',
          cantidad: 20,
          pesoUnidad: 45,
          fechaProduccion: '2026-11-15',
          estado: 'Programado',
          prioridad: 'Alta',
        },
      ]),
    )

    await mostrar(<Reportes />)
    await cambiar('#inicio', '2026-10-01')
    await cambiar('#fin', '2026-10-31')
    await enviar()

    const filas = contenedor.querySelectorAll('tbody tr')

    expect(filas.length).toBe(1)
    expect(filas[0].textContent).toContain('Pan amasado')
    expect(filas[0].textContent).not.toContain('Pan de molde')
  })

  it('22. Reporte de ingredientes muestra existencias sin filtro de fechas', async () => {
    await mostrar(<Reportes />)
    await cambiar('#tipo-reporte', 'ingredientes')
    await enviar()

    expect(contenedor.querySelector('#inicio')).toBeNull()
    expect(contenedor.querySelectorAll('tbody tr').length).toBe(8)
    expect(contenedor.querySelector('tbody').textContent).toContain('Bajo stock')
  })
})