// Corre antes de cada archivo de tests (vitest.config.ts → setupFiles).
//
// jest-dom suma los matchers del DOM: toBeInTheDocument, toBeDisabled,
// toHaveTextContent… Después de cada test se desmonta lo que se dibujó,
// se borra la sesión guardada y se restauran los fetch simulados, así
// ningún test arrastra lo que dejó el anterior.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  vi.restoreAllMocks()
})
