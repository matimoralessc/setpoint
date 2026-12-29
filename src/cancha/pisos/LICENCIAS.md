# Texturas de las canchas

Las tres son CC0 (dominio público): se pueden usar, cambiar y publicar sin pedir permiso ni citar.

| Archivo | Original | Autor | Licencia | Resolución usada |
|---|---|---|---|---|
| `pasto-*.webp` | [Grass005, ambientCG](https://ambientcg.com/view?id=Grass005) | ambientCG (Lennart Demes) | [CC0 1.0](https://docs.ambientcg.com/license/) | 1K |
| `arcilla-*.webp` | [Red Sand, Poly Haven](https://polyhaven.com/a/red_sand) | Rohit Seervi | [CC0 1.0](https://polyhaven.com/license) | 1K |
| `dura-*.webp` | [Rubberized Track, Poly Haven](https://polyhaven.com/a/rubberized_track) | Charlotte Baglioni | [CC0 1.0](https://polyhaven.com/license) | 1K |

Descargadas el 25 de diciembre de 2026. `-color` es la foto dividida por su color medio (el color de cada cancha lo pone `suelo.ts`). `-datos` lleva la normal en rojo y verde, y la rugosidad en azul.

Para cambiar una: `node herramientas/pisos.mjs NOMBRE color.jpg normalGL.jpg rugosidad.jpg` y actualizar esta tabla.
