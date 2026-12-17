/** Contenido de /perfiles: cómo cambia cada perfil respecto de Eatopía. Mismo texto que docs/perfiles.md. */

export interface Row { topic: string; eatopia: string; glamtopia: string; why: string }
export interface ProfileSection { id: 'client' | 'pro' | 'admin' | 'new'; title: string; summary: string; rows: Row[] }

export const PROFILE_SECTIONS: ProfileSection[] = [
  {
    id: 'client',
    title: 'Cliente',
    summary: 'Deja de pedir “un menú para N comensales” y pasa a armar un grupo de personas, cada una con sus propios servicios, con una hora límite.',
    rows: [
      { topic: 'Unidad que contrata', eatopia: 'Un menú (servicio fijo) para N comensales', glamtopia: 'Un carrito por persona: la novia maquillaje + peinado de novia, la mamá maquillaje social, la niña peinado', why: 'En belleza cada persona recibe un servicio distinto; el precio y el tiempo se suman persona a persona.' },
      { topic: 'Hora', eatopia: 'Hora de inicio del servicio', glamtopia: '“Todas listas a las…”: la plataforma calcula hacia atrás llegada, montaje e inicio', why: 'La clienta sabe a qué hora es la ceremonia o la foto, no cuánto se demora cada servicio.' },
      { topic: 'Lugar', eatopia: 'Domicilio o corporativo; dirección por comuna', glamtopia: 'Domicilio, hotel, centro de eventos o empresa/set, con datos de acceso (recinto, habitación o sala de novias, contacto en el lugar, horario de ingreso)', why: 'Hoteles y centros de eventos tienen reglas de ingreso; sin ellas la profesional llega y no la dejan subir.' },
      { topic: 'Requisitos del lugar', eatopia: 'Cocina: quemadores, horno, parrilla', glamtopia: 'Lo que le falta al lugar: enchufes, luz, silla alta, mesa, lavamanos; la profesional lo trae en su kit (gratis o con costo)', why: 'Es el mismo filtro de “equipamiento”, pero al revés: la profesional trae casi todo.' },
      { topic: 'Datos sensibles', eatopia: 'Alergias alimentarias y notas', glamtopia: 'Alergias a productos, piel sensible, largo y tipo de pelo, fotos de referencia (inspiración)', why: 'Una reacción alérgica es el riesgo de salud del rubro; se pide prueba de parche si hay alergias.' },
      { topic: 'Prueba previa', eatopia: 'No existe', glamtopia: 'Prueba de novia como servicio propio, agendada semanas antes; puede ser obligatoria', why: 'Es estándar del rubro y reduce las disputas por “no era lo que quería”.' },
      { topic: 'Precio', eatopia: 'Valor por comensal por tramos + traslado + arriendo', glamtopia: 'Suma por persona (ajustada por largo de pelo) + traslado + kit + prueba + recargo de madrugada', why: 'Las novias empiezan a las 5–6 AM: eso tiene un costo real.' },
      { topic: 'Problemas', eatopia: '“Hubo un problema” genérico', glamtopia: 'Tipos: reacción alérgica, atraso, no llegó, resultado distinto a lo acordado, daño', why: 'Cada tipo tiene un protocolo distinto para el equipo.' },
      { topic: 'Reseña', eatopia: 'Estrellas y comentario', glamtopia: 'Igual, más foto del resultado (con consentimiento)', why: 'En belleza la foto es la prueba social más fuerte.' },
    ],
  },
  {
    id: 'pro',
    title: 'Profesional (antes Chef)',
    summary: 'Pasa de publicar menús a publicar un catálogo de servicios por persona, un portafolio verificado y la capacidad de su equipo.',
    rows: [
      { topic: 'Qué publica', eatopia: 'Menús: tiempos (cóctel, entrada, fondo, postre), alérgenos, fotos, rango de comensales', glamtopia: 'Servicios por categoría (maquillaje, peluquería, uñas, cejas/pestañas, barbería) con precio y minutos por persona, y qué incluye (marcas, pestañas, fijación)', why: 'La clienta combina servicios; no compra un “menú” cerrado.' },
      { topic: 'Portafolio', eatopia: 'Fotos del menú', glamtopia: 'Portafolio de trabajos, revisado por el equipo (autoría y consentimiento de quien aparece)', why: 'Es lo que decide la compra; también es lo más fácil de falsificar (fotos de otras).' },
      { topic: 'Capacidad', eatopia: 'Una reserva por día; el chef cocina solo', glamtopia: 'Tamaño del equipo (manos en paralelo) y máximo de personas por evento; puede tener varios eventos en el día con 60 min de traslado entre ellos', why: 'Un evento de belleza dura 2–5 horas; limitar a uno por día desperdiciaría la agenda.' },
      { topic: 'Horario', eatopia: 'Franjas semanales y excepciones; el servicio cabe completo', glamtopia: 'Igual, pero cuenta desde la llegada y el montaje (no desde el inicio); recargo propio por madrugada', why: 'El montaje del puesto toma 15–20 minutos antes de la primera persona.' },
      { topic: 'Requisitos que declara', eatopia: 'Equipamiento de cocina que necesita y si lo arrienda', glamtopia: 'Kit que trae (aro de luz, silla, lavacabezas…) y su precio; tipos de lugar donde atiende', why: 'Define qué eventos le llegan.' },
      { topic: 'Prueba de novia', eatopia: 'No existe', glamtopia: 'La ofrece o no, su precio, si es obligatoria; la agenda y la marca como realizada', why: 'Sin prueba hecha, una reserva de novia queda en “Falta la prueba” y no se puede comenzar.' },
      { topic: 'Verificación', eatopia: 'Cédula/pasaporte, antecedentes, nombre', glamtopia: 'Lo mismo + certificado de estudios o experiencia, protocolo de higiene/esterilización, portafolio propio', why: 'Se trabaja sobre la piel y los ojos: higiene y alergias son el riesgo principal.' },
      { topic: 'Día del servicio', eatopia: '“Llegué” → la clienta confirma → “¿Terminó?”', glamtopia: 'Igual, con el cronograma por persona y el saldo pagado antes de comenzar', why: 'El cronograma permite avisar si alguien atrasa al grupo.' },
      { topic: 'Comisión y pagos', eatopia: '15–30% sin IVA, posición 65% calificación / 35% comisión, pago martes y viernes', glamtopia: 'Se mantiene igual', why: 'El modelo de marketplace no depende del rubro.' },
    ],
  },
  {
    id: 'admin',
    title: 'Equipo (admin)',
    summary: 'Mantiene casi todo Eatopía (verificar, moderar, reembolsar, pagar, métricas) y suma tres frentes: portafolio, incidentes de salud y recintos.',
    rows: [
      { topic: 'Verificación', eatopia: 'Documentos del chef y su nombre/enlace', glamtopia: 'Documentos + revisión de portafolio (búsqueda inversa de imágenes) + protocolo de higiene', why: 'El fraude típico del rubro es usar fotos de otras profesionales.' },
      { topic: 'Moderación', eatopia: 'Servicios (menús) y reseñas', glamtopia: 'Cada foto nueva del portafolio y las fotos de reseñas, con consentimiento de la persona fotografiada (cuidado especial con menores)', why: 'Son fotos de caras de personas reales: dato personal.' },
      { topic: 'Disputas', eatopia: 'Problemas y disputas generales', glamtopia: 'Incidentes tipificados; protocolo de reacción alérgica (fotos, prueba de parche, alergia declarada en el checkout) y de “resultado distinto” (se mira la prueba previa y las referencias)', why: 'El resultado estético es subjetivo; la prueba previa y las referencias son la evidencia.' },
      { topic: 'Seguimiento del día', eatopia: 'Llegadas y servicios del día', glamtopia: 'Lo mismo + madrugadas (alerta temprana si a las 5:00 no marcó “Llegué”)', why: 'Un atraso de 30 minutos con una novia es un evento perdido.' },
      { topic: 'Recintos', eatopia: 'No existe', glamtopia: 'Hoteles y centros de eventos con sus reglas de acceso; recintos aliados', why: 'Simplifica el checkout y abre un canal de derivación B2B.' },
      { topic: 'Métricas', eatopia: 'Liquidez, ingresos, confianza', glamtopia: 'Lo mismo + personas por reserva, mezcla por tipo de lugar, tasa de prueba previa', why: 'El ticket depende del tamaño del grupo, no de comensales.' },
    ],
  },
  {
    id: 'new',
    title: 'Perfil nuevo sugerido: Recinto / wedding planner',
    summary: 'No existe en Eatopía. Un hotel, centro de eventos o wedding planner que reserva para varias clientas o deriva y recibe una comisión.',
    rows: [
      { topic: 'Quién es', eatopia: 'No existe', glamtopia: 'Cuenta de empresa con RUT (como el catering corporativo de Eatopía, con factura)', why: 'Los recintos ya recomiendan maquilladoras; hoy lo hacen por WhatsApp.' },
      { topic: 'Qué hace', eatopia: 'No existe', glamtopia: 'Publica sus reglas de acceso, reserva en nombre de la novia, ve el cronograma del día de todos sus eventos', why: 'El coordinador del evento necesita saber cuándo llega cada proveedor.' },
      { topic: 'Cuándo', eatopia: 'No existe', glamtopia: 'Fase 2: en el prototipo vive solo como “Recintos” dentro del panel del equipo', why: 'Primero hay que validar la demanda directa de clientas.' },
    ],
  },
];
