# DESIGN.md · Glamtopía

Dirección dada por la dueña del producto (2026-12-17): **estructura tipo Mercado Libre, con el color propio de Glamtopía**. Es un pedido explícito, así que la estructura de marketplace es intencional (R-30 con autorización); la marca, los colores y el logo no se copian.

Lectura de diseño: *marketplace de servicios de belleza para clientas chilenas que organizan un evento, en lenguaje visual de comercio electrónico denso y utilitario, dial ENERGY 2 / RHYTHM 2 / MOTION 1.*

## Identidad

- **Personalidad:** práctica, confiable, ordenada como una tienda grande; cálida solo en la fotografía y en el color de marca.
- **Motivo propio:** la *barra del día* (el cronograma de llegada, servicios y "listas a las HH:MM") y la etiqueta **"Listas a las …"** que acompaña cada precio de un evento. Es lo que no tiene ninguna otra tienda.

## Paleta (2 núcleos + 1 acento + semánticos)

| Rol | Valor | Por qué |
|---|---|---|
| Fondo de página | gris claro `#ECEBEC` | Como en un marketplace: las tarjetas blancas se separan del fondo sin bordes ni sombras grandes |
| Superficie | blanco | Tarjetas, ficha, caja de reserva |
| Texto | casi negro `#1F1A1D`, secundario `#5C5559` | Contraste AA sobre blanco y sobre el gris |
| Marca (núcleo) | rosa frambuesa `#B3245F` | Barra superior y botón principal. Oscuro para que el texto blanco pase AA |
| Marca suave | `#FBEAF1` | Fondos de selección y de la barra del día |
| Acento | ámbar `#F5C04A` | Solo el contador del carrito/evento y las estrellas |
| Semánticos | verde `#00855A` (positivo: "traslado sin costo", "confirmada"), rojo `#C62828` (errores, cancelar) | Estado, nunca decoración |

Los enlaces usan el rosa oscuro `#8E1A4A`, subrayados al pasar.

## Tipografía

Pila del sistema (`system-ui`, Segoe UI, Roboto). Por qué: una tienda densa necesita legibilidad en tamaños chicos y carga instantánea; la personalidad viene de la foto y el color, no de la letra. Precios grandes en peso 300 (fino) como es costumbre en comercio, el resto en 400/600.

## Forma

- Radio 6 px en tarjetas, botones e inputs; 4 px en etiquetas. Sin píldoras salvo los chips de filtro.
- Sombra solo como elevación: la tarjeta sube 1 nivel al pasar el mouse (indica que es clicable) y la caja de reserva lleva una sombra fija (es lo que se compra).
- Sin degradados, sin vidrio, sin brillos.

## Composición

- Barra superior de marca con buscador al centro, "Tu evento en <comuna>" y accesos (Mis reservas, Favoritos, Mi evento).
- Listados en grilla densa (2 columnas en teléfono, 3 en tablet, 4 en escritorio) con filtros a la izquierda en escritorio y en una hoja en el teléfono.
- Ficha: galería a la izquierda, caja de reserva a la derecha, debajo "Qué incluye", opiniones y preguntas.
- El inicio no sigue la plantilla de landing: es una tienda (categorías, tipos de evento, listados).

## Movimiento

MOTION 1: solo estados (hover, foco, presionado) y la apertura de hojas en el teléfono. Sin animaciones de entrada.

## Iconos

Lucide, pocos y solo donde nombran una acción concreta (buscar, ubicación, corazón de favorito, carrito/evento, campana). Por qué: el trazo fino calza con la interfaz densa y evita mezclar estilos; nada de chispas ni iconos decorativos.

## Imágenes

Fotos de muestra generadas con IA, marcadas en la interfaz como "Imagen de muestra" mientras no haya fotos reales de profesionales. Avatares de profesionales: iniciales (no hay fotos reales de personas).
