# «24 noches contigo» · Calendario de Adviento digital

Guía de concepto, contenido, diseño, implementación y lanzamiento (versión 4: la casita de 24 cajones).
Archivos del calendario: [index.html](index.html), con las librerías en `vendor/` y las fotos, canciones y videos en `media/` (las imágenes de la casita 3D están en `media/casa/`).

---

## Resumen ejecutivo

1. **Nicho:** un regalo digital para la pareja. Quien regala personaliza la plantilla con fotos, cartas, canciones, vales y regalos, y su pareja abre un cajón cada noche. Sigue la línea de tus experiencias (Museo, Netflix, Serenata, Constelaciones).
2. **Concepto:** «24 noches contigo», una casita con 24 cajones. Cada noche se abre uno con una carta, un recuerdo, música, un vale, un reto o un regalo en 3D. El 24 se abre la chimenea y la carta final dibuja un corazón con las estrellas de las noches abiertas.
3. **Arco en 4 actos:** Recordar (1–7), Consentir (8–14), Celebrar (15–21) y Soñar (22–24). Se apoya en fechas mexicanas: posada (16), solsticio (21) y Nochebuena (24).
4. **Estilo:** una casita-palacete navideña en **3D realista**, inspirada en las cajas de Adviento con cajoncitos, sobre una calle nevada. Tiene marcos dorados, columnas de mármol, tejas y chimenea de ladrillo, nieve con carámbanos, guirnaldas de pino con moños de terciopelo, cristales, candelabros, faroles, estrella dorada, una corona con las iniciales, 236 luces que se prenden al azar, humo en la chimenea y luz que se asoma por los cajones cerrados. Con video de fondo siempre es de noche; sin video, de día o de noche según la hora de quien la abre.
5. **Regalos en 3D hechos con código:** casa de jengibre, caja de dulces, corazón de cristal, esfera de nieve, taza, piñata, arbolito, vela y oso. Se desenvuelven, se giran con el dedo y reaccionan al tocarlos.
6. **Stack:** HTML, CSS y JS en `index.html`, más la carpeta `vendor/`:
   - **GSAP 3.15.1** con SplitText, DrawSVG, MotionPath, CustomEase y Physics2D (uso comercial gratuito).
   - **canvas-confetti 1.9.4**.
   - **three.js 0.187**, empaquetado con los modelos en `regalos3d.js`.

   Para personalizar no hay que compilar nada, y se publica gratis en Netlify, Vercel o GitHub Pages.
7. **Fecha:** nunca sale del reloj del dispositivo. El calendario consulta 4 fuentes externas en paralelo y luego avanza con un cronómetro que no cambia aunque alguien mueva la hora. Si todas las fuentes fallan, el calendario se queda cerrado. El 17 nov 2026 WorldTimeAPI no respondía; las otras tres sí.
8. **Interactividad:**
   - Cajones que se abren.
   - Sobre con lacre.
   - Cupón dorado que se canjea por WhatsApp.
   - Piñata de 5 golpes.
   - Carta escrita a mano descargable.
   - Playlist con botón «Guardar en Spotify».
   - Pantalla de inicio con video de fondo y otro video detrás de la casita.
   - Música de fondo: «Noche de paz» en cajita musical (arreglo propio, dominio público), con controles.
   - Recordatorio diario (.ics).
   - Postal PNG el 24.
9. **Lanzamiento:** se publica ya, con cuenta regresiva al 1 de diciembre. La página principal ya está bloqueada (`abrirTodo: false`): antes del 1 de diciembre muestra la cuenta regresiva. La demo `demo-desbloqueado.html` queda abierta para mostrarla.
10. **Límite honesto:** es un prototipo front-end y el contenido viaja dentro del HTML. Para contenido sensible, en producción se sirve cada noche desde una función serverless (ver §4.6).

---

## 1. Concepto creativo

### 1.1 Tres conceptos comparados

| | **A. 24 noches contigo** (recomendado) | **B. Nuestra historia en 24 capítulos** | **C. La tiendita de vales** |
|---|---|---|---|
| **Idea central** | Mezcla de recuerdos, vales, retos, música y regalos 3D. Cada cajón abierto suma una estrella y el 24 la constelación forma un corazón. | Cada cajón es un capítulo cronológico de la relación (cómo se conocieron, primer viaje…). El 24 revela la línea del tiempo completa. | 24 vales canjeables (desayuno, masaje, cita…). El 24 trae el «vale dorado». |
| **Público** | Parejas de 20 a 40 años en cualquier etapa: novios, recién casados, a distancia. | Parejas con 2 años o más y mucha historia en fotos. | Parejas jóvenes con humor juguetón. |
| **Por qué engancha** | Ritual diario, progreso visible (gamificación suave) y una revelación final. El ritmo variado evita la monotonía. | Nostalgia pura: hace llorar. | Es tangible y divertido; se usa en la vida real. |
| **Esfuerzo de producción** | Medio. Hay plantillas y cada noche tiene versión express y premium. | Alto: necesita mucha información y fotos del cliente. | Bajo, pero repetitivo y menos emotivo. |
| **Riesgo** | Bajo. | Que el cliente no entregue material a tiempo. | Que se perciba barato o genérico. |

**Recomendación: A.** Combina lo mejor de B (recuerdos) y C (vales) con dos mecanismos propios: la casita de cajones, que se siente como un objeto de regalo, y la constelación final, que reutiliza el ADN de tu producto *Constelaciones*. Se produce en dos niveles (express y premium), así que escala: una persona puede llenarlo en 2 horas con plantillas o en un fin de semana con videos y audios.

### 1.2 Hilo conductor

| Acto | Noches | Qué hay | Cómo se siente quien abre |
|---|---|---|---|
| I · Recordar | 1–7 | Casa de jengibre, primera foto, nuestra canción, café y postre, cinco razones, noche de película, volver a donde se conocieron | Ternura y nostalgia: «se acuerda de todo» |
| II · Consentir | 8–14 | Juegos de mesa, cita sin celulares, aguinaldo, ponche, carta a mano, masaje, foto favorita | Sentirse apapachado/a en el mes más cansado |
| III · Celebrar | 15–21 | Mensaje sorpresa, posada con piñata (16), skincare, playlist, ruta de luces, comodín, solsticio (21) | Emoción y planes reales para hacer juntos |
| IV · Soñar | 22–24 | El año en fotos, kit de dulces, Nochebuena | Gratitud y futuro: el clímax emocional |

**El ritual de cada noche:**

1. Ver la cuenta regresiva en la portada.
2. Buscar el cajón con la etiqueta «HOY»: la luz se asoma por sus rendijas y cada tanto se mueve.
3. Tocarlo para que se abra. Las noches 14 y 15 son puertas, y la 24 es la chimenea.
4. Según la noche, romper el lacre del sobre, desenvolver el regalo 3D o recibir el cupón dorado.
5. El cajón queda abierto con un ícono dorado y suma una estrella a la constelación del 24.

**Cómo se conectan las 24 noches:**

- En la carta del 24, cada noche abierta es una estrella. Las estrellas se unen con una línea cuando se abrieron dos noches seguidas. Eso da un incentivo suave para no saltarse días, sin castigar: las noches pasadas siempre se pueden abrir después.
- **Regla de ritmo:** alterna lo emotivo (carta o foto), lo juguetón (vale, reto o regalo 3D) y lo sensorial (música o receta), y evita repetir tipo dos noches seguidas. En esta edición solo se repiten las noches 16 y 17 (dos vales), por las fechas de la posada y de la sesión de skincare.

---

## 2. Contenido de las 24 noches

> Los textos de ejemplo ya están cargados en el array `DIAS` de `index.html`, escritos en la voz de quien regala. `{para}` y `{de}` se sustituyen solos por los nombres.

| Noche | Título | Tipo | Qué es | Versión express (≈5 min) | Versión premium |
|---|---|---|---|---|---|
| 1 | Un día de casa de jengibre | Vale + regalo 3D | Casa de jengibre 3D para desenvolver, el vale para armar una de verdad juntos y la postal «Hoy empezó mi regalo» para presumir | Vale de plantilla | Kit real de casa de jengibre entregado con el vale |
| 2 | La primera foto | Foto | La foto más antigua juntos y lo que se sintió ese día | 1 foto + 2 líneas | Antes y después con fecha y lugar |
| 3 | Nuestra canción | Canción | Su canción suena en la página, con reproductor propio y botones para adelantar o regresar 10 s | MP3 de la canción | Dedicatoria grabada o cover de quien regala |
| 4 | Vale por una tarde de café y postre | Vale | Café, postre y plática sin celulares | Vale de plantilla | Reservación en su cafetería favorita |
| 5 | Cinco cosas que me enamoraron de ti | Carta + lista + 3D | Lista muy personal, con un corazón de cristal en 3D | 5 frases | Nota de voz leyendo la lista |
| 6 | Vale por una noche de película | Vale | Película, palomitas y cobija | Vale de plantilla | Caja física de palomitas y chocolate |
| 7 | Volvamos a donde nos conocimos | Plan + 3D | Esfera de nieve 3D y una tarjeta con dónde, cuándo y qué van a hacer, más el botón «Cómo llegar» | Lugar, fecha y hora reales | La foto de ese día para recrearla en el mismo lugar |
| 8 | Vale por una tarde de juegos de mesa | Vale | Juegos, botanas y revancha incluida | Vale de plantilla | Un juego de mesa nuevo envuelto |
| 9 | Vale por una cita sin celulares | Vale | Cupón dorado para dos horas sin pantallas | Vale de plantilla | Cena o plan preparado por quien regala |
| 10 | Mi día favorito | Video | Video cuadrado con frases por momento, barra por capítulos y botón «Me encanta» | Un video suyo de 20–30 s | Varios clips unidos de un día juntos |
| 11 | Ponche para dos | Receta + 3D | Ponche mexicano paso a paso, con una taza 3D | Receta en texto | Video vertical preparándolo |
| 12 | Una carta hecha a mano | Carta a mano | Foto o escaneo de una carta escrita a mano, que se ve en grande y se descarga | Foto con el celular | Escaneo con buena luz y la carta física guardada para el 24 |
| 13 | Vale por un masaje sin prisa | Vale | 20 minutos, crema y música | Vale de plantilla | Crema o aceite de regalo |
| 14 | Mi foto favorita de ti | Foto | La foto y por qué | 1 foto | 3 fotos con la historia de cada una |
| 15 | Un mensaje que no esperabas | Video | Mensajes de amistades y familia | Video de quien regala | Compilado de 4 a 6 personas (60–90 s) editado |
| 16 | Nuestra posada | Vale + piñata 3D | La piñata se rompe con 5 golpes y libera el vale de la posada | Vale de plantilla | Mini piñata real, bengalas y ponche |
| 17 | Vale por una sesión de skincare | Vale | Spa en casa para dos | Vale de plantilla | Kit de mascarillas y parches para ojos |
| 18 | Nuestra playlist de Navidad | Playlist | Disco de colección con vinilo girando, portadas de los álbumes, canciones que se abren en Spotify y «Guardar en Spotify» | Enlace a una playlist pública | Playlist propia con portada personalizada |
| 19 | Ruta de luces | Reto + 3D | Salir a ver luces navideñas, con un arbolito 3D | Pasos de plantilla | Ruta en su ciudad con 3 paradas en Google Maps |
| 20 | Vale comodín | Vale | Un «sí» a lo que pida | Vale de plantilla | Vale dorado impreso |
| 21 | La noche más larga del año | Carta + 3D (+ audio) | Solsticio de invierno (21 dic), con una vela 3D | Texto | Audio con música |
| 22 | Nuestro año en fotos | Galería | 12 fotos, una por mes | 6 a 12 fotos | Video recap con música |
| 23 | Un kit de tus dulces favoritos | Vale + regalo 3D | Caja de dulces 3D con la etiqueta «Para {para}» y el vale del kit | Vale de plantilla | Caja real con sus dulces favoritos |
| 24 | Nochebuena | Gran final | Ver §2.1 | Carta, postal y pista | Video-mensaje, oso de peluche real y carta impresa |

**Cómo se describe bien cada regalo:**

- **Cada vale** lleva cuatro datos:
  - `titulo`: qué es.
  - `detalle`: una frase.
  - `incluye`: de 2 a 4 cosas concretas.
  - `vigencia`: cuándo se canjea.

  En el cupón no aparece más texto. El boleto es horizontal cuando hay espacio y, en celular, se vuelve vertical con el talón abajo, para que nunca se deforme.
- **Cada regalo 3D** lleva `nombre` (qué es) y `nota` (qué significa). Se muestran hasta que se desenvuelve, para no arruinar la sorpresa.
- En las noches de vale que traen regalo 3D (1, 16 y 23), el cupón aparece borroso hasta que se abre el regalo o se rompe la piñata.

```js
{ dia: 4, tipo: 'vale', titulo: 'Vale por una tarde de café y postre',
  vale: { titulo: 'Una tarde de café y postre', detalle: 'Tú escoges la cafetería; yo invito.',
    incluye: ['Tu café favorito', 'El postre que se te antoje', 'Plática sin celulares en la mesa'],
    vigencia: 'Cualquier tarde de diciembre.' } },
```

### 2.1 El día 24 como gran final (ya programado)

1. **La chimenea:** al tocar el cajón 24 se encienden en cadena todas las luces de la casa. Luego se abre el cajón y cae una lluvia dorada que termina en un destello que llena la pantalla. Si no hay música de fondo, suena «Noche de paz» en cajita musical.
2. **El regalo:** un oso de peluche en 3D para desenvolver.
3. **El corazón de estrellas:** al abrir, 24 estrellas se encienden mientras se dibuja un corazón dorado que se llena, late y suelta corazones. Se puede tocar para que vuelva a latir. Se ven encendidas las noches que abrió.
4. **Mensaje emotivo:** la carta más larga del calendario, con el video-mensaje de quien regala.
5. **Puente al mundo real:** la pista lleva al regalo físico («búscalo donde guardamos las cobijas»).
6. **Postal para presumir:** una imagen vertical de 1080×1920 con la casita, una foto, el corazón y cuántas estrellas encendió. «Compartir mi regalo» abre el menú de compartir del celular (WhatsApp, Instagram…) y «Descargar» la guarda. Es publicidad orgánica para ti: pon tu marca en `marcaPostal`.
7. **Opcional:** un PDF con la carta para imprimir, usando el campo `archivo: { url, texto }`.

### 2.2 Qué pedirle a quien regala (formulario de personalización)

- Nombres o apodos (`para`, `de`) y número de WhatsApp para canjear vales.
- **Fotos:** la primera foto juntos, su foto favorita y una por mes (12).
- **Música:**
  - Su canción en MP3 (o un enlace de Spotify o YouTube).
  - Opcional: una canción para la música de fondo.
  - El enlace de su playlist de Spotify y la lista de canciones que trae.
- **Textos:** cinco razones y las cartas (pueden ser notas sueltas; tú las pules).
- **Carta a mano:** una foto o un escaneo de una carta escrita a mano por quien regala.
- **Vales:** qué incluye cada uno, cuándo se puede canjear y el monto del aguinaldo.
- **Noche 7:** dónde se conocieron, y qué día y a qué hora quieren volver.
- **Videos:** el de las noches 15 y 24, y el lugar donde esconderá el regalo físico del 24.
- **Horarios:** hora de apertura (medianoche o, por ejemplo, 19:00) y del recordatorio.

---

## 3. Diseño UX/UI: «La casita de 24 cajones» (versión 9)

> **Versiones anteriores:**
> - **v1** (cuadrícula de puertas): `anteriores/index-v1.html`.
> - **v2** (casa colonial de noche): `anteriores/index-v2.html`.
> - **v3:** cambió a la casita de cajones en tonos neutros, inspirada en la foto de producto.
>
> **Lo nuevo en v4:**
> - Día y noche según la hora.
> - Luces al azar y humo en la chimenea.
> - Íconos de línea en lugar de emojis.
> - Luz dentro de los cajones cerrados.
> - Puertas 14 y 15 más bajas.
> - Corona más visible.
>
> **Lo nuevo en v5 y v6:**
> - La casita está en un pueblito nevado, con montañas y bosque (v5).
> - Boletos que se acomodan al ancho (v5).
> - Palacete de lujo (v6): marcos dorados con filigrana, cornisas talladas, columnas de mármol, guirnaldas con moños de terciopelo, esferas, cristales, candelabros, pinos en macetas doradas y estrella en la punta.
>
> **Lo nuevo en v7 y v8:**
> - Video de fondo en la pantalla de inicio y otro detrás de la casita, y melodía de diciembre (v7).
> - Paleta «noche nevada» (v8): todo combina con los videos.
>   - La casa es azul hielo con marcos dorados.
>   - Los botones y las esferas colgantes son de cristal, y «contigo» brilla en neón rosa.
>   - Los moños y la corona son frambuesa; las luces, cálidas, rosas, cian y lavanda.
>   - La carta y el sobre son de papel helado con lacre frambuesa. El cupón sigue dorado.
>   - Con video, la nieve bajo la casa se funde con la calle del video.
>
> **Lo nuevo en v9:**
> - La casita ahora es un **render 3D realista**, con la misma forma y los mismos cajones: laca azul hielo, oro, mármol, tejas, ladrillo, nieve, miles de agujas de pino, terciopelo y sombras suaves.
> - Al abrir un cajón se ve su interior iluminado, y las puertas 14 y 15 giran como puertas.
> - Las luces, las velas, el humo y las iniciales siguen animados encima.

### 3.1 Flujo de usuario

| # | Momento | Qué ve y qué pasa |
|---|---|---|
| 1 | **Entra al enlace** | Aparece la pantalla de inicio con un video de fondo (calle nevada con neones), «Para Sofía», el título y «Toca para abrir 🎶». El toque enciende la melodía de diciembre y abre la casita: el título aparece letra por letra, la casa sube y los cajones aparecen uno por uno sobre el video de una calle nevada de noche. |
| 2 | **Día o noche** | De 7:00 a 18:30 (hora de quien abre) hay cielo claro, sol y nieve. El resto del tiempo, cielo azul marino, luna y estrellas, con la casa, las ventanas del pueblito y los faroles encendidos. **Con video de fondo** (`videoCasa`) siempre se ve de noche, porque el video es de noche. |
| 3 | **Fecha verificada** | Tarjeta de estado con punto verde, cian de noche («Hoy es martes, 17 de noviembre. ¡Ya casi empezamos!») y la cuenta regresiva. |
| 4 | **La casa** | Un render 3D sobre la calle nevada. **Arriba:** la corona con las iniciales cuelga de un moño bajo la estrella dorada, y la chimenea de ladrillo (cajón 24) echa humo. **Los cajones, en orden:** 1–3 en el frontón de escamas, el 4 ancho, 5–20 en la fachada y 21–23 en el zócalo. **Puertas 14 y 15:** tienen encima una ventana en arco iluminada, con guirnalda, moño, cristales y un candelabro a cada lado. **Detalles:** marcos dorados, columnas de mármol, cornisa con nieve y carámbanos, ventanas laterales encendidas, dos pinos y dos faroles. **Luces:** 236 que se prenden y apagan al azar. |
| 5 | **Cajón disponible** | La luz cálida se asoma por la muesca y titila. El de hoy lleva la etiqueta «HOY» y se mueve cada 7 a 11 s. |
| 6 | **Tocar** | Cruje la madera, el cajón se abre (las puertas giran) y salen destellos. |
| 7 | **Lo que hay dentro** | **Carta:** un sobre vuela al centro con un lacre de iniciales que se rompe. **Regalo 3D:** una caja que se desenvuelve. **Cupón:** el boleto dorado sale volando del cajón. **Piñata:** hay que darle 5 golpes. |
| 8 | **La carta** | Papel marfil con filete dorado (de noche, papel helado con filete azul y acentos frambuesa), número, fecha y tipo con su ícono. Trae los bloques de esa noche: polaroid, galería, reproductor, video, plan con lugar y hora, carta a mano, playlist, receta, reto o constelación. |
| 9 | **Cajón ya abierto** | Se queda abierto, con el interior iluminado, y muestra un ícono de línea dorada según el tipo de noche (o la miniatura de la foto). Si se vuelve a tocar, abre directo, sin sobre. |
| 10 | **Cajón futuro** | Tiembla y avisa: «🎀 Este cajón todavía está cerrado. La noche 15 se abre el martes, 15 de diciembre (faltan 5 noches).» |
| 11 | **Cerrar** | Con ×, Esc o tocando fuera de la carta. Con ‹ › se pasa a otras noches abiertas. El foco vuelve al cajón. |
| 12 | **Noche 24** | Gran final (§2.1). |
| 13 | **Sin conexión** | Falla cerrado, con «Reintentar» y un reintento automático cada 30 s. |

### 3.2 Guía de estilo visual

**Paleta** (variables en `:root`; las de noche están en la sección 9 del `<style>`, y encima va la paleta «noche nevada» de la sección 13, que combina con los videos):

| Grupo | Variables y HEX | Uso |
|---|---|---|
| Oro | `--oro` `#C9A262`, `--oro-claro` `#E4CC98`, `--oro-oscuro` `#9C7438`, `--bronce` `#8C6631` | Números, filetes, botones e íconos |
| Texto | `--cacao` `#4A3A2F`, `--texto` `#5B4B3F`, `--texto-suave` `#8B7B6D` | Portada de día |
| Cajones | `frente` y `campo` en `src/casa3d.js` (marfil `#EFD9AE` y `#FFEDC6`) | Frentes marfil con marco de oro; los números van en HTML |
| Acentos | `--rosa` `#C99A93`, `--salvia` `#9AAA8C` | Dedicatoria y esferas colgantes |
| Carta | Día: `--papel` `#FBF6EC`, `--papel-2` `#F1E4CC`, `--tinta` `#2E2620`, `--tinta-roja` `#9B4D46`. Noche: `#F7F9FF`, `#E3EBFB`, `#18204A` y frambuesa `#B4306F` | Papel, texto, capitular y firma |
| Casa 3D de día | `TEMAS.dia` en `src/casa3d.js`: muro `#F1E5D4`, tejas `#874536`–`#AD604B`, marfil `#FFF7EC` | Sin video, de día |
| Casa 3D de noche | `TEMAS.noche`: muro `#8EA0DC`, moldura `#E6ECFF`, tejas `#28377F`–`#4157AC`, nieve `#D5E4FF` | La casa sobre el video nocturno |
| Cielo | Día `#C6DAE9` → `#F3ECE2`; noche `#070C24` → `#3A3158` | Fondo |
| Pueblito y bosque | `--p-…` (montañas, bosque, casas, ventanas, pinos) y `--suelo-1` / `--suelo-2` (nieve), de día y de noche | El lugar donde está la casita (sección 10 del `<style>`) |
| Luces | `#FFE7A8`, `#FFD36E`, `#FF8FD0`, `#8FD8FF`, `#C4B8FF` | Cálida, dorada, rosa neón, cian y lavanda, como los neones de los videos |
| Lujo | Oro `#DDA248`, terciopelo frambuesa `#93093F`, bayas `#C4134F`, esferas frambuesa, champán, azul hielo y perla | En el render (`materiales` en `src/casa3d.js`) |
| Noche nevada | Neón rosa `#FF9AD2`, cian `#8FD8FF`, lavanda `#B4ABFF`, cristal azul noche `rgba(12,18,58,.5)` y números `#FFD98F` | «contigo», etiquetas y paneles de cristal, esferas colgantes, «HOY», avisos y panel de música (sección 13) |

**Contraste:**

| Texto | Fondo | Contraste |
|---|---|---|
| Cacao (de día) | Cielo claro | 7:1 o más |
| Blanco nieve (de noche) | Azul marino | 10:1 o más |
| Lavanda de la intro (de noche) | Azul marino | 6,8:1 o más |
| Tinta | Papel de la carta (marfil o helado) | 12:1 o más |
| Frambuesa (de noche) | Papel helado | 5,5:1 |

Todos cumplen el nivel AA o el AAA.

**Tipografías** (Google Fonts):

| Rol | Fuente | Alternativas gratis |
|---|---|---|
| Display: título, números de los cajones, títulos de carta y vale | **Bodoni Moda** | Playfair Display, DM Serif Display |
| Manuscrita: «contigo», dedicatoria, firma, lacre e iniciales | **Parisienne** | Great Vibes, Pinyon Script |
| Cuerpo de la carta | **Cormorant Garamond** 500–700 | Lora, EB Garamond |
| Interfaz: botones, etiquetas, vale | **Outfit** 400–700 | DM Sans, Manrope |

La imagen de muestra de la carta a mano se generó con **La Belle Aurore** (licencia OFL). Esa fuente no se carga en la página.

**Íconos:** son de línea dorada, en SVG dentro del HTML (símbolos `#l-…`): sobre, boleto, regalo, nota, disco, foto, video, pin, taza, estrella, pluma, reloj, descarga y destello.

**Anatomía de la casa:** cuatro capas apiladas en el mismo lienzo de 1000×1680.

1. **Fondo** (`media/casa/noche-fondo.webp`): fachada, frontón, techo, chimenea, costado y el interior de cada cajón.
2. **Cajones:** 24 botones HTML. Cada frente es un recorte de `noche-cajones.webp` y el número va en HTML.
3. **Adornos** (`noche-adornos.webp`): guirnaldas, corona, moños, cristales, candelabros, nieve, pinos, faroles y los focos apagados.
4. **Efectos** (SVG): luces, brillos, llamas, humo e iniciales (salen solas de `para` y `de`), con las posiciones de `media/casa/casa-datos.js`.

De día se usan las mismas capas con el prefijo `dia-`. Las imágenes se generan con código (§4.9).

- **El lugar** (lo dibuja `construirPaisaje`): montañas nevadas, un bosque de pinos con nieve y un pueblito con techos nevados, una torre del reloj y faroles. De noche se encienden sus ventanas.
- **Cielo:** cambia de día a noche, con sol o luna. La nieve cae por delante de la casita y, de noche, hay estrellas.

### 3.3 Animaciones

| Animación | Herramienta | Detalle |
|---|---|---|
| Entrada | GSAP `SplitText` + timeline | Letras que suben, «contigo» se revela con `clip-path`, la casa sube y caen las esferas colgantes |
| Abrir cajón | GSAP | El frente gira hacia abajo (`rotationX −74°`) o, en las puertas, de lado (`rotationY ±80°`) |
| Luz adentro | CSS `@keyframes` | Cada cajón titila a destiempo |
| Luces | JS + transición CSS | Cada 70–180 ms cambian de 2 a 5 focos al azar |
| Humo | CSS `@keyframes` + desenfoque SVG | 14 bocanadas que suben y se abren |
| Día y noche | Transiciones CSS | El cielo y el paisaje cambian en 2,4 s y los textos en 1,6 s |
| Nieve y estrellas | Dos `canvas` | Estrellas detrás de todo (de noche) y copos que caen por delante de la casita |
| Vuelo del sobre | `MotionPathPlugin` | Curva desde el cajón hasta el centro |
| Romper lacre | Timeline | Dos mitades que caen, la solapa gira y la carta sube |
| Cupón | Timeline + canvas-confetti | El boleto sale del cajón, lo cruza un brillo y caen estrellitas |
| Regalos 3D | three.js | La caja se desenvuelve, cada regalo reacciona al tocarlo y la piñata se rompe con lluvia de dulces |
| Corazón de estrellas | `DrawSVGPlugin` y `MotionPathPlugin` | Dos cometas dibujan el corazón, las estrellas se encienden y late en la carta del 24 |
| Mi día favorito | CSS y video | El título aparece y se va, cada frase entra con desenfoque y «Me encanta» suelta corazones |
| Playlist | CSS y GSAP | El vinilo gira y las canciones entran una por una |
| Gran final | Timeline + canvas-confetti | Luces en cadena, lluvia dorada y destello |
| Velas | CSS `@keyframes` | Las llamas de los candelabros titilan |

Con `prefers-reduced-motion` no hay intro, ni sobre, ni confeti, ni humo, y las luces quedan encendidas fijas.

### 3.4 Diseño responsive

| Dispositivo | Distribución | Detalles |
|---|---|---|
| Celular (menos de 1000 px) | Una columna: portada arriba y casa abajo | La casa ocupa todo el ancho (hasta 560 px) y los cajones escalan con container queries. Verificado a 375 px sin scroll horizontal. El paisaje se asoma detrás del techo (montañas, bosque y pueblito) y la nieve sigue hasta el pie de página. |
| Escritorio (1000 px o más) | Dos columnas | Portada a la izquierda y la casa a la derecha, parada en la nieve, con el pueblito y el bosque detrás. |

### 3.5 Microinteracciones

- **Abrir:** tocar un cajón lo abre. Con teclado, Tab y Enter.
- **Hover** en escritorio: el frente baja un poco y deja ver la luz de adentro.
- **Esferas colgantes:**
  - **🔊** apaga y prende el sonido sintetizado: madera, bisagra, papel, lacre y campanas.
  - **🎵** abre el panel de la música de fondo: play y pausa, ±10 s y barra para adelantar.
  - **🔔** descarga el recordatorio diario (.ics).
- **Música de fondo:** se pausa sola cuando suena la canción dedicada o un video, y regresa al terminar.
- **Canción dedicada:** reproductor con disco que gira, botones de ±10 s y barra arrastrable.
- **Regalos 3D:** se giran con el dedo y reaccionan al tocarlos. La piñata pide 5 golpes.
- **Vales:** «Canjear por WhatsApp» abre el chat con el mensaje listo y cae el sello «CANJEADO».
- **Retos:** «Marcar como cumplido» lanza estrellitas.
- **Carta a mano:** al tocarla se ve en grande, y «Descargar la carta» la guarda.
- **Postal para compartir** (1080×1920) el 24.

---

## 4. Implementación técnica (front-end)

### 4.1 Enfoque recomendado: HTML/CSS/JS puro

| Opción | A favor | En contra | ¿Para ti? |
|---|---|---|---|
| **HTML/CSS/JS + librerías locales (elegida)** | No se compila nada para personalizar: copias la carpeta, cambias `CONFIG` y `DIAS`, y publicas. GSAP da animaciones de nivel agencia y three.js los regalos 3D. `regalos3d.js` (646 KB) solo se descarga al abrir un regalo. | Hay que editar un archivo de código, aunque está separado y comentado. | ✅ Encaja con «sigo código con ayuda» y produces un regalo por carpeta. |
| No-code (Carrd, Wix, Framer) con embed | Editor visual. | Los embeds suelen romper el modal, el scroll y la altura; dependes de un plan de pago y no controlas la fecha. | ❌ |
| Generador estático (Astro, Eleventy) | Plantilla y datos en JSON; ideal para cientos de regalos. | Requiere Node, build y despliegue. | Más adelante, si produces muchos al mes |

### 4.2 Estructura de la carpeta y del archivo

```
calendario-adviento/
├── index.html             ← el calendario (estilos, casa, CONTENIDO y LÓGICA)
├── vendor/                ← GSAP 3.15.1 + plugins, canvas-confetti 1.9.4, regalos3d.js (three.js 0.187 + modelos) y licencias
├── media/                 ← fotos, canciones, videos, la carta a mano y la casita 3D (media/casa/)
├── src/regalos3d.js       ← código fuente de los regalos 3D (se compila a vendor/regalos3d.js; ver §4.8)
├── src/casa3d.js          ← modelo 3D de la casita (ver §4.9)
├── src/renderizar-casa.mjs← programa que convierte ese modelo en las imágenes de media/casa/
├── demo-desbloqueado.html ← copia con los 24 cajones abiertos para mostrar o grabar (no la publiques con un regalo)
├── anteriores/            ← versiones 1 y 2
└── GUIA.md
```

1. `<style>`, en este orden:
   1. **TEMA:** la paleta.
   2. Base.
   3. Botones (etiqueta de regalo, cinta y esferas colgantes).
   4. Portada.
   5. La casita (imágenes en capas), los cajones, las luces y los efectos.
   6. Sobre con lacre y carta.
   7. Carta en paleta neutra, visor 3D y portada de la música.
   8. Pie y avisos.
   9. **Día y noche**, cielo, íconos y bloques de contenido.
   10. **El lugar:** pueblito, bosque y nieve.
   11. **Videos de fondo:** pantalla de inicio y detrás de la casita.
   12. **Paleta «noche nevada»:** los colores de noche que combinan con los videos.
   13. Movimiento reducido.
2. En `<head>`, un script mínimo pone el día o la noche antes de pintar la página.
3. **Marcado:**
   - Cielo con sol y luna, y dos `canvas` (estrellas atrás y nieve al frente).
   - El paisaje (montañas, bosque y pueblito) detrás de la casita.
   - Portada.
   - La casa: dos imágenes, los cajones y el SVG de efectos (humo, luces, velas e iniciales).
   - `<dialog>` con el sobre y la carta.
   - Panel de música, portada «Toca para abrir» y símbolos SVG (íconos).
4. `<script>` de **CONTENIDO**: `CONFIG` y `DIAS`.
5. Librerías de `vendor/`, con respaldo automático desde jsDelivr.
6. `<script>` de **LÓGICA**, en este orden:
   1. Utilidades.
   2. Progreso guardado.
   3. Fecha confiable.
   4. Estado.
   5. Constelación y descargas.
   6. Contenido de la carta.
   7. Sonido.
   8. La casita, sus cajones, sus efectos y el paisaje.
   9. Regalos 3D.
   10. Avisos y cielo.
   11. Día y noche.
   12. Luces.
   13. Música de fondo.
   14. Arranque.

### 4.3 Cómo se obtiene la fecha (requisito crítico)

```
carga de la página
   ├─► WorldTimeAPI (America/Mexico_City) ─┐
   ├─► TimeAPI.io (UTC) ───────────────────┤  Promise.any → gana la primera respuesta válida
   ├─► Cloudflare /cdn-cgi/trace (ts=) ────┤  (cada una con límite de 6 s y validación 2024–2100)
   └─► HEAD a tu propio servidor (Date) ───┘
                     │
        hora_servidor + medio viaje de red
                     │
   ahora() = base + (performance.now() − instante de la respuesta)   ← no usa el reloj del dispositivo
                     │
   Intl.DateTimeFormat(timeZone: CONFIG.zonaHoraria) → noches abiertas = cajones cuyo «1–24 dic, horaApertura» ya pasó
```

- **Por qué no `new Date()`:** si alguien adelanta la hora de su celular, `new Date()` cambia y `performance.now()` no. El calendario nunca usa el reloj del dispositivo para decidir qué se abre.
- **Prueba real (17 nov 2026):**

  | Fuente | Resultado |
  |---|---|
  | WorldTimeAPI | Falla («Failed to fetch») |
  | TimeAPI.io | OK, 566 ms |
  | Cloudflare | OK, 38 ms |
  | Tu servidor | OK, 9 ms |

  La redundancia no es opcional.
- **Si todas fallan:** el calendario no abre nada nuevo (falla cerrado). Muestra «No pudimos verificar la fecha…», un botón «Reintentar» y reintenta solo cada 30 s. Si la persona ya había abierto noches antes, las sigue viendo (se guarda el máximo verificado).
- **Si la página queda abierta:** a medianoche (o a la `horaApertura`) se abre el siguiente cajón solo. Al volver a la pestaña tras más de 5 minutos se re-sincroniza.
- **Día y noche:** usa la hora local de quien abre la página, con la hora verificada en cuanto la tiene. El reloj del dispositivo solo decide el color, nunca qué cajón se abre.

### 4.4 Personalizar sin tocar la lógica

**Por regalo**, en el `<script>` de CONTENIDO:

| Campo de `CONFIG` | Qué hace | Ejemplo |
|---|---|---|
| `para`, `de` | Nombres. Se usan en la dedicatoria, la firma, los vales, las iniciales de la corona y del lacre, y la postal | `'Sofía'`, `'Diego'` |
| `titulo`, `intro` | Título (admite `<em>`) y texto de bienvenida | `'24 noches <em>contigo</em>'` |
| `anio` | Año de la edición. **Actualízalo cada año** | `2026` |
| `zonaHoraria` | Zona en la que se abren los cajones | `'America/Mexico_City'`, `'America/Bogota'` |
| `horaApertura` | Hora en que se abre cada cajón | `0` (medianoche) o `19` |
| `horaRecordatorio` | Hora de la alarma diaria (.ics) | `'20:00'` |
| `whatsapp` | Número para canjear vales, con lada y sin `+` (vacío = elegir el contacto) | `'5215512345678'` |
| `idCalendario` | Identificador único que separa el progreso guardado | `'sofia-diego-2026'` |
| `firmaPie` | Texto del pie de página | `'Hecho con amor ✨'` |
| `musicaFondo` | MP3 que suena al entrar (`''` = sin música) | `'media/melodia-diciembre.mp3'` |
| `musicaFondoDesde` | Segundo en el que empieza la música de fondo | `0` o `30` (para saltar la intro) |
| `tema` | `'auto'`: de día de 7:00 a 18:30 y de noche el resto. `'dia'` o `'noche'` lo dejan fijo. Con `videoCasa` siempre es de noche | `'auto'` |
| `videoInicio` | Video de fondo de la pantalla de inicio (`''` = sin video). Su portada es el `.jpg` con el mismo nombre | `'media/fondo-inicio.mp4'` |
| `fotoPostal` | Foto que sale en la postal del día 24 (`''` = sin foto) | `'media/foto-favorita.webp'` |
| `marcaPostal` | Firma pequeña al pie de la postal, por ejemplo tu marca | `''` |
| `videoCasa` | Video de fondo detrás de la casita (`''` = cielo dibujado, pueblito y día y noche) | `'media/fondo-casa.mp4'` |
| `abrirTodo` | Vista previa: abre los 24 cajones sin importar la fecha y muestra la cinta «VISTA PREVIA». **Debe quedar en `false` al publicar** | `false` |
| `modoPrueba` | Activa `?fecha=` y `?falla=1`. **Debe quedar en `false` al publicar** | `false` |

**Campos de cada noche en `DIAS`:**

- **Siempre:** `dia`, `tipo` y `titulo`.
- **`texto`:** párrafos separados por una línea en blanco; se vale `<b>`, `<i>` y `<a>`. En los vales no se muestra.
- **Tipos:** `carta`, `manuscrita`, `foto`, `cancion`, `playlist`, `vale`, `reto`, `audio`, `video`, `preguntas`, `receta`, `lugar` y `final`. El tipo decide el ícono dorado del cajón y la etiqueta de la carta.
- **Opcionales:**

| Campo | Para qué |
|---|---|
| `regalo: { modelo, nombre, nota, sorpresa }` | Regalo 3D para desenvolver (modelos en §4.8). Con `sorpresa: true`, lo de abajo queda borroso hasta abrirlo o romperlo; en los vales con regalo pasa siempre |
| `vale: { titulo, detalle, incluye: [], vigencia }` | El cupón dorado |
| `foto` + `pie`, `fotos: []` | Polaroid o galería |
| `cancion: { titulo, artista, audio, dedicatoria }` | Reproductor propio con un MP3. Sin MP3, usa `enlace` de Spotify o YouTube |
| `audio`, `video` + `formatoVideo` | Nota de voz y video (`'horizontal'` o `'vertical'`) |
| `cine: { video, portada, antetitulo, momentos: [{ en, texto }], final }` | Diseño «Mi día favorito»: video cuadrado **sin sonido** (la música de fondo sigue), una frase en el segundo `en` de cada momento y una pantalla final |
| `portada: { titulo }` | Texto de la portada del disco en la playlist (por defecto, «Nuestra Navidad») |
| `lugar: { nombre, detalle, cuando, plan: [], mapa }` | Tarjeta con dónde, cuándo y qué van a hacer, más el botón «Cómo llegar» |
| `manuscrita: { imagen, descarga }` | Foto o escaneo de una carta a mano, con botón para descargarla (`descarga` es el nombre del archivo que se guarda) |
| `spotify` | Enlace de la playlist: botón de reproducir y «Guardar en Spotify» |
| `lista` | Lista con corazones. En la playlist, cada canción es `{ titulo, artista, portada }` (la imagen del álbum, en `media/portadas/`) o el texto «Título — Artista»; al tocarla se busca en Spotify |
| `pasos`, `ingredientes`, `preguntas` | Retos, recetas y preguntas |
| `posdata`, `pista`, `archivo: { url, texto }`, `firma` | Extras de la carta |
| `postal: true` | Muestra la postal para compartir. En la noche 24 presume el calendario completo; en las demás, su cajón abierto con «¡Hoy!» y cuántas sorpresas faltan (la demo la usa en el 1 y el 24) |

Los medios se reconocen solos:

- Spotify: track, playlist o álbum.
- YouTube: normal, `youtu.be` o Shorts (se incrusta con `youtube-nocookie`).
- `.mp4` y `.mp3`/`.m4a` propios.

**Medios:** ponlos en la carpeta `media/`, por ejemplo `foto: 'media/primera-foto.webp'`.

| Medio | Formato y tamaño |
|---|---|
| Fotos | WebP de 1200 px de ancho, menos de 300 KB |
| Carta a mano | JPG de unos 1200 px de ancho y menos de 400 KB. Fotografíala de frente, con luz de día y sin sombras |
| Canciones | `.mp3` de 128 kbps. Los de la demo pesan 6 MB y conviene comprimirlos |
| Videos | `.mp4` H.264 en 720p, menos de 5 MB. Si son largos, súbelos a YouTube como «no listado» |

**Diseño:**

- **Colores de día:** cambia el bloque `:root`; para el paisaje, las `--p-…` y `--suelo-…` (sección 10). Los colores de la casa están en el modelo 3D (§4.9).
- **Colores de noche:** `html[data-tema="noche"]`, en la sección 9. Encima va la sección 12 («noche nevada»), con los colores tomados de los videos: botones y esferas de cristal, neón rosa y cian, y carta y sobre helados. **Si cambias los videos de fondo**, ajusta ahí los colores y, si quieres, los de la casa (§4.9).
- **Fuentes:** sustituye el `<link>` de Google Fonts y las variables `--f-display`, `--f-script`, `--f-carta` y `--f-ui`.
- **Colores de las luces:** cámbialos juntos en la lista `COLORES_LUZ` (en la LÓGICA), en los degradados `halo-0` a `halo-4` (SVG de efectos) y en `focos` de `src/casa3d.js` (y vuelve a generar la casa).

### 4.5 Cómo probarlo (sin cambiar la hora de tu compu)

Primero levanta el servidor local:

```powershell
python -m http.server 5520
```

Luego:

1. **Vista previa** (así está la demo): con `abrirTodo: true` se ven los 24 cajones abiertos, con fecha simulada del 24 a las 21:00. El progreso de la vista previa se guarda aparte.
2. **Día y noche:** abre `http://localhost:5520/?tema=dia` o `…/?tema=noche`. Sin parámetro, sigue la hora real.
3. **Fechas:** pon `abrirTodo: false` y `modoPrueba: true`. Aparecen la cinta «MODO PRUEBA», la fuente de la hora y avisos de los medios que falten. Luego abre:
   - `http://localhost:5520/?fecha=2026-11-30T23:59`: espera un minuto y verás abrirse la noche 1 en vivo.
   - `…/?fecha=2026-12-10T21:00`: noches 1–10 abiertas y la 10 marcada como «HOY».
   - `…/?fecha=2026-12-24T21:00`: gran final con luces, confeti, corazón de estrellas y postal.
   - `…/?falla=1`: simula que todas las APIs de hora fallan.
4. Usa «Reiniciar progreso (prueba)» para empezar de cero.
5. **Vuelve a poner `modoPrueba: false` y `abrirTodo: false`.** En producción esos parámetros se ignoran.

Para regenerar `demo-desbloqueado.html` (siempre desbloqueada) después de cambiar `index.html`:

```powershell
(Get-Content index.html -Raw -Encoding utf8).Replace("idCalendario: 'sofia-diego-2026'", "idCalendario: 'demo-desbloqueado'").Replace('abrirTodo: false,', 'abrirTodo: true, ') | Set-Content demo-desbloqueado.html -Encoding utf8 -NoNewline
```

### 4.6 Seguridad: limitaciones del prototipo y cómo se mitiga en producción

| Limitación del prototipo | Riesgo real | Mitigación en producción |
|---|---|---|
| El contenido de las 24 noches va dentro del HTML | Alguien curioso usa «Ver código fuente» y lee todo (incluidos los vales y el monto del aguinaldo) | **Servir cada noche desde una función serverless** que compruebe la fecha con el reloj del servidor (abajo) |
| Las DevTools permiten alterar variables o respuestas de `fetch` | Un usuario técnico puede forzar la apertura | Lo mismo: si el contenido no está en el navegador, no hay nada que forzar |
| `localStorage` es editable | Puede marcar visitas o vales falsos | Irrelevante en un regalo; si importara, se guarda en el servidor |
| Las URL de fotos, audio, video y la carta a mano son públicas | Quien tenga la URL ve el archivo | Nombres no adivinables, YouTube «no listado» y URL firmadas con caducidad (Cloudinary o Cloudflare R2) |
| APIs de hora de terceros | Caídas (WorldTimeAPI hoy) o límites de uso; conocen la IP del visitante | 4 fuentes en paralelo; en producción puedes dejar solo «tu servidor» y Cloudflare. Menciónalo en tu aviso de privacidad |
| El enlace se puede reenviar | Otra persona lo abre | Ruta no adivinable por regalo (`/r/sofia-diego-8f3k2/`) más `noindex`. Si hiciera falta, un código de acceso en la misma función |
| Videos de fondo bajados de TikTok | Son de otros creadores (aparecen sus nombres de usuario) | Para un regalo privado el riesgo es bajo. Para vender el calendario, pide permiso a los creadores o usa videos con licencia (Pexels, Mixkit) |
| Canciones comerciales en `media/` | Tienen derechos de autor | En un regalo privado con enlace no adivinable el riesgo es bajo. No las uses en demos públicas, en tu publicidad ni en videos para redes; ahí usa música libre de regalías (Pixabay Music) |
| Portadas de álbumes (`media/portadas/`) | Son de las disqueras (bajadas del catálogo de iTunes, de Apple) | En un regalo privado el riesgo es bajo. No las uses en publicidad, en demos públicas ni para vender el calendario; ahí usa tus propias imágenes o quita `portada` |

**Mitigación recomendada:** una Netlify Function de unas 20 líneas. Mueve el array `DIAS` a un archivo del servidor:

```js
// netlify/functions/noche.mjs  →  GET /api/noche?n=7
import { DIAS } from './contenido.mjs';           // export const DIAS = [ ...las 24 noches... ]
const ZONA = 'America/Mexico_City', ANIO = 2026, HORA_APERTURA = 0;

function nochesAbiertas(ahora = Date.now()) {       // reloj del SERVIDOR: el usuario no lo controla
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: ZONA, year: 'numeric',
    month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }).formatToParts(ahora).map((x) => [x.type, Number(x.value)]));
  if (p.year > ANIO) return 24;
  if (p.year < ANIO || p.month < 12) return 0;
  return Math.min(24, p.hour >= HORA_APERTURA ? p.day : p.day - 1);
}

export default async (req) => {
  const n = Number(new URL(req.url).searchParams.get('n'));
  if (!Number.isInteger(n) || n < 1 || n > 24) return new Response('Noche inválida', { status: 400 });
  if (n > nochesAbiertas()) return new Response('Aún no 🔒', { status: 403 });
  return Response.json(DIAS[n - 1], { headers: { 'Cache-Control': 'no-store' } });
};
export const config = { path: '/api/noche' };
```

**Cambio en el front:** en `abrirNoche`, en lugar de `datoDia(dia)` se usa `await (await fetch('/api/noche?n=' + dia)).json()`. Los números de los cajones pueden quedar en el HTML. Es un cambio de unas 10 líneas que puedo hacerte cuando lo necesites.

### 4.7 Publicar

1. **Revisa la configuración:**
   - `abrirTodo: false` y `modoPrueba: false`.
   - `idCalendario` único.
   - Los datos reales en `DIAS`.
2. **Una carpeta por regalo:**
   - Sube `index.html`, `vendor/` y `media/`.
   - No subas `demo-desbloqueado.html`, `anteriores/`, `src/` ni esta guía.
   - Usa una ruta no adivinable, por ejemplo `rotf.com/r/sofia-diego-8f3k2/`.
3. **Elige dónde publicar:**
   - **Netlify Drop:** arrastra la carpeta a <https://app.netlify.com/drop> y en 1 minuto tienes URL.
   - **GitHub Pages:** repo → Settings → Pages.
   - Las dos opciones son gratis, sirven HTTPS y dan la cabecera `Date` que usa la fuente «tu servidor».
4. **Vista previa al compartir:** llena `og:image` (1200×630) para que el enlace se vea bonito en WhatsApp. Pruébalo enviándotelo a ti.

**Qué se descarga y cuándo:**

| Al abrir la página | Después, solo si se usa |
|---|---|
| El HTML (unos 165 KB) | `regalos3d.js` (646 KB, unos 167 KB comprimido): al abrir un regalo |
| Las fuentes | Los videos: al darles play |
| GSAP y confetti (unos 140 KB) | |
| La pantalla de inicio: su video (3 MB) y el de la casita (1 MB) | |
| La música de fondo, por streaming | |

### 4.8 Regalos 3D: cómo cambiarlos

Para cambiar el regalo de una noche basta con cambiar `modelo` en `DIAS` (no hay que compilar nada):

| `modelo` | Regalo | `modelo` | Regalo |
|---|---|---|---|
| `oso` | Oso de peluche | `casaJengibre` | Casa de jengibre con humo en la chimenea |
| `ramo` | Ramo de rosas | `dulces` | Caja de dulces con etiqueta «Para {para}» |
| `globo` | Globo metálico de corazón | `esfera` | Esfera navideña con los nombres y el año |
| `esferaNieve` | Esfera de nieve (se agita al tocarla) | `corazon` | Corazón de cristal que late |
| `taza` | Taza | `vela` | Vela |
| `arbol` | Arbolito con luces | `pinata` | Piñata de burrito (se rompe con 5 golpes) |
| `avion` | Avión de papel | `estrella` | Estrella de papel colgante |

Solo si cambias el código de un modelo (`src/regalos3d.js`) hay que volver a compilar `vendor/regalos3d.js`:

```powershell
npm install three esbuild
```

```powershell
npx esbuild src/regalos3d.js --bundle --minify --format=iife --target=es2020 --legal-comments=eof --outfile=vendor/regalos3d.js
```

Si `npx` falla en tu compu, pídemelo y lo compilo.

### 4.9 La casita 3D: cómo cambiarla

Solo si quieres cambiar colores, materiales o adornos. Edita [src/casa3d.js](src/casa3d.js) (los colores están en `TEMAS`) y vuelve a generar las imágenes. Si mueves un cajón, cambia `CAJONES` en ese archivo **y** en `index.html`.

Necesitas Node 22 o más, ffmpeg, Edge o Chrome, y los paquetes de una sola vez:

```powershell
npm install three@0.187 esbuild
```

```powershell
node src/renderizar-casa.mjs
```

- Tarda entre 5 y 10 minutos con una tarjeta gráfica integrada.
- Para probar rápido: `node src/renderizar-casa.mjs --borrador --tema noche`.
- Para rehacer una sola capa: `--tema noche --capa adornos`.
- Si instalaste los paquetes en otra carpeta, indica su `node_modules` en la variable `THREE_MODULES`.

---

## 5. Assets y recursos

### 5.1 Lista de assets

| Asset | Formato y tamaño | ¿Necesario? | Dónde conseguirlo (gratis o barato) |
|---|---|---|---|
| Fotos de la pareja (noches 2, 14 y 22) | WebP de 1200 px, menos de 300 KB | Sí | Las da quien regala; comprímelas con [Squoosh](https://squoosh.app). Las de la demo son de Unsplash (licencia libre) |
| Carta escrita a mano (noche 12) | JPG de 1200 px, menos de 400 KB | Sí | Foto o escaneo de la carta real. La de la demo es una muestra generada |
| Canción dedicada | `.mp3` de 128 kbps | Sí | La da quien regala; para demos públicas, [Pixabay Music](https://pixabay.com/music/) |
| Melodía de fondo | `.mp3` | Ya incluida | «Noche de paz» (Gruber, 1818, dominio público) en cajita musical, generada con código: `media/melodia-diciembre.mp3` |
| Videos de fondo | `.mp4` H.264 vertical (576 × 1024), sin audio, menos de 4 MB, con su portada `.jpg` | Opcional | Los de la demo vienen de TikTok (ver §4.6). Recórtales anuncios del final y hazlos repetir sin salto con ffmpeg |
| Video «Mi día favorito» (noche 10) | `.mp4` H.264 cuadrado (720 × 720), sin audio, menos de 5 MB, con portada `.jpg` | Sí | Quien regala (en CapCut: formato 1:1 y sin sonido). El de la demo une clips de Mixkit (licencia libre) |
| Portadas de la playlist (noche 18) | `.jpg` cuadrada de unos 400 × 400 en `media/portadas/` | Opcional | Descarga la portada de cada álbum; sin imagen se ve un cuadro de color con una nota |
| Videos (noches 15 y 24) | `.mp4` H.264 en 720p o YouTube no listado | Sí | Quien regala; edítalos con CapCut. Los de la demo son de Mixkit (licencia libre) |
| Imagen para compartir (`og:image`) | JPG de 1200×630 | Muy recomendado | Canva o el prompt 1 de abajo |
| Casita 3D (3 imágenes de noche y 3 de día) | Render propio hecho con código (`src/casa3d.js`) | Ya incluidas | — |
| Luces, cielo y nieve | Dibujados con código (SVG, CSS y canvas) | Ya incluidos | — |
| Regalos 3D | Generados con código (three.js) | Ya incluidos | — |
| Íconos | SVG de línea dentro del HTML | Ya incluidos | Si quieres más: [Phosphor](https://phosphoricons.com), [Lucide](https://lucide.dev), [Tabler](https://tabler.io/icons) (licencia MIT) |
| Sonidos | Sintetizados con Web Audio | Ya incluidos | Si quieres grabaciones: [Pixabay Sound Effects](https://pixabay.com/sound-effects/), [Freesound](https://freesound.org) (CC0) |
| Nota de voz | `.m4a` o `.mp3` de 128 kbps | Opcional (noche 21) | Quien regala, desde WhatsApp o la app Grabadora |
| Mockups para tu tienda o redes | PNG | Marketing | Capturas reales (día y noche) sobre mockups de celular en Canva o Figma Community |

### 5.2 Prompts listos para IA de imagen

**Estilo base.** Pégalo en cualquier prompt para mantener la coherencia:
`miniature advent calendar house made of cream and gold wood, 24 small numbered drawers with warm golden light glowing from inside, pastel fairy lights along the roof edges, lush green wreath with red velvet bow on the gable, snow-frosted roof and brick chimney with soft smoke, standing in a snowy village with a pine forest and mountains behind, elegant illustration, soft shadows, no text`

Añade `soft pale winter sky, gentle snowfall` para la versión de día o `deep navy night sky, crescent moon, stars, cozy glow` para la de noche.

| # | Para qué | Herramienta | Prompt |
|---|---|---|---|
| 1 | `og:image` / portada | Midjourney | `[estilo base], night version, snowy hills with pine silhouettes, house on the right, empty space on the left for a title --ar 40:21 --style raw --v 7` |
| 2 | Set de iconos para tus redes | Midjourney | `sheet of 12 minimal gold line icons on cream background: envelope, ticket, gift box, music note, vinyl record, camera, play button, map pin, mug, star, fountain pen, sparkle, consistent thin stroke, centered grid --ar 3:2 --style raw --v 7` |
| 3 | Patrón sin costuras | Midjourney | `seamless pattern of tiny gold snowflakes, stars and string lights on cream #F6EFE5, subtle, low contrast, elegant --tile --v 7` |
| 5 | Vale ilustrado | Ideogram (maneja bien el texto) | `A golden vintage ticket coupon that reads "VALE POR UNA TARDE DE CAFÉ Y POSTRE", cream and gold paper, hand-drawn coffee cup and slice of cake, small snowflake corners, flat illustration, centered, 1:1`. Desactiva *Magic Prompt* para que respete el texto |
| 6 | Banner para tus redes | Ideogram | `Elegant promotional banner, cream advent house with 24 glowing drawers at night, headline text "24 noches contigo", subtitle "Calendario de Adviento para tu pareja", gold serif typography, minimal, 4:5` |
| 7 | Portada de reel | Midjourney | `[estilo base], close-up of one drawer opening with golden light spilling out, shallow depth of field, cozy night --ar 9:16 --style raw --v 7` |

> Si tu versión de Midjourney es más nueva, cambia `--v 7` por la última. Antes de usar una imagen, revisa siempre el texto, los números de los cajones y que sean 24.

---

## 6. Checklist final antes de publicar

**Contenido**
- [ ] Las 24 noches tienen datos reales; no queda texto de ejemplo («Sofía», «Diego», «Parque México», «$1,000»).
- [ ] `CONFIG.para`, `CONFIG.de`, `titulo`, `intro` y `firmaPie` son correctos (las iniciales de la corona salen de `para` y `de`).
- [ ] **Noche 7:** el lugar, el día y la hora son reales.
- [ ] **Noche 10:** el monto del aguinaldo es el real.
- [ ] **Noche 12:** la imagen es la foto de su carta escrita a mano.
- [ ] **Noche 18:** el enlace es su playlist (no «Christmas Hits») y las canciones de la lista coinciden.
- [ ] Cada vale tiene `incluye` y `vigencia` realistas.
- [ ] `whatsapp` abre el chat correcto.
- [ ] La pista del día 24 coincide con el lugar real del regalo físico.
- [ ] Revisaste ortografía y acentos (léelo en voz alta).

**Assets**
- [ ] Las fotos están en WebP de menos de 300 KB, con nombres de archivo sin espacios ni mayúsculas y rutas que funcionan.
- [ ] Los MP3 están comprimidos y suenan en iPhone y Android.
- [ ] Los videos se reproducen en iPhone; si son de YouTube, están «no listados» con incrustación permitida.
- [ ] La `og:image` está subida y la vista previa se ve en WhatsApp.
- [ ] Subiste la carpeta `vendor/` completa (incluye `regalos3d.js`) junto con `index.html` y `media/`.

**Fecha y desbloqueo**
- [ ] `anio: 2026`, `zonaHoraria` y `horaApertura` están bien.
- [ ] Con `modoPrueba: true` probaste `?fecha=2026-11-30T23:59`, `?fecha=2026-12-10T21:00`, `?fecha=2026-12-24T21:00` y `?falla=1`.
- [ ] **`abrirTodo: false` y `modoPrueba: false`**: en la versión publicada no aparecen las cintas «VISTA PREVIA» ni «MODO PRUEBA».
- [ ] En la URL publicada, `?fecha=2026-12-24` no abre nada y el estado dice «Hoy es…» con la fecha real.

**Diseño y responsive**
- [ ] `?tema=dia` y `?tema=noche` se ven bien, y sin parámetro la página sigue la hora.
- [ ] Se ven las luces, el humo y la luz dentro de los cajones cerrados.
- [ ] La casita se ve completa (fondo, cajones con número, guirnaldas y corona con las iniciales) y las luces parpadean.
- [ ] Si cambiaste el modelo 3D, volviste a generar las imágenes y subiste `media/casa/` completa.
- [ ] A 375 px, 390–430 px, tablet y escritorio no hay scroll horizontal y la casa se ve completa.
- [ ] El pueblito y el bosque se ven detrás de la casita (en celular se asoman alrededor del techo).
- [ ] Los boletos se ven horizontales en escritorio y verticales en celular, sin deformarse.

**Interactividad**
- [ ] El cajón se abre, sale el sobre y el lacre se rompe. Las puertas 14 y 15 giran y la chimenea hace el gran final.
- [ ] Los regalos 3D se desenvuelven y se giran con el dedo; la piñata se rompe al quinto golpe.
- [ ] En los vales con regalo, el cupón aparece al abrir el regalo.
- [ ] Abrir, cerrar (×, Esc, tocar fuera) y navegar con ‹ › funcionan.
- [ ] El cajón futuro tiembla y muestra el aviso.
- [ ] El vale abre WhatsApp y queda «CANJEADO»; el reto queda con ★.
- [ ] Aparece la pantalla de inicio con su video; al tocar «Toca para abrir» suena la melodía. El panel 🎵 pausa, adelanta y regresa, y la canción dedicada pausa la de fondo.
- [ ] Los videos de fondo se ven en la pantalla de inicio y detrás de la casa (con «reducir movimiento» o el modo de bajo consumo del iPhone se ve su portada fija).
- [ ] Si cambiaste los videos de fondo, la paleta de noche (sección 13) combina con ellos.
- [ ] «Descargar la carta» y «Guardar en Spotify» funcionan.
- [ ] El recordatorio .ics se agrega en Google Calendar y en Calendario de iPhone.
- [ ] En la noche 24, «Compartir mi regalo» abre el menú de compartir y «Descargar» guarda la postal, en iPhone y Android.
- [ ] El video de la noche 10 se reproduce sin cortar la música y sus frases salen a tiempo.

**Accesibilidad básica**
- [ ] Todo se recorre solo con teclado (Tab, Enter, Esc) y el foco siempre se ve (dorado de día, cian de noche).
- [ ] VoiceOver o TalkBack leen las etiquetas («Cajón 15, todavía cerrado. Se abre el martes, 15 de diciembre.»).
- [ ] Las fotos tienen `pie` (texto alternativo).
- [ ] Si cambias la paleta, el texto mantiene un contraste de 4,5:1 o más, de día y de noche.
- [ ] Con «reducir movimiento» activado no hay giros, confeti ni humo, y las luces quedan fijas.

**Prueba en otro dispositivo**
- [ ] Abriste el enlace publicado en un celular que no es el tuyo, con datos móviles.
- [ ] Lo abriste desde WhatsApp (navegador interno) y desde Safari o Chrome.
- [ ] Adelantaste la hora del celular al 24 de diciembre y **los cajones siguieron cerrados**.
- [ ] Guardaste una copia de seguridad de la carpeta del regalo.

### Plan de lanzamiento (desde hoy, 17 nov 2026)

| Fecha | Qué hacer |
|---|---|
| 17–19 nov | Grabar con la demo un video vertical de la apertura (de día y de noche) y del día 24 para mostrarlo. Preparar la `og:image` |
| 20–27 nov | Producir los calendarios: recibir el formulario (§2.2), llenar `DIAS`, comprimir medios y publicar cada carpeta |
| 28–30 nov | Hacer el QA con este checklist, poner `abrirTodo: false` y enviar los enlaces. La cuenta regresiva y el recordatorio crean expectativa |
| 1 dic | Se abre la primera noche. Revisa que la fecha se verifique en los enlaces publicados |
| 24 dic | Gran final: postal descargable y regalo físico |
