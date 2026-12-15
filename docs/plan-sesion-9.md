# Plan sesion 9 (2026-12-15)

## 1. Lineas del espacio
- Ejes, rejilla, arco y triangulo en gris; solo los tres vectores en su color.
- Vectores independientes: no se suman ni restan. Magnitud = numero de afirmaciones o fuentes independientes, como numero.

## 2. Sellos (lo que trae la nota, a golpe de vista)
- Sellos: Eco (N->origenes), Lo que falta (N, unico en rojo), Fuente interesada, Titular cambio, Versiones (N), Origen (imagen/audio/video), Historia.
- Solo aparece si aplica; con numero; familia de iconos propios de linea, trazo fino, una tinta; sin logos de marcas.
- Orden fijo por importancia, maximo 5 + "+N".
- Una sola fuente (src/lib/sellos.ts) para tarjeta, archivo, pagina e imagenes OG.
- Junto al titulo (archivo y nota) y en el encabezado de cada seccion.
- Enlazan a sus conexiones: Eco -> cadena de fuentes; Historia -> historia; Fuente interesada -> entidad; Titular cambio -> versiones; Lo que falta -> su seccion. Hover/presion: explicacion + Metodologia.
- En archivo: tocar sello filtra. Calculados de datos guardados (hacia atras sin reanalizar), salvo Titular cambio.
- Mostrar muestra antes de aplicar a todo.

## 3. Pagina de grafos
- Mapa 3D de todas las notas por (a favor, sin evidencia, en contra); play en el tiempo con estelas; lineas por historia/persona/fuente; tamano = fuentes independientes; titulos al tocar; marcas de cambio de titular; sellos como filtros de conexiones.
- Platicar 2 min para cerrar alcance v1 antes de codear.
