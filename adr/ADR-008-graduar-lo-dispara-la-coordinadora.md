# ADR-008: GRADUAR lo dispara la coordinadora

**Estado:** Aceptado  
**Fecha:** 04/12/2026  
**Autor:** Enzo Mascena (rol: Líder / Desarrollador principal)  
**Revisores:** Luca De Paola (dueño de la máquina de estados, revisa el PR)

---

## Contexto

El SRS (tabla de transiciones de RF-CORE-003) dice "Graduar (auto) | Activo → Graduado | Sistema". En la v0.5 la transición estaba en la tabla de `estados.py` con rol SISTEMA, pero nada la disparaba: no había endpoint, botón ni tarea. La devolución de la defensa (25/11/2026) lo marcó como lo único que le faltaba al workflow del Core.

Para que el sistema gradúe solo necesita saber cuándo un alumno terminó la carrera. Según el SRS, eso sale de datos que el Core no tiene:

- el Trabajo Final o la Tesis aprobada, con su resolución (RF-GRAD-001, que carga el rol CPR);
- los seminarios aprobados y los tiempos de cada carrera (RF-GRAD-002).

Todo eso es del módulo C (Seguimiento de Graduación, SRS §2.3), que no está implementado. Hoy la Secretaría confirma la graduación con el acta en la mano, fuera del sistema.

---

## Opciones Evaluadas

### Opción A: una tarea del sistema, como VENCER
**Descripción:** una tarea diaria que gradúa a los ACTIVO que cumplen una condición.  
**Ventajas:** respeta el "auto" del SRS.  
**Desventajas:** no hay ninguna condición correcta con los datos del Core. Cualquier regla inventada (por ejemplo, "X años desde la matrícula") graduaría a alumnos que no terminaron, y GRADUADO no tiene vuelta atrás.

### Opción B: la coordinadora la dispara desde el detalle del legajo
**Descripción:** GRADUAR pasa a ser una acción del rol COORDINADOR, por el mismo `PATCH /legajos/{id}/estado`, con un botón "Graduar" que pide confirmación.  
**Ventajas:** no necesita un endpoint nuevo, pasa por `ServicioEstados` (valida rol y estado, guarda la auditoría) y es lo que pasa hoy en la realidad: una persona confirma con el acta.  
**Desventajas:** se aparta del "auto" del SRS y depende de que la coordinadora la haga.

### Opción C: los dos roles, coordinadora y sistema
**Descripción:** dejar SISTEMA y sumar COORDINADOR.  
**Ventajas:** deja preparado el módulo C.  
**Desventajas:** hoy nada la dispararía como SISTEMA: sería una puerta abierta sin uso. Sumar el rol cuando exista el disparador es cambiar una línea.

### Opción D: dejarla fuera del Core y documentarlo
**Descripción:** no implementarla y explicarlo.  
**Ventajas:** ningún cambio.  
**Desventajas:** el workflow del Core queda incompleto, que es justo lo que marcó la devolución.

---

## Decisión

"Decidimos usar la **Opción B (la coordinadora la dispara desde el detalle del legajo)** porque el Core no tiene los datos para decidir solo quién terminó la carrera, y graduar a alguien por error no se puede deshacer."

| Pieza | Dónde |
| --- | --- |
| La transición ACTIVO → GRADUADO con rol COORDINADOR | `TRANSICIONES` en `src/legajos/domain/estados.py` |
| El endpoint (el mismo de las demás acciones) | `PATCH /legajos/{id}/estado` en `src/legajos/presentation/router.py` |
| El botón "Graduar", con confirmación | `ACCIONES` en `frontend/src/dashboard/components/AccionesLegajo.tsx` |
| Lo que ve el aspirante en su seguimiento | `GRADUADO` en `frontend/src/seguimiento/components/AvisoEstado.tsx` |

---

## Consecuencias

### Positivas
- **El workflow del Core queda completo.** Los 10 estados tienen cómo llegar.
- **Mismo camino que el resto.** Se valida el rol y el estado (403 y 409), la auditoría guarda la acción con rol COORDINADOR y el email de quien la hizo, y el detalle se responde actualizado.
- **El front no decide nada.** El botón aparece porque el back incluye GRADUAR en `accionesPermitidas` de un legajo ACTIVO.

### Negativas (trade-offs aceptados)
- **Se aparta del SRS.** La tabla del SRS dice "auto". Este ADR deja escrito por qué no lo es todavía.
- **Puede haber un error humano.** Se mitiga con la confirmación del botón y con la auditoría, que dice quién graduó y cuándo.
- **No tiene vuelta atrás.** Igual que RECHAZAR y DAR_DE_BAJA: GRADUADO es un estado final.
- **No manda email.** El aspirante lo ve en su seguimiento. Un email de felicitación es una plantilla más, si se pide.

### Riesgos y Mitigaciones
| Riesgo | Mitigación |
|--------|-----------|
| Se gradúa a alguien por error | El modal avisa que no se puede deshacer y el historial dice quién lo hizo. Corregirlo hoy exige tocar la base a mano |
| El módulo C llega y necesita graduar solo | Sumar `Rol.SISTEMA` a los roles de GRADUAR (`Transicion.roles` ya acepta más de uno) y la regla en `domain/`, igual que `reserva_vencida` para VENCER |

---

## Revisión

Esta decisión será revisada en: el módulo C (seguimiento y graduación).  
Criterio de revisión: cuando el sistema tenga el TFI o la tesis aprobada y los seminarios de cada alumno, GRADUAR puede pasar a dispararse sola (Opción C o A).
