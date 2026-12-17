# Cómo cambian los perfiles: Eatopía (chefs) → Glamtopía (belleza)

> Análisis hecho leyendo el repositorio de Eatopía (`eatopia-prod-wt`: `CLAUDE.md` y `docs/producto-y-cuentas.md`, `panel-chef.md`, `admin.md`, `busqueda-y-reserva.md`, `dia-del-servicio.md`, `reglas-de-negocio.md`). La misma tabla se ve en la demo en `/perfiles`.

## Lo que se mantiene igual

El "motor" del marketplace no depende del rubro y se copia tal cual:

- Tres roles (`client`, `pro` en vez de `chef`, `admin`) y una cuenta que puede ser profesional y cliente a la vez.
- **El pago confirma la reserva.** La profesional no aprueba antes: confirma que recibió la información antes del final del día siguiente; si rechaza o no responde, se le penaliza según su reputación.
- **Abono del 50%** al reservar y saldo el día del evento, antes de comenzar.
- **Comisión que elige la profesional entre 15% y 30% del valor sin IVA**, posicionamiento 65% calificación / 35% comisión, pago a la profesional martes y viernes.
- Cancelación: 100% hasta 7 días antes; después se pierde el abono; si cancela la profesional, 100% al cliente.
- CLP en enteros, IVA incluido, reparto congelado en la reserva.
- Estados de la reserva, con uno nuevo (`trial_pending`).
- Verificación antes de aparecer en búsquedas, reseñas solo de quien contrató, soporte, panel del equipo con permisos.

## Lo que cambia, en una frase

> **Eatopía vende un menú para N comensales que empieza a una hora. Glamtopía vende un grupo de personas, cada una con sus servicios, que tiene que estar lista a una hora.**

Esa diferencia mueve todo lo demás: la búsqueda devuelve profesionales (no menús), el precio se suma persona por persona, y el horario se calcula hacia atrás.

---

## 1. Cliente

| Tema | Eatopía | Glamtopía | Por qué |
|---|---|---|---|
| Unidad que contrata | Un menú para N comensales | Un "carrito" por persona: novia (maquillaje + peinado de novia), mamá (maquillaje social), niña (peinado) | Cada persona recibe servicios distintos |
| Hora | Hora de inicio | **"Todas listas a las…"**; la plataforma calcula llegada, montaje e inicio | La clienta sabe la hora de la ceremonia, no cuánto toma cada servicio |
| Lugar | Domicilio o corporativo | **Domicilio, hotel, centro de eventos o empresa/set**, con acceso: recinto, habitación o sala de novias, contacto en el lugar, horario de ingreso | Los recintos tienen reglas; sin ellas la profesional no entra |
| Requisitos del lugar | Cocina: quemadores, horno, parrilla | Lo que **le falta** al lugar (enchufes, luz, silla alta, mesa, lavamanos); la profesional lo trae en su kit | Mismo filtro de "equipamiento", al revés |
| Datos sensibles | Alergias alimentarias | Alergias a productos, piel sensible, largo/tipo de pelo, fotos de referencia | La reacción alérgica es el riesgo de salud del rubro |
| Prueba previa | No existe | **Prueba de novia** como servicio propio, semanas antes; puede ser obligatoria | Estándar del rubro; reduce disputas |
| Precio | Por comensal (tramos) + traslado + arriendo | Suma por persona (ajustada por largo de pelo) + traslado + kit + prueba + **recargo de madrugada** | Las novias empiezan a las 5–6 AM |
| Problemas | "Hubo un problema" | Tipos: reacción alérgica, atraso, no llegó, resultado distinto, daño | Cada uno tiene su protocolo |
| Reseña | Estrellas + comentario | Igual + foto del resultado (con consentimiento) | La foto es la prueba social del rubro |

## 2. Profesional (antes Chef)

| Tema | Eatopía | Glamtopía | Por qué |
|---|---|---|---|
| Qué publica | Menús con tiempos, alérgenos y rango de comensales | **Servicios por categoría** (maquillaje, peluquería, uñas, cejas/pestañas, barbería) con precio y minutos *por persona* y qué incluye | La clienta combina servicios |
| Portafolio | Fotos del menú | **Portafolio revisado** por el equipo (autoría + consentimiento) | Decide la compra y es fácil de falsificar |
| Capacidad | **Una reserva por día**, cocina solo | **Tamaño de equipo** (manos en paralelo) y máximo de personas; **varios eventos al día** con 60 min de traslado | Un evento dura 2–5 h |
| Horario | Franjas semanales; el servicio cabe completo | Igual, contando desde la llegada y el montaje (20 min) | El puesto se arma antes |
| Lo que declara | Equipamiento que necesita y si lo arrienda | **Kit** que trae y su precio; tipos de lugar donde atiende | Define qué eventos le llegan |
| Prueba de novia | — | La ofrece, su precio, si es obligatoria; la agenda y la marca hecha | Sin prueba, la reserva queda en `trial_pending` |
| Verificación | Cédula/pasaporte, antecedentes | Lo mismo + estudios o experiencia, **protocolo de higiene/esterilización**, portafolio propio | Se trabaja sobre piel y ojos |
| Día del servicio | "Llegué" → confirmar → "¿Terminó?" | Igual, con cronograma por persona | Avisa si alguien atrasa al grupo |
| Comisión y pagos | 15–30%, martes y viernes | Igual | No depende del rubro |

## 3. Equipo (admin)

| Tema | Eatopía | Glamtopía | Por qué |
|---|---|---|---|
| Verificación | Documentos, nombre y enlace | + revisión del portafolio (búsqueda inversa de imágenes) + higiene | El fraude típico es usar fotos ajenas |
| Moderación | Menús y reseñas | **Cada foto nueva** del portafolio y de reseñas, con consentimiento (cuidado con menores) | Son caras de personas reales |
| Disputas | Generales | **Incidentes tipificados**; protocolo de reacción alérgica (fotos, prueba de parche, alergia declarada) y de "resultado distinto" (prueba previa y referencias) | El resultado estético es subjetivo |
| El día | Llegadas del día | + alerta de madrugada si a la hora no marcó "Llegué" | Un atraso con una novia es un evento perdido |
| Recintos | No existe | **Hoteles y centros de eventos** con reglas de acceso; recintos aliados | Simplifica el checkout y abre un canal B2B |
| Métricas | Liquidez, ingresos, confianza | + personas por reserva, mezcla por tipo de lugar, tasa de prueba | El ticket depende del tamaño del grupo |

## 4. Perfil nuevo sugerido: Recinto / wedding planner (fase 2)

No existe en Eatopía. Un hotel, centro de eventos o wedding planner con cuenta de empresa (RUT y factura, como el catering corporativo de Eatopía) que publica sus reglas de acceso, reserva en nombre de la novia o deriva clientas con comisión, y ve el cronograma del día de todos sus eventos. En la demo vive solo como la sección **Recintos** del panel del equipo; conviene validar primero la demanda directa.

## Decisiones que tomé y conviene confirmar

1. **Nombre "Glamtopía"** (eco de Eatopía) y acento rosa malva: provisorios.
2. **Varios eventos por día** con 60 min de traslado entre ellos (Eatopía decidió uno por día).
3. **Recargo de madrugada** antes de las 7:00, que fija cada profesional (0–50%).
4. **Factores de largo de pelo**: medio +15%, largo +30%, extensiones +50% (precio y tiempo).
5. **La novia termina al último** en el cronograma.
6. La prueba previa se paga con la reserva y, si la profesional la exige, la reserva no puede comenzar sin ella.
7. Política de incidentes por reacción alérgica: la decide el equipo caso a caso (cerrar, 50% o 100%).
