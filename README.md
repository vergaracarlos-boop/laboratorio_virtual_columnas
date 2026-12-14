# Laboratorio Virtual de Estabilidad de Columnas

Diseño de laboratorio digital interactivo (estilo PhET) para la **Universidad de Los Lagos**, enfocado en el estudio visual y cuantitativo de la estabilidad y el pandeo de columnas.

## Fundamento teórico

El laboratorio cubre los contenidos del **Capítulo 10** de *Mecánica de Materiales* (Beer, Johnston, DeWolf y Mazurek):

- **10.1 Estabilidad de estructuras:** concepto de equilibrio estable, inestable y carga crítica de pandeo.
- **10.1A Fórmula de Euler (extremos articulados):** determinación de la carga crítica $P_{cr} = \frac{\pi^2 E I}{L^2}$ y del esfuerzo crítico en columnas esbeltas.
- **10.1B Extensión a otras condiciones de extremo:** uso de la longitud efectiva $L_e = K L$ para columnas empotradas, libres y combinaciones de apoyos.
- **Parábola de Johnson:** transición entre pandeo elástico (Euler) y pandeo inelástico para columnas cortas e intermedias.

## Cómo abrirlo en local

1. **Clonar el repositorio:**

   ```bash
   git clone <URL-del-repositorio>
   cd laboratorio_virtual_columnas
   ```

2. **Iniciar un servidor local:**

   Desde la raíz del proyecto, puedes levantar un servidor web estático con Python:

   ```bash
   python3 -m http.server 8000
   ```

   También puedes usar una extensión como **Live Server** o ejecutar `npx serve .` si tienes Node.js instalado.

3. **Abrir en el navegador:**

   Ingresa a `http://localhost:8000` (o abre directamente el archivo `index.html` cuando la interfaz esté disponible en el repositorio).
