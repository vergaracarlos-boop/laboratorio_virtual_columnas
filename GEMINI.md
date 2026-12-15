# Reglas Permanentes — Laboratorio Virtual de Columnas (v1)

## Idioma, Unidades y Stack
- Toda la interfaz, etiquetas, tablas y mensajes van en **español**.
- Usar exclusivamente **unidades del Sistema Internacional (SI)** (`m`, `mm`, `N`, `kN`, `Pa`, `MPa`).
- Stack fijo: **HTML5, CSS y JavaScript ES modular nativo** (sin bundler ni `npm install`).
- Mantener la matemática pura desacoplada en `src/` y verificable con `node --test`.

## Alcance Teórico (Beer, Cap. 10)
- Incluir solo: modelo de barras rígidas con resorte torsional (10.1), pandeo elástico de Euler (10.1A y 10.1B) y transición inelástica con la Parábola de Johnson.
- **PROHIBIDO** incluir carga excéntrica, fórmula de la secante o métodos ASD/LRFD.
- **Regímenes de falla en Experimento B** (mostrados únicamente al observarse la falla en ensayo activo y exportados en la columna `Régimen` del CSV):
  - $\lambda_e \le 20$: **Falla por resistencia (cedencia)** — el material alcanza $\sigma_Y$ antes de perder estabilidad por esbeltez; se anima con acortamiento axial, abultamiento central simétrico (efecto barril) y color rojo de fluencia, sin deflexión lateral sinusoidal.
  - $20 < \lambda_e \le \lambda_c$: **Pandeo inelástico (Johnson)** — deformada lateral modal.
  - $\lambda_e > \lambda_c$: **Pandeo elástico (Euler)** — deformada lateral modal.

## Reglas de Laboratorio Activo e Imperfecciones
- **Modo ensayo activo:** No mostrar $P_{cr}$ ni $\sigma_{cr}$ resueltos al mover parámetros; el estudiante sube la carga $P$ gradualmente hasta observar el fallo.
- **Realismo en segundo plano:** Las imperfecciones de probeta y la semilla (`seed_id`) son ocultas en la interfaz y en la tabla visible; la semilla solo se exporta como última columna técnica del CSV.
- **Separación física:** El ruido de medición se aplica únicamente a las lecturas de los sensores, sin alterar la probeta.
