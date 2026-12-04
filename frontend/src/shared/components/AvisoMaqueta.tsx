/* ═══════════════════════════════════════════════════════════════
   AvisoMaqueta.tsx — "ESTA PANTALLA ES UNA MAQUETA"
   ───────────────────────────────────────────────────────────────
   PARA EXPONER:
   Legajo académico, Planilla docente y Estadísticas son del
   módulo especializado: hoy muestran datos de ejemplo (el
   *Mock.ts de cada carpeta) y no leen ni guardan nada en el back.
   La devolución de la defensa (25/11) pidió no presentarlas como
   si funcionaran, así que este cartel lo dice arriba de cada una.
   Es un solo componente para que el texto sea el mismo en las tres.
   ═══════════════════════════════════════════════════════════════ */

import Alerta from './Alerta'

export default function AvisoMaqueta() {
  return (
    <Alerta variant="warn" className="mb-4">
      <strong className="font-medium">Maqueta con datos de ejemplo.</strong> Esta pantalla es del
      módulo especializado y todavía no está conectada al sistema: lo que ves no sale de la base y
      los cambios no se guardan.
    </Alerta>
  )
}
