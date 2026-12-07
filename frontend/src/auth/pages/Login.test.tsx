/* ═══════════════════════════════════════════════════════════════
   Login.test.tsx — EL LOGIN, DE PUNTA A PUNTA DEL LADO DEL FRONT
   ───────────────────────────────────────────────────────────────
   PARA EXPONER:
   Se dibuja el Login con todo lo que usa de verdad (AuthProvider,
   TanStack Query, el router y el cliente de la API). Lo único
   simulado es fetch: la "respuesta del back" la escribe el test.
   Así el test no depende de que el back, la base y Docker estén
   levantados, corre en milisegundos y siempre da lo mismo; y puede
   probar casos difíciles de armar con el back real (un 401, o un
   pedido que todavía no volvió).

   Lo que el back hace con el login (bcrypt, JWT) ya lo prueban los
   tests de pytest; acá se prueba lo que hace la pantalla con la
   respuesta.
   ═══════════════════════════════════════════════════════════════ */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import AuthProvider from '../../shared/auth/AuthProvider'
import type { RespuestaLogin, Usuario } from '../../shared/api/tipos'
import Login from './Login'

const EMAIL = 'coordinadora@frlp.utn.edu.ar'
const CLAVE = 'una-clave-de-prueba'

const COORDINADORA: Usuario = {
  id: '6f1c2d3e-0000-4000-8000-000000000001',
  email: EMAIL,
  nombre: 'María González',
  rol: 'COORDINADOR',
}

const LOGIN_OK: RespuestaLogin = {
  accessToken: 'token-de-prueba',
  tokenType: 'bearer',
  expiraEn: 28800,
  usuario: COORDINADORA,
}

/** Una respuesta del back con cuerpo JSON, como la que devolvería FastAPI. */
function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** El Login en /login, con un "dashboard" de mentira en /coordinador para ver si navega. */
function dibujarLogin() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/coordinador" element={<p>Pantalla del dashboard</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function ingresar(user: UserEvent) {
  await user.type(screen.getByLabelText('Correo electrónico'), EMAIL)
  await user.type(screen.getByLabelText('Contraseña'), CLAVE)
  await user.click(screen.getByRole('button', { name: 'Ingresar' }))
}

describe('Login', () => {
  it('con credenciales válidas guarda la sesión y navega al dashboard', async () => {
    const fetchSimulado = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuestaJson(LOGIN_OK))
    const user = userEvent.setup()
    dibujarLogin()

    await ingresar(user)

    expect(await screen.findByText('Pantalla del dashboard')).toBeInTheDocument()

    // Pidió POST /api/v1/auth/login con lo que escribió el usuario.
    const [url, opciones] = fetchSimulado.mock.calls[0]
    expect(url).toBe('/api/v1/auth/login')
    expect(opciones?.method).toBe('POST')
    expect(JSON.parse(String(opciones?.body))).toEqual({ email: EMAIL, password: CLAVE })

    // Sin "Recordarme", la sesión va a sessionStorage (y no a localStorage).
    expect(JSON.parse(sessionStorage.getItem('posgrado.sesion') ?? 'null')).toEqual({
      token: 'token-de-prueba',
      usuario: COORDINADORA,
    })
    expect(localStorage.getItem('posgrado.sesion')).toBeNull()
  })

  it('con un 401 muestra el mensaje del back y no navega', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      respuestaJson(
        {
          statusCode: 401,
          error: 'UNAUTHORIZED',
          message: 'Email o contraseña incorrectos',
          field: null,
        },
        401,
      ),
    )
    const user = userEvent.setup()
    dibujarLogin()

    await ingresar(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Email o contraseña incorrectos')
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.queryByText('Pantalla del dashboard')).not.toBeInTheDocument()
    expect(sessionStorage.getItem('posgrado.sesion')).toBeNull()
  })

  it('mientras ingresa, el botón dice "Ingresando…" y está deshabilitado', async () => {
    // Un pedido que no vuelve hasta que el test lo decide.
    let responder: (respuesta: Response) => void = () => {}
    vi.spyOn(globalThis, 'fetch').mockReturnValue(
      new Promise<Response>((resolver) => {
        responder = resolver
      }),
    )
    const user = userEvent.setup()
    dibujarLogin()

    await ingresar(user)

    const boton = await screen.findByRole('button', { name: 'Ingresando…' })
    expect(boton).toBeDisabled()

    // Vuelve la respuesta: el login termina y el botón ya no está.
    responder(respuestaJson(LOGIN_OK))
    expect(await screen.findByText('Pantalla del dashboard')).toBeInTheDocument()
  })
})
