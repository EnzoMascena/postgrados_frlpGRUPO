"""Dos coordinadores aprueban a la vez dos legajos de la misma cohorte: no se repite el número.

Este test no usa la fixture `session`: esa vive dentro de un savepoint que nunca hace commit, y
acá hacen falta dos transacciones de verdad, cada una en su conexión, para que una espere a la
otra. Por eso cada hilo abre su propia `Session` sobre `engine`, los datos se commitean en serio
y se borran en el `finally`.

Lo que pasa en la base (READ COMMITTED, el default de PostgreSQL):

1. A: `SELECT … FROM cohortes WHERE id = … FOR UPDATE` toma el lock de la fila de la cohorte.
   Lee el máximo de la cohorte (ninguno) y calcula el secuencial 1. Avisa y espera 0,5 s.
2. B: arranca y pide el mismo `FOR UPDATE`. La fila está bloqueada por A: B queda esperando.
3. A: `UPDATE legajos SET numero_legajo = '26-987-001' …`, inserta la auditoría y hace commit.
   El commit libera el lock.
4. B: obtiene el lock. Su siguiente SELECT es una consulta nueva, así que ve lo que A commiteó:
   el máximo es 1 y calcula el 2. Guarda `26-987-002` y hace commit.

Sin el `FOR UPDATE`, en el paso 2 B no espera: lee antes del commit de A, también calcula el 1 y
al guardar choca con el UNIQUE `uq_legajos_numero_legajo` (IntegrityError).
"""

import threading
import time
from uuid import UUID

from sqlalchemy import delete
from sqlmodel import Session, col, select

from src.cohortes.infrastructure.orm_models import CarreraORM, CohorteORM
from src.legajos.application.cambiar_estado import ServicioEstados
from src.legajos.domain.entidades import Legajo
from src.legajos.domain.estados import Accion, EstadoLegajo
from src.legajos.infrastructure.orm_models import AuditoriaLegajoORM, LegajoCarreraORM, LegajoORM
from src.legajos.infrastructure.pg_repository import PgLegajoRepository
from src.shared.roles import Actor, Rol
from tests.fabricas import crear_carrera, crear_cohorte, crear_legajo

# Una cohorte que ningún otro test usa, por si quedara algo de una corrida cortada a la mitad.
ANIO = 2026
NUMERO_COHORTE = 987
PAUSA_DE_A = 0.5  # segundos entre calcular el secuencial y commitear
TIEMPO_MAXIMO = 10  # segundos: si un hilo se cuelga, el test falla en vez de quedar trabado


class NotificadorMudo:
    def notificar(self, legajo: Legajo, accion: Accion, comentario: str | None) -> None:
        pass


class RepoConPausa(PgLegajoRepository):
    """El repositorio real, con un gancho justo después de calcular el secuencial.

    Ese es el momento crítico: el número ya está decidido pero todavía no se commiteó.
    """

    def __init__(self, session: Session, despues_de_calcular) -> None:
        super().__init__(session)
        self.despues_de_calcular = despues_de_calcular

    def siguiente_secuencial(self, cohorte_id: UUID) -> int:
        secuencial = super().siguiente_secuencial(cohorte_id)
        self.despues_de_calcular()
        return secuencial


def _borrar_cohorte(engine, cohorte_id: UUID | None, carrera_id: UUID | None) -> None:
    with Session(engine) as session:
        if cohorte_id is not None:
            legajos = select(LegajoORM.id).where(LegajoORM.cohorte_id == cohorte_id)
            # La auditoría no tiene ON DELETE CASCADE: va primero.
            session.exec(
                delete(AuditoriaLegajoORM).where(col(AuditoriaLegajoORM.legajo_id).in_(legajos))
            )
            session.exec(
                delete(LegajoCarreraORM).where(col(LegajoCarreraORM.legajo_id).in_(legajos))
            )
            session.exec(delete(LegajoORM).where(LegajoORM.cohorte_id == cohorte_id))
            session.exec(delete(CohorteORM).where(CohorteORM.id == cohorte_id))
        if carrera_id is not None:
            session.exec(delete(CarreraORM).where(CarreraORM.id == carrera_id))
        session.commit()


def test_dos_aprobaciones_simultaneas_no_repiten_el_numero_de_legajo(engine):
    cohorte_id = carrera_id = None
    try:
        with Session(engine) as session:
            cohorte = crear_cohorte(
                session, anio=ANIO, numero=NUMERO_COHORTE, nombre="Cohorte de concurrencia"
            )
            cohorte_id = cohorte.id
            carrera = crear_carrera(session)
            carrera_id = carrera.id
            id_a = crear_legajo(session, cohorte, [carrera], estado=EstadoLegajo.EN_REVISION).id
            id_b = crear_legajo(session, cohorte, [carrera], estado=EstadoLegajo.EN_REVISION).id

        a_calculo = threading.Event()
        numeros: dict[str, str] = {}
        errores: dict[str, BaseException] = {}

        def pausa_de_a() -> None:
            a_calculo.set()
            time.sleep(PAUSA_DE_A)

        def aprobar(nombre: str, legajo_id: UUID, con_pausa: bool) -> None:
            try:
                if not con_pausa and not a_calculo.wait(TIEMPO_MAXIMO):
                    raise TimeoutError("A nunca llegó a calcular el secuencial")
                with Session(engine) as session:
                    repo = (
                        RepoConPausa(session, pausa_de_a)
                        if con_pausa
                        else PgLegajoRepository(session)
                    )
                    servicio = ServicioEstados(repo, NotificadorMudo())
                    legajo = servicio.cambiar(
                        legajo_id, Accion.APROBAR, Actor(Rol.COORDINADOR, f"{nombre}@example.com")
                    )
                    numeros[nombre] = legajo.numero_legajo
            except BaseException as error:  # se revisa en el hilo principal
                errores[nombre] = error
                a_calculo.set()  # que B no se quede esperando si A falló antes de calcular

        hilos = [
            threading.Thread(target=aprobar, args=("a", id_a, True)),
            threading.Thread(target=aprobar, args=("b", id_b, False)),
        ]
        for hilo in hilos:
            hilo.start()
        for hilo in hilos:
            hilo.join(TIEMPO_MAXIMO)

        assert not any(hilo.is_alive() for hilo in hilos), "un hilo quedó colgado"
        assert errores == {}
        assert numeros == {"a": "26-987-001", "b": "26-987-002"}

        with Session(engine) as session:
            guardados = session.exec(
                select(LegajoORM.numero_legajo, LegajoORM.estado).where(
                    LegajoORM.cohorte_id == cohorte_id
                )
            ).all()
        assert sorted(guardados) == [
            ("26-987-001", EstadoLegajo.COMPLETADO.value),
            ("26-987-002", EstadoLegajo.COMPLETADO.value),
        ]
    finally:
        _borrar_cohorte(engine, cohorte_id, carrera_id)
