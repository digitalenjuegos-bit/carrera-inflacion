# Carrera contra la Inflación

Corredor 3D de tres carriles por cuatro zonas de una ciudad junto al río (diseño propio, todo hecho con código: sin modelos, imágenes ni música ajenas). Usa la base de evaluación de `base-juegos-economia`; de la base solo cambia `base/config.js`.

## Zonas
La tarde avanza con la carrera: **El Malecón** (tarde dorada) → **Barrio Las Peñas** (atardecer: casas de madera en terrazas y escalinata numerada) → **La Bahía** (anochecer: calle comercial con lonas, letreros, puestos y gente) → **El Malecón de noche** (guirnaldas, ventanas encendidas, estrellas y luna). La zona depende del tramo (`zonaDe` en `juego/zonas.js`): con cualquier número de preguntas se reparten a lo largo de la partida, y se cambia durante la parada en la estación, con un cartel al entrar. Todo es estilizado: ningún edificio real copiado ni marcas.

## Mejoras tomadas de las quejas de jugadores del género (dic. 2026)
- Controles que no responden: el salto pedido un poco antes de caer se guarda 0,22 s; hay un instante extra para saltar al terminar el techo de un bus; en pantalla táctil se pueden encadenar gestos sin levantar el dedo y el umbral del gesto se ajusta al tamaño de la pantalla.
- Choques que se sienten injustos: la caja del corredor es más chica que su dibujo (de lado y de frente) y el salto sobre vallas y cajas tiene más margen.
- No saber por qué perdiste: cada tropiezo dice con qué chocaste y cómo se pasa.
- Volver de la pausa y chocar al instante: ahora hay 3-2-1 antes de seguir.
- Mundo monótono: además de las cuatro zonas, cada tramo trae un reto distinto (juntar monedas, tomar una ayuda, llegar sin tropezar, correr sobre un bus) con un bono de 15 monedas. No toca la nota.

## Cómo se juega
Calentamiento → estación 1 (pregunta) → tramo → estación 2 → … → pregunta N → último tramo → META. En cada estación el corredor baja a un trote mientras se responde y después acelera solo, sin cuenta regresiva (solo hay 3-2-1 al empezar y al volver de la pausa); si cambia la zona hay un fundido corto. En la meta frena, la cámara gira y celebra mientras se guarda la nota. Con el subsidio el corredor levanta un imán y las monedas vuelan a su mano; con la tasa de interés lo rodea un aro azul. Nadie «pierde»: chocar sube los precios y baja el ingreso real, pero nunca quita preguntas. Todos los tramos son iguales para todos los estudiantes.

- **Ingreso nominal y real:** monedas ÷ índice de precios × 100. Los precios suben 0,22 puntos por segundo, 3 por tropiezo y 8 si te alcanza la ola. Acertar los baja 4 y da monedas dobles 8 s; fallar los sube 4.
- **Decisión de cada tramo (un carril cada una):** ahorrar la mitad (+10 % en la estación), invertir la mitad (+40 % sin choques, −20 % si chocas) o gastar 20 en un escudo.
- **Ayudas:** subsidio (imán de monedas) y tasa de interés (congela los precios y aleja la ola).
- **Ranking:** aciertos (ocultos), ingreso real, tiempo de respuesta, menos tropiezos. En la sala en línea el puesto sale solo del ingreso real (llegar antes no da ventaja). El ritmo es siempre Desafío (decisión del docente, 2026-12-21): ya no hay ajuste «Ritmo de la carrera» en el panel.
- **Velocidad:** sube sin cortes durante toda la partida, de 15 m/s al salir a ~34 m/s al final de la última misión (nunca baja al pasar de una misión a otra). Desde la misión 2 la mayoría de los buses circulan en contra (50–75 %); quedan quietos los que sirven de rampa, los del tren y los que llevan monedas en el techo.
- **Desafío (siempre activo):** más rápido (×1,2), lo difícil llega antes y con menos respiro; cada tropiezo quita 12 % de las monedas y la ola, si alcanza, se lleva un tercio. En todos los ritmos: racha (cada tramo sin tropezar multiplica las monedas hasta x4) y obstáculos nuevos: pila de precios que crece, carrito que se cruza de carril, obra que cierra un carril, tren de buses con huecos, peaje que cobra 15 % y peatón que cruza mirando el celular (uno por tramo, se mete en el carril donde vas: decide a 30 m con una bocina y se planta ~8 m antes). La primera vez que asoma cada uno, un aviso explica cómo pasarlo.
- **Tormenta** (en puntos fijos, más seguida en Desafío): truenos de aviso, lluvia con piso mojado (cambiar de carril cuesta más) y choque de oferta (los precios suben más rápido); ráfagas que avisan ~1 s antes y empujan un carril (3 en Normal, 5 en Desafío). Pulsar hacia el lado contrario durante el aviso la aguanta, y nunca empuja hacia algo a menos de 0,55 s. Reglas en `motor.js` (`crearTormenta`), efectos en `escena.js` y `juego.js` (`clima`).
- Al recargar se continúa desde la última estación (el tramo vuelve a empezar con la economía guardada).

## Archivos
`juego/motor.js` reglas puras · `juego/escena.js` dibujo 3D · `juego/piezas.js` casas, palmas, buses y obstáculos · `juego/zonas.js` cielo, luz, aceras, cuadras y fondo de cada zona · `juego/corredor.js` personaje y animación · `juego/sonido.js` sonido y música sintetizados · `juego/juego.js` une todo con la base.

## Probar (nunca con el Firebase real)
```
node qa/probar.mjs 5        # página en 8770 + Firebase imitado en 8766 + banco y nombres ficticios (clave del panel: prueba-local)
```
Abrir `http://localhost:8770/?db=http://localhost:8766`. Pruebas: `node qa/motor-test.mjs` (todos los tramos se pueden pasar sin chocar) y `node qa/logica-test.mjs`.
No está publicado. Para publicar, adaptar `scripts/publicar.sh` de la skill del kart a este repositorio y pedir permiso antes de cada subida.

## Dificultad progresiva

- La velocidad sube de 13 m/s a unos 27 m/s: entre tramos y también dentro de cada tramo (hasta 4,5 m/s más, cada vez más despacio).
- El respiro entre patrones baja de 1,5 s a 0,65 s; los buses que vienen de frente llegan cada vez más rápido (de 1,4 a 2,3 veces) y cada patrón se aprieta a medida que sube la dificultad.
- Los patrones exigentes (saltar y enseguida agacharse, zigzag de carritos, buses que vienen de frente a los dos lados, carrera sobre techos) se desbloquean por etapas y salen más seguido al final. En el último quinto aparecen encadenados de nivel 5 (valla, toldo y cajas en fila entre dos buses que vienen de frente; zigzag largo de carritos; techo de bus y bajada con buses en contra).
- El orden sale de una semilla del código de la ADA: igual para todo el curso (ranking justo), distinto entre ADAs. Desde la mitad de la evaluación, vallas y cajas se intercambian al azar.
- `node qa/motor-test.mjs` (o `sh qa/motor-test-rapido.sh`, sus cuatro partes a la vez) comprueba que todo tramo se pase sin chocar con 4 semillas y 4 ritmos (Desafío incluido), y también con una sola acción cada 0,35 s a la velocidad más alta; imprime la curva por tramo.

## Personaje

Un niño de unos 10 años: pelo castaño despeinado, chaqueta roja con capucha abierta sobre buzo gris, pantalón gris con basta doblada, zapatillas de lona y la mochila-alcancía.

Se modela en **Blender** desde código: `/Applications/Blender.app/Contents/MacOS/Blender -b -P modelos/nino.py` escribe `juego/nino.glb` (unos 24 000 triángulos, 0,5 MB).
Cada pieza se arma con formas simples, Blender las funde en una superficie suave (remallado por vóxeles), la suaviza, la aligera y le hornea la oclusión ambiental en los colores de los vértices.
Las piezas se llaman `<articulación>__<material>__n` y `juego/corredor.js` las pega a la articulación del mismo nombre, así que la animación por fórmulas sigue igual. Si el archivo no carga, queda el niño armado en código.
Lecciones: las esferas deben tener los polos cerrados y las formas sus caras hacia afuera (si no, el remallado deja hoyos), y los mechones necesitan muchas gotas juntas (con pocas, vistos de punta parecen anillos).
Se revisa en `qa/personaje.html` (con `?codigo` muestra el respaldo en código).

## Sala en línea

La misma sala de la base (`base/sala.js`, `sala.html`; el docente la abre con el botón SALA EN LÍNEA del panel). Todo el curso espera en una lista y sale a la vez con 3-2-1.
- Todos corren el mismo recorrido (misma ADA, misma semilla). Cada compañero que va en el mismo tramo se ve en la calle como una silueta translúcida de color con su nombre: no choca ni estorba. Se dibujan hasta 5, los más cercanos.
- Puesto: primero quien llega a la meta (segundos desde su propia salida); entre los que siguen corriendo, más metros recorridos.
- Datos que envía: `lugar` = tramo, `dx` = metro del tramo, `dy` = posición lateral, `puntos` = metros totales.
- La sala nunca toca la nota. Si el docente cierra la sala, quien respondió todo recibe su nota; a los demás se les guarda el avance sin nota.
- Prueba: servidor falso, abrir `sala.html`, y los compañeros simulados de `qa/` (no se publican).

- **Modelos de Blender:** `modelos/nino.py` (corredor), `modelos/peaton.py` (peatón), `modelos/obstaculos.py` (bus, bus en contra, carrito, valla y cajas) y `modelos/monstruo.py` (monstruo de la inflación, que reemplaza a la ola de burbujas y nunca tapa al corredor), con herramientas comunes en `modelos/comun.py`. Se generan con `/Applications/Blender.app/Contents/MacOS/Blender -b -P modelos/<archivo>.py` y salen en `juego/*.glb`. Si un .glb no carga, el juego usa la versión armada en código.
