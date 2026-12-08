/* ═══════════════════════════════════════════════════════════════
   Dashboard.test.tsx — LA TABLA DE INSCRIPTOS CON LA API SIMULADA
   ───────────────────────────────────────────────────────────────
   PARA EXPONER:
   El Dashboard hace cuatro pedidos al cargar: cohortes, carreras,
   resumen y la página de legajos. El fetch simulado contesta cada
   uno según la URL, como lo haría el back, con 2 legajos. El test
   comprueba que la tabla los dibuja con su apellido y su estado, y
   que la página se pidió para la cohorte que quedó elegida.
   ═══════════════════════════════════════════════════════════════ */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type {
  Cohorte,
  EstadoLegajo,
  LegajoItem,
  Paginado,
  ResumenLegajos,
} from '../../shared/api/tipos'
import Dashboard from './Dashboard'

const COHORTE: Cohorte = {
  id: 'c0000000-0000-4000-8000-000000002026',
  anio: 2026,
  numero: 1,
  nombre: 'Cohorte 2026',
  inscripcionAbierta: true,
  fechaInicio: '2026-04-01',
  proximaApertura: null,
}

function legajo(datos: Partial<LegajoItem> & Pick<LegajoItem, 'id' | 'apellido' | 'estado'>): LegajoItem {
  return {
    codigoSeguimiento: 'ABCD1234',
    numeroLegajo: null,
    nombre: 'Prueba',
    dni: '30111222',
    email: 'prueba@example.com',
    cohorte: 'Cohorte 2026',
    carreras: ['Maestría en Tecnología Informática'],
    solicitaBeca: false,
    tipoBeca: null,
    documentosCargados: 5,
    documentosRequeridos: 5,
    fechaInscripcion: '2026-11-03T14:20:00Z',
    ...datos,
  }
}

const PAGINA: Paginado<LegajoItem> = {
  items: [
    legajo({ id: 'l1', apellido: 'Rodríguez', nombre: 'Ana Laura', estado: 'PENDIENTE' }),
    legajo({ id: 'l2', apellido: 'Gómez', nombre: 'Valeria', estado: 'ACTIVO', numeroLegajo: '26-001-003' }),
  ],
  total: 2,
  page: 1,
  size: 20,
}

const NINGUNO: Record<EstadoLegajo, number> = {
  BORRADOR: 0,
  PENDIENTE: 0,
  EN_REVISION: 0,
  OBSERVADO: 0,
  COMPLETADO: 0,
  ACTIVO: 0,
  VENCIDO: 0,
  RECHAZADO: 0,
  BAJA: 0,
  GRADUADO: 0,
}

const RESUMEN: ResumenLegajos = {
  total: 2,
  porEstado: { ...NINGUNO, PENDIENTE: 1, ACTIVO: 1 },
  conBeca: 0,
  beca30: 0,
  beca100: 0,
}

function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** El "back" del test: contesta según la URL, como los endpoints reales. */
function simularApi() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (entrada) => {
    const url = String(entrada)
    if (url === '/api/v1/cohortes') return respuestaJson([COHORTE])
    if (url === '/api/v1/carreras') return respuestaJson([])
    if (url.startsWith('/api/v1/legajos/resumen')) return respuestaJson(RESUMEN)
    if (url.startsWith('/api/v1/legajos?')) return respuestaJson(PAGINA)
    return respuestaJson({ statusCode: 404, error: 'NOT_FOUND', message: `Sin simular: ${url}` }, 404)
  })
}

function dibujarDashboard() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/coordinador']}>
        <Dashboard />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Dashboard', () => {
  it('con 2 legajos de la API, dibuja la tabla con sus apellidos y estados', async () => {
    const fetchSimulado = simularApi()
    dibujarDashboard()

    const rodriguez = (await screen.findByText('Rodríguez, Ana Laura')).closest('tr')
    const gomez = screen.getByText('Gómez, Valeria').closest('tr')
    expect(rodriguez).not.toBeNull()
    expect(gomez).not.toBeNull()
    expect(within(rodriguez as HTMLElement).getByText('Pendiente')).toBeInTheDocument()
    expect(within(gomez as HTMLElement).getByText('Activo')).toBeInTheDocument()
    expect(within(gomez as HTMLElement).getByText('26-001-003')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 2 de 2 inscriptos')).toBeInTheDocument()

    // La página se pidió para la cohorte abierta, la que el dashboard elige sola.
    const pedidoDeLegajos = fetchSimulado.mock.calls
      .map(([entrada]) => String(entrada))
      .find((url) => url.startsWith('/api/v1/legajos?'))
    expect(pedidoDeLegajos).toContain(`cohorte=${COHORTE.id}`)
    expect(pedidoDeLegajos).toContain('page=1')
  })
})
