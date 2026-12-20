# Glamtopía (prototipo)

Marketplace chileno de **maquillaje, peluquería, peinados, uñas, cejas y pestañas, y barbería** que van a donde la clienta se prepara: **domicilio, hotel, centro de eventos o empresa/set**. Construido a partir de cómo está hecho Eatopía (chefs a domicilio): mismo stack (Next.js 15, TypeScript estricto, Tailwind v4), mismas reglas de dinero y la misma máquina de estados, adaptadas al rubro. La interfaz tiene estructura de tienda tipo marketplace con la marca propia de Glamtopía (ver [`DESIGN.md`](DESIGN.md)).

**Sitio de pruebas conectado a Supabase**: cuentas reales (correo y contraseña), reservas, chat, avisos, postulaciones con fotos y documentos, y panel del equipo leen y escriben en la base. El pago es simulado (no hay pasarela conectada). Las profesionales marcadas "(muestra)" son ficticias y no tienen cuenta, así que sus reservas nadie las confirma.

Base de datos: [`0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) (tablas, RLS, buckets) y [`0002_app_functions.sql`](supabase/migrations/0002_app_functions.sql) (reserva con precio calculado en la base, cambios de estado, avisos automáticos, acciones del equipo). `seed_sample_pros.sql` se genera con `npx tsx scripts/sample-pros-sql.ts`.

Para correrlo en local, copia `.env.example` a `.env.local` y completa la URL y la clave publicable del proyecto. El rol de equipo (admin) se asigna desde SQL; nadie puede dárselo a sí mismo.

Para conectarla en local, copia `.env.example` a `.env.local` y completa la URL y la clave publicable del proyecto.

## Partir

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 25 pruebas de la lógica de negocio (Vitest)
npm run typecheck
npm run build
```

## Flujos

Arriba se cambia de perfil (**Cliente · Profesional · Equipo**); "Reiniciar demo" vuelve los datos al inicio.

### Clienta

1. **Descubrir**: inicio con categorías, plantillas por tipo de evento (matrimonio, civil, graduación, sesión de fotos, fiesta en hotel) y vitrinas. Buscador con filtros (categoría, servicio, tipo de lugar, comuna, precio, calificación, con equipo, con prueba de novia) y orden.
2. **Ficha de la profesional**: galería, caja de reserva con precio total del evento, cronograma del día y reputación; servicios y precios, opiniones con distribución y **preguntas** antes de reservar.
3. **Mi evento** (el carrito): quiénes se preparan y qué servicio quiere cada una, a qué hora tienen que estar **todas listas**. Se puede elegir una profesional para todo o **repartir** (maquillaje y peinado con una, uñas con otra, barbería para el novio con un tercero); las uñas se agendan para terminar antes de que llegue la maquilladora.
4. **Pago por pasos**: ingresar (simulado), acceso al lugar (recinto, sala, quién la recibe), alergias y referencias, pagar el 50% o todo.
5. **Mis reservas**: seguimiento (pagada, confirmada, prueba de novia, saldo, realizada), pagar el saldo, agregar al calendario (.ics), mensajes con la profesional, cancelar viendo cuánto se devuelve, reportar un problema (reacción alérgica, atraso, no llegó, resultado distinto, daño) y opinar.
6. Favoritos y notificaciones.

### Profesional

1. **Postulación** en 5 pasos: datos, servicios con precio y minutos, comunas y horario, portafolio y documentos, cuenta bancaria, comisión y condiciones.
2. **Panel**: resumen con pendientes, reservas (confirmar o rechazar con su penalización a la vista, prueba de novia, "Llegué", mensajes), preguntas, servicios, horario y días cerrados, comunas con cobro de traslado y kit, reputación (con reporte de opiniones), pagos (martes y viernes, cuenta bancaria), comisión y reglas, perfil y portafolio.

### Equipo

Hoy (todo lo pendiente por urgencia), verificación de postulaciones y fotos, servicios, incidentes con protocolo, opiniones reportadas, dinero (reembolsos, pagos a profesionales, cuentas bancarias), recintos aliados y métricas.

## Dónde está cada cosa

| Carpeta | Qué hay |
|---|---|
| `src/lib/domain/` | Lógica pura con pruebas (equivale a `packages/shared` de Eatopía): catálogo, cronograma hacia atrás, precios y comisión, búsqueda, evento repartido entre profesionales, vitrina con filtros, reputación, estados, calendario |
| `src/lib/store.tsx` | Estado de la demo; en producción cada acción es una Server Action más una función SQL |
| `src/app/` | Páginas |
| `src/components/` | Componentes compartidos |
| `docs/perfiles.md` | Cómo cambian clienta, profesional y equipo respecto de Eatopía (también en `/perfiles`) |
| `DESIGN.md` | Dirección visual |
| `supabase/migrations/` | Esquema aplicado en Supabase (`seed.sql`: recintos ficticios) |
| `src/lib/supabase/` | Clientes de Supabase para navegador y servidor |

## Para llevarlo a producción

1. Monorepo (Turborepo + pnpm) con `packages/shared` = `src/lib/domain`.
2. Supabase: esquema, RLS, funciones `SECURITY DEFINER` y prueba de paridad SQL y TypeScript.
3. Ingreso con Google, Mercado Pago Checkout Pro, Resend, Web Push y PWA.
4. Subida real de fotos (bucket público, revisadas) y documentos (bucket privado).
5. Revisar los Términos con un abogado.
