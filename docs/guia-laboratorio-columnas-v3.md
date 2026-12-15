# Guía de Laboratorio Virtual: Análisis Experimental de Estabilidad y Resistencia en Columnas (v3)

Esta guía orienta una práctica experimental universitaria para cursos de Mecánica de Materiales / Resistencia de Materiales utilizando el [Laboratorio Virtual de Estabilidad de Columnas](https://vergaracarlos-boop.github.io/laboratorio_virtual_columnas/). La plataforma funciona en **modo de ensayo activo**: no entrega cargas críticas ni esfuerzos teóricos resueltos al mover los controles; el estudiante debe formular hipótesis previas, incrementar la carga axial de forma gradual, observar los registros de los sensores y el mecanismo físico de falla, exportar los datos crudos en CSV y contrastarlos cuantitativamente con la teoría en su informe.

---

## 1. Título y Objetivos

**Título de la práctica:** Estudio Experimental Virtual de Bifurcación del Equilibrio, Pandeo Elástico, Transición Inelástica y Falla por Resistencia en Columnas bajo Compresión Axial Céntrica.

### Objetivo general
Caracterizar experimentalmente la capacidad de carga última y el mecanismo de falla de elementos sometidos a compresión axial céntrica al variar su longitud ($L$), su sección transversal ($d$) y sus condiciones de apoyo ($K$), contrastando las mediciones obtenidas con el modelo discreto de barras rígidas, la teoría de pandeo elástico de Euler y la Parábola de Johnson.

### Objetivos específicos
1. Determinar experimentalmente el umbral de bifurcación entre equilibrio estable e inestable en un mecanismo discreto de dos barras rígidas con resorte torsional central (Experimento A).
2. Distinguir en el ensayo activo cuándo una columna continua falla por **resistencia del material** (cedencia por compresión) y cuándo falla por **pérdida de estabilidad lateral** (pandeo inelástico o elástico) (Experimento B).
3. Cuantificar experimentalmente la influencia de la longitud ($L$), el diámetro ($d$) y las condiciones de contorno mediante el concepto de longitud efectiva ($L_e = K \cdot L$).
4. Evaluar la concordancia entre las mediciones experimentales y las curvas teóricas de Euler y Johnson, discutiendo las causas físicas de las desviaciones observadas.

---

## 2. Fundamento Teórico

En elementos sometidos a compresión axial céntrica coexisten dos criterios de desempeño estructural: la **resistencia**, asociada a la capacidad del material de soportar esfuerzos normales sin alcanzar su límite de fluencia ($\sigma_Y$), y la **estabilidad**, asociada a la capacidad del elemento de conservar su configuración rectilínea de equilibrio sin sufrir una deflexión lateral súbita. En columnas esbeltas, el colapso por pandeo ocurre a esfuerzos normales significativamente menores que $\sigma_Y$.

### 2.1. Modelo Discreto con Resorte Torsional (Experimento A — Beer, Sección 10.1)
Considere dos barras rígidas articuladas de longitud $L/2$ cada una (longitud total $L$), conectadas en su rótula central por un resorte torsional de rigidez $K_t$ (en $\text{N}\cdot\text{m/rad}$). Si la carga axial aplicada cumple $P < P_{cr}$, el momento restaurador del resorte supera al momento desestabilizador de la carga ante una pequeña perturbación angular, por lo que el mecanismo oscila y retorna a la vertical. Si $P > P_{cr}$, el equilibrio vertical se vuelve inestable y la barra diverge lateralmente. El umbral teórico de bifurcación es:

$$P_{cr} = \frac{4 K_t}{L}$$

### 2.2. Columna Continua, Longitud Efectiva y Regímenes de Falla (Experimento B — Beer, Secciones 10.1A y 10.1B)
Para una columna prismática de sección circular maciza de diámetro $d$, las propiedades geométricas relevantes son el área transversal ($A = \pi d^2 / 4$), el segundo momento de área ($I = \pi d^4 / 64$) y el radio de giro ($r = \sqrt{I/A} = d/4$). El efecto de las mordazas en los extremos se incorpora mediante el factor de longitud efectiva $K$, que define la longitud efectiva $L_e = K \cdot L$ y la relación de esbeltez efectiva $\lambda_e = L_e / r$.

La frontera entre el pandeo elástico (Euler) y el pandeo inelástico (Parábola de Johnson) está dada por la **esbeltez crítica** $\lambda_c = \pi \sqrt{2E / \sigma_Y}$, donde ambas curvas son tangentes y coinciden en $\sigma_{cr} = \sigma_Y / 2$. En columnas muy cortas y compactas ($\lambda_e \le 20$), la capacidad queda gobernada por la cedencia del material en compresión directa antes de que se desarrolle pandeo lateral.

### Resumen de ecuaciones de referencia (Sistema Internacional, SI)

| Módulo | Concepto | Ecuación de referencia | Unidades SI | Régimen / Condición |
| :--- | :--- | :--- | :--- | :--- |
| Exp. A | Carga crítica discreta | $P_{cr} = \dfrac{4 K_t}{L}$ | $P_{cr}$ en $\text{N}$, $K_t$ en $\text{N}\cdot\text{m/rad}$, $L$ en $\text{m}$ | Bifurcación estable / inestable |
| Exp. B | Sección circular maciza | $A = \dfrac{\pi d^2}{4}$, $I = \dfrac{\pi d^4}{64}$, $r = \dfrac{d}{4}$ | $A$ en $\text{m}^2$ (o $\text{mm}^2$), $I$ en $\text{m}^4$, $r$ en $\text{m}$ (o $\text{mm}$) | Geometría de probeta |
| Exp. B | Esbeltez efectiva | $L_e = K \cdot L$, $\lambda_e = \dfrac{L_e}{r}$ | $L_e$ en $\text{m}$, $\lambda_e$ adimensional | $K \in \{1.0,\; 2.0,\; 0.5,\; 0.7\}$ |
| Exp. B | Esbeltez crítica | $\lambda_c = \pi \sqrt{\dfrac{2E}{\sigma_Y}}$ | adimensional ($E$ y $\sigma_Y$ en misma unidad, p. ej. $\text{MPa}$) | Transición Johnson / Euler |
| Exp. B | Pandeo elástico (Euler) | $P_{cr} = \dfrac{\pi^2 E I}{L_e^2}$, $\sigma_{cr} = \dfrac{\pi^2 E}{\lambda_e^2}$ | $P_{cr}$ en $\text{N}$ o $\text{kN}$, $\sigma_{cr}$ en $\text{MPa}$ ($1\text{ MPa} = 1\text{ N/mm}^2$) | $\lambda_e > \lambda_c$ |
| Exp. B | Pandeo inelástico (Johnson) | $\sigma_{cr} = \sigma_Y \left[1 - \dfrac{\sigma_Y \lambda_e^2}{4\pi^2 E}\right]$ | $\sigma_{cr}$ en $\text{MPa}$ | $20 < \lambda_e \le \lambda_c$ |
| Exp. B | Falla por resistencia (cedencia) | $\sigma_{cr,\text{Johnson}}(\lambda_e \le 20) \approx \sigma_Y$ | $\sigma_{cr}$ en $\text{MPa}$ | $\lambda_e \le 20$ (acortamiento y abultamiento barril) |

#### Factores de longitud efectiva ($K$) según mordazas
La plataforma muestra únicamente el nombre físico de las mordazas en pantalla y en el CSV; usted debe asignar el valor teórico de $K$ correspondiente durante el tratamiento de datos:

| Etiqueta en el simulador (`Apoyo`) | Factor teórico $K$ | Razón teórica $P_{cr} / P_{cr(K=1.0)}$ en régimen de Euler ($1/K^2$) |
| :--- | :---: | :---: |
| `Articulado–Articulado` | $1.0$ | $1.00$ |
| `Empotrado–Libre` | $2.0$ | $0.25$ |
| `Empotrado–Empotrado` | $0.5$ | $4.00$ |
| `Empotrado–Articulado` | $0.7$ | $2.04$ |

---

## 3. Entorno Digital, Instrumentación y Controles del Simulador

Antes de iniciar los ensayos, acceda a `https://vergaracarlos-boop.github.io/laboratorio_virtual_columnas/` en un navegador actualizado y reconozca los componentes de la interfaz (todos operan exclusivamente en unidades SI):

1. **Barra superior del banco de ensayo:**
   - Pestañas **`Experimento A`** (*Dos barras rígidas y resorte torsional*) y **`Experimento B`** (*Prensa de columna circular maciza*).
   - Cronómetro de ensayo (`t = 0.00 s`) y botón **`▶ Activar laboratorio`** / **`■ Desactivar laboratorio`**. El simulador inicia en espera; debe activarse para que corra el tiempo y actúen los automatismos.
2. **Módulo Experimento A (`Banco de dos barras rígidas con resorte torsional`):**
   - **Montaje del mecanismo:** deslizadores **`Resorte torsional Kt`** (`50`–`1000 N·m/rad`), **`Longitud total L (2 barras de L/2)`** (`0.30`–`3.00 m`) y **`Desalineación inicial θ₀`** (`0.0°`–`3.0°`).
   - **Prensa de carga axial:** selector **`Rango celda de carga`** (en `N`), deslizador **`Carga axial aplicada P`**, ajuste fino **`−ΔP` / `+ΔP`**, botones **`Subir carga gradualmente`**, **`Descargar a 0`** y opción **`Paro automático por falla`**.
   - **Perturbación lateral:** botones **`← Perturbar`**, **`Perturbar →`**, **`Centrar`**, y posibilidad de arrastrar directamente la rótula central amarilla.
   - **Instrumentación:** lecturas en vivo **`Carga P`** (`N`), **`Ángulo θ`** (`°`) y **`Desplaz. δ`** (`mm`), más el registrador DAQ en vivo **`θ(t) vs. tiempo`**.
3. **Módulo Experimento B (`Prensa universal — Ensayo de columna circular maciza`):**
   - **Probeta y mordazas montadas:** selector **`Material de la probeta`** (`Acero A36`, `Acero A992`, `Aluminio 6061-T6`, `Latón`) con ficha nominal de `Módulo E (nominal)` (`GPa`) y `Fluencia σY (nominal)` (`MPa`); selector **`Condición de apoyo (mordazas)`**; deslizadores **`Diámetro d (sección circular maciza)`** (`10`–`60 mm`) y **`Longitud de probeta L`** (`0.30`–`3.00 m`).
   - **Prensa universal de compresión:** **`Rango celda de carga`** (`kN`), **`Carga axial aplicada P`**, ajuste fino **`−ΔP` / `+ΔP`**, **`Subir carga gradualmente`**, **`Descargar a 0`** y **`Paro automático por falla`**.
   - **Instrumentación:** tarjeta de estado del ensayo (que solo informa el régimen cuando se produce la falla), lecturas **`Carga P`** (`kN`), **`LVDT δ`** (`mm`) y **`Acort. ΔL`** (`mm`), y registrador DAQ en vivo con selector de canal **`P vs. δ lateral`** y **`P vs. ΔL axial`**.
4. **Registro y exportación de datos (panel inferior):**
   - Botón **`Registrar medición`** (captura manual recomendada) y **`Captura automática`** (`Cada Δt`).
   - Tabla de mediciones independiente para cada pestaña, selector **`Separador CSV`** (`Coma (,)` o `Punto y coma (;)`), botón **`Limpiar tabla`** y botón **`Exportar CSV`**.
5. **Herramientas de procesamiento:** Planilla de cálculo (Excel o LibreOffice Calc) o entorno de cálculo (Python / R) para procesar los archivos CSV y elaborar tablas y gráficas.

---

## 4. Condiciones Previas de Operación y Rigor Experimental

1. **Estado inicial y guardado de datos:** La tabla de mediciones se almacena únicamente en la memoria de la sesión actual del navegador; **no recargue ni cierre la pestaña** antes de presionar **`Exportar CSV`**. Si trabaja con Excel configurado en español, seleccione **`Punto y coma (;)`** en `Separador CSV` para que las columnas se importen correctamente.
2. **Registro limpio en el momento de falla:** Para las series experimentales utilice **`Registrar medición`** de forma manual justo al confirmar la falla. Evite activar **`Captura automática`** durante las series principales, ya que generará múltiples filas intermedias etiquetadas como `Sin falla`.
3. **Coherencia de unidades SI:** Todas las lecturas provienen en unidades SI (`m`, `mm`, `N`, `kN`, `GPa`, `MPa`, `N·m/rad`, `s`, `°`). Verifique siempre las conversiones antes de calcular áreas, esbelteces y esfuerzos.
4. **Alcance y límites del modelo:** El simulador representa ensayos de compresión axial céntrica idealizada (Beer & Johnston, Cap. 10: modelo discreto, Euler y Parábola de Johnson). No contempla carga excéntrica ni factores normativos de diseño; sus resultados no deben extrapolarse directamente al dimensionamiento estructural sin la normativa aplicable.
5. **Realismo experimental:** En el Experimento B, cada probeta ensayada incorpora pequeñas imperfecciones propias y ruido instrumental realista. Por ello, es esperable que la carga observada muestre ligeras diferencias respecto de la curva teórica ideal y variación entre ensayos repetidos.

---

## 5. Procedimiento Experimental

### 5.1. Fase 0: Predicción Previa (antes de operar el simulador)
Formule y registre por escrito sus hipótesis justificadas antes de iniciar los ensayos:

1. En el régimen elástico de Euler, si se duplica la longitud $L$ de una columna manteniendo constantes $d$, el material y los apoyos, ¿en qué factor espera que cambie su carga crítica $P_{cr}$?
2. Al pasar progresivamente de una columna muy corta y robusta a una columna larga y delgada, ¿cómo espera que evolucione el mecanismo físico de falla visible en la prensa y en los sensores?
3. Para una misma columna esbelta, ordene de menor a mayor capacidad de carga crítica las cuatro condiciones de apoyo (`Empotrado–Libre`, `Articulado–Articulado`, `Empotrado–Articulado` y `Empotrado–Empotrado`) e indique qué razón aproximada espera entre ellas.

### 5.2. Parte A: Estabilidad Discreta con Resorte Torsional (Experimento A)
El objetivo es acotar experimentalmente la carga crítica de bifurcación $P_{cr}$ observando la respuesta temporal $\theta(t)$ en el DAQ:

1. Seleccione la pestaña **`Experimento A`**, deje **`Desalineación inicial θ₀`** en **`0.0°`** y pulse **`▶ Activar laboratorio`**.
2. Configure una primera combinación de **`Resorte torsional Kt`** y **`Longitud total L`** (por ejemplo, el montaje inicial $K_t = 200\text{ N}\cdot\text{m/rad}$, $L = 1.20\text{ m}$).
3. Aplique una carga axial $P$ baja y presione **`Perturbar →`** (o **`← Perturbar`**). Observe el registrador DAQ **`θ(t) vs. tiempo`**: si la curva oscila de forma amortiguada y retorna a $0^\circ$, el equilibrio es estable.
4. Incremente $P$ de forma gradual (puede usar el deslizador y luego afinar con **`+ΔP`** / **`−ΔP`**), presionando **`Centrar`** y perturbando en cada peldaño, hasta identificar la menor carga $P$ para la cual la barra deja de recuperarse y diverge hacia el tope (o salta el paro automático).
5. Justo en ese umbral de transición, presione **`Registrar medición`** para guardar la lectura en la tabla.
6. Repita el procedimiento (pulsando **`Descargar a 0`** entre ensayos) para al menos **3 combinaciones distintas** de $K_t$ y $L$ (por ejemplo, variando $K_t$ con $L$ fijo, y variando $L$ con $K_t$ fijo).
7. Al terminar la Parte A, presione **`Exportar CSV`** para descargar **`mediciones_expA_dos_barras.csv`**.

### 5.3. Parte B: Resistencia frente a Inestabilidad en Columna Continua (Experimento B)
Cambie a la pestaña **`Experimento B`** y elija **un único material** (por ejemplo, `Acero A36`, $E = 200\text{ GPa}$, $\sigma_Y = 250\text{ MPa}$) que mantendrá fijo durante las tres series para comparar todos los puntos sobre una misma curva teórica.

**Protocolo para cada ensayo de la Parte B:**
- Configure los parámetros de la probeta y mordazas.
- Pulse **`Subir carga gradualmente`** (esto activa automáticamente la prensa) y observe tanto la probeta como el registrador DAQ (**`P vs. δ lateral`** en columnas intermedias/esbeltas; cambie a **`P vs. ΔL axial`** en columnas cortas).
- Espere a observar la falla: formación de meseta horizontal en la carga, actuación del **`Paro automático por falla`** y cambio en la tarjeta de estado hacia uno de los tres regímenes (`Falla por resistencia (cedencia)`, `Pandeo inelástico (Johnson)` o `Pandeo elástico (Euler)`).
- **En ese momento** (sin descargar todavía), presione **`Registrar medición`**. Luego ajuste los parámetros del siguiente ensayo o pulse **`Descargar a 0`**.

Ejecute las siguientes tres series (15 ensayos en total):

1. **Serie I — Influencia de la longitud ($L$) (mínimo 6 ensayos):**
   - Mantenga el apoyo en **`Articulado–Articulado`** ($K = 1.0$) y fije el diámetro en **`d = 60 mm`** (este valor permite recorrer los tres regímenes dentro de los límites de la prensa, iniciando en $\lambda_e = 20$ para $L = 0.30\text{ m}$ hasta $\lambda_e = 200$ para $L = 3.00\text{ m}$).
   - Ensaye al menos 6 longitudes crecientes entre `0.30 m` y `3.00 m` (sugerencia: `0.30`, `0.60`, `1.00`, `1.60`, `2.20` y `3.00 m`). En el ensayo de `0.30 m`, observe el cambio a **color rojo de fluencia**, el acortamiento axial, el abultamiento central simétrico sin deflexión lateral y la curva **`P vs. ΔL axial`**.
2. **Serie II — Influencia de la sección transversal ($d$) (mínimo 5 ensayos):**
   - Mantenga el mismo material, apoyo **`Articulado–Articulado`** ($K = 1.0$) y fije la longitud en **`L = 1.20 m`**.
   - Ensaye al menos 5 diámetros crecientes desde una sección delgada hasta una robusta (sugerencia: `12`, `24`, `36`, `48` y `60 mm`; incluir un par donde el diámetro se duplica en zona esbelta, como `12` y `24 mm`, facilita verificar la ley $d^4$).
3. **Serie III — Influencia de las condiciones de apoyo ($K$) (4 ensayos):**
   - Para asegurar que las cuatro configuraciones de apoyo permanezcan en el régimen elástico de Euler (incluso con $K = 0.5$, donde se requiere $\lambda_e(K=0.5) > \lambda_c$), seleccione una geometría muy esbelta como **`d = 16 mm`** y **`L = 1.50 m`** (con lo cual $\lambda_e$ varía entre $187.5$ y $750$, en zona de Euler para cualquiera de los cuatro materiales).
   - Ensaye la misma geometría bajo las cuatro mordazas: **`Articulado–Articulado`**, **`Empotrado–Libre`**, **`Empotrado–Empotrado`** y **`Empotrado–Articulado`**.
4. Al concluir las tres series, verifique que la tabla contiene sus 15 mediciones (sin filas erróneas) y presione **`Exportar CSV`** para descargar **`mediciones_expB_columnas.csv`**.

---

## 6. Registro y Tratamiento de Datos

Los archivos CSV exportados constituyen la evidencia primaria del laboratorio y **deben adjuntarse sin alterar** (en particular, conserve íntegra la última columna técnica `seed_id` del archivo del Experimento B).

### Estructura exacta de los archivos CSV generados
- **`mediciones_expA_dos_barras.csv`:** `#`, `t [s]`, `Kt [N·m/rad]`, `L [m]`, `θ0 [°]`, `P [N]`, `θ [°]`, `δ central [mm]`.
- **`mediciones_expB_columnas.csv`:** `#`, `t [s]`, `Material`, `E [GPa]`, `σY [MPa]`, `Apoyo`, `d [mm]`, `L [m]`, `P [kN]`, `δ lateral [mm]`, `ΔL axial [mm]`, `Régimen`, `seed_id`.

### Procesamiento numérico requerido
1. **Tabla comparativa del Experimento A:** Para cada combinación ensayada, tabule $K_t$, $L$, la carga crítica experimental $P_{cr,\text{obs}}$ (en $\text{N}$), la carga crítica teórica $P_{cr,\text{teórico}} = 4K_t/L$ (en $\text{N}$) y el error relativo porcentual:
   $$\text{Error (\%)} = \frac{|P_{cr,\text{obs}} - P_{cr,\text{teórico}}|}{P_{cr,\text{teórico}}} \times 100$$
2. **Depuración y conversión de unidades del Experimento B:** Verifique que todas las filas correspondan a ensayos con falla observada (descarte cualquier registro accidental etiquetado como `Sin falla`) y agregue una columna con el factor teórico $K$ según el texto de `Apoyo`. Cuide las conversiones SI:
   - $d\,[\text{m}] = d\,[\text{mm}] / 1000$, $E\,[\text{MPa}] = 1000 \cdot E\,[\text{GPa}]$.
   - $A\,[\text{mm}^2] = \pi (d\,[\text{mm}])^2 / 4$, $r\,[\text{mm}] = d\,[\text{mm}] / 4$.
   - $L_e\,[\text{m}] = K \cdot L\,[\text{m}]$, $\lambda_e = (1000 \cdot L_e\,[\text{m}]) / r\,[\text{mm}]$.
   - Esfuerzo crítico experimental: $\sigma_{\text{obs}}\,[\text{MPa}] = \dfrac{1000 \cdot P\,[\text{kN}]}{A\,[\text{mm}^2]}$.
3. **Comparación teórica del Experimento B:** Calcule $\lambda_c = \pi \sqrt{2E / \sigma_Y}$ para su material. Para cada fila determine $\sigma_{cr,\text{teórico}}$ usando la Parábola de Johnson si $\lambda_e \le \lambda_c$ o Euler si $\lambda_e > \lambda_c$, y calcule el error relativo porcentual respecto a $\sigma_{\text{obs}}$. Incluya en el informe al menos un **cálculo representativo paso a paso** (con conversiones de unidades SI explícitas) para que cualquier lector pueda verificar el procedimiento.
4. **Razones experimentales de apoyo (Serie III):** Calcule el cociente $P_{\text{obs}}(K) / P_{\text{obs}}(K=1.0)$ para cada condición de apoyo y compárelo con la razón teórica $1/K^2$.
5. **Gráfica principal ($\sigma_{\text{obs}}$ vs. $\lambda_e$):** Construya un **gráfico de dispersión XY** (no gráfico de líneas) que superponga:
   - La **curva teórica continua compuesta** (Parábola de Johnson para $0 \le \lambda_e \le \lambda_c$ y curva de Euler para $\lambda_e > \lambda_c$, generada sobre una grilla ordenada de $\lambda_e$) indicando visualmente la línea vertical de $\lambda_c$.
   - Los **puntos experimentales** de las tres series diferenciados mediante marcadores/colores según la columna `Régimen` del CSV (`Falla por resistencia (cedencia)`, `Pandeo inelástico (Johnson)` y `Pandeo elástico (Euler)`).

---

## 7. Análisis, Discusión y Conclusiones

El informe debe interpretar cuantitativamente la evidencia obtenida respondiendo de manera estructurada a los siguientes puntos:

1. **Bifurcación en el sistema discreto (Experimento A):** Analice la concordancia entre $P_{cr,\text{obs}}$ y $4K_t/L$, y explique cómo la forma de la señal $\theta(t)$ en el DAQ permite distinguir el régimen estable del inestable.
2. **Delimitación entre resistencia y estabilidad (Experimento B):** A partir del gráfico $\sigma_{\text{obs}}$ vs. $\lambda_e$ y de sus observaciones visuales en la prensa (color rojo y abultamiento barril frente a deformada lateral sinusoidal; comparación de los canales `P vs. ΔL axial` y `P vs. δ lateral`), discuta en qué rango de esbeltez domina la falla por resistencia, dónde ocurre la transición inelástica y a partir de qué umbral gobierna el pandeo elástico de Euler.
3. **Validación de dependencias geométricas y de contorno:**
   - **Serie I:** Verifique con sus datos en el tramo esbelto si $P_{\text{obs}}$ sigue la proporcionalidad inversa cuadrática con $L$ ($P_{cr} \propto L^{-2}$).
   - **Serie II:** Compare cuánto aumenta $P_{\text{obs}}$ al duplicar el diámetro $d$ en la zona elástica (donde gobierna la rigidez flexural $I \propto d^4$, factor cercano a $16$) frente a lo que ocurre al acercarse a la zona inelástica o corta (donde tiende a dominar el área $A \propto d^2$, factor cercano a $4$).
   - **Serie III:** Contraste las razones experimentales entre apoyos frente a los valores teóricos $4.00$ ($K=0.5$), $2.04$ ($K=0.7$), $1.00$ ($K=1.0$) y $0.25$ ($K=2.0$). Si alguno de sus ensayos hubiese salido de la zona de Euler, explique por qué la razón se aparta de $1/K^2$.
4. **Evaluación de discrepancias experimental vs. teórico:** Comente la magnitud y el signo habitual de las diferencias entre $\sigma_{\text{obs}}$ y la curva teórica ideal (Euler / Johnson), discutiendo el papel de las imperfecciones geométricas iniciales de cada probeta, la variabilidad del límite de fluencia del material, el ruido instrumental de los sensores y la resolución de lectura de la prensa.
5. **Conclusiones:** Contraste explícitamente sus resultados cuantitativos con las tres hipótesis formuladas en la Fase 0 y sintetice las consecuencias ingenieriles de dimensionar columnas en compresión aplicando únicamente el criterio de resistencia ($\sigma = P/A \le \sigma_Y$) sin verificar estabilidad por pandeo.

---

## 8. Entregables, Estructura del Informe y Rúbrica de Evaluación

### Estructura obligatoria del informe y formato de entrega
El informe debe entregarse en formato **PDF** acompañado de los dos archivos CSV crudos sin modificar (`mediciones_expA_dos_barras.csv` y `mediciones_expB_columnas.csv`), respetando la estructura académica de **8 secciones** de la asignatura:

1. **Portada:** título, integrantes, asignatura, docente, fecha del ensayo y fecha de entrega.
2. **Introducción y objetivos:** contexto acotado a la asignatura, objetivo general y objetivos específicos coherentes en secuencia lógica (*caracterizar → calcular → analizar*).
3. **Marco teórico:** fundamentos, ecuaciones **numeradas y citadas** (exclusivamente Beer Cap. 10: barras rígidas, Euler y Parábola de Johnson) e hipótesis previas de la **Fase 0**.
4. **Marco metodológico:** descripción replicable (en pasado) del simulador, probetas, mordazas, sensores y rangos de celda de carga, variables, supuestos y esquema/captura representativa; **sin incluir datos de resultados**.
5. **Resultados:** tablas y figuras numeradas, tituladas y citadas en el texto, cálculo representativo paso a paso, capturas representativas de los modos de falla y gráfico principal de dispersión XY ($\sigma_{\text{obs}}$ vs. $\lambda_e$); **sin mezclar interpretaciones ni conclusiones**.
6. **Discusión:** interpretación cuantitativa de resultados, contraste con la teoría, análisis de dependencias geométricas/apoyos y fuentes de error; **sin introducir cifras ni indicadores no calculados en Resultados**.
7. **Conclusiones:** breves, responden ordenadamente a cada objetivo y a las hipótesis de la Fase 0 con respaldo numérico, **sin incorporar información nueva**.
8. **Referencias y anexos:** fuentes citadas en formato **APA o IEEE** y respaldos de datos brutos (archivos CSV íntegros con `seed_id`).

### Rúbrica de corrección (100 puntos)

**Conversión a escala 1,0 – 7,0 (60 % de exigencia):**
- Si $x < 60$: $\text{Nota} = 1.0 + 3.0 \cdot \dfrac{x}{60}$
- Si $x \ge 60$: $\text{Nota} = 4.0 + 3.0 \cdot \dfrac{x - 60}{40}$

| Criterio (Estructura del informe) | Puntaje | Excelente (100 %) | Bueno (75 %) | Suficiente (50 %) | Insuficiente (0–25 %) |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **1. Introducción, objetivos, marco teórico e hipótesis (Fase 0)** | **15 pts** | Contexto acotado a la asignatura (sin divagaciones de otras áreas); objetivo general y específicos claros, coherentes y en secuencia lógica (*caracterizar → calcular → analizar*). Ecuaciones del modelo discreto, Euler y Johnson **numeradas y citadas**, estrictamente dentro del alcance (Beer Cap. 10, sin secante ni ASD/LRFD). Incluye las 3 hipótesis de la Fase 0 justificadas y fuentes pertinentes realmente leídas. | Marco teórico, objetivos e hipótesis completos y dentro del alcance, con detalles menores (p. ej., falta numerar o citar alguna ecuación, justificación breve en Fase 0 o fuentes limitadas). | Objetivos redactados como tareas inconexas o sin secuencia lógica; omite ecuaciones usadas después en el informe; hipótesis incompletas o con errores conceptuales relevantes. | Marco teórico ausente o con texto genérico fuera de alcance (diseño normativo, hormigón/sísmica, fórmula de la secante); omite la Fase 0 o fuentes inexistentes/mal citadas. |
| **2. Marco metodológico y respaldo CSV** | **15 pts** | Describe de forma replicable (en pasado) el montaje virtual, variables controladas, supuestos, rangos de celda de carga y sensores (`P`, `θ`, `LVDT δ`, `ΔL`, `DAQ`), con esquema o captura representativa numerada y citada; **sin mezclar resultados**. Adjunta íntegros `mediciones_expA_dos_barras.csv` (≥ 3 ensayos) y `mediciones_expB_columnas.csv` (15 ensayos cubriendo Series I–III y $\lambda_e \le 20$ hasta $\lambda_e > \lambda_c$), conservando `seed_id` y sin filas `Sin falla` mezcladas. | Metodología clara y ambos CSV adjuntos con `seed_id`, pero presenta omisiones menores (p. ej., falta caracterizar algún sensor/rango, falta 1 ensayo secundario o incluye filas sin depurar que luego filtra correctamente). | Descripción poco replicable o mezcla datos de resultados dentro de la metodología; faltan ensayos clave, no cubre los 3 regímenes de falla o falta el respaldo CSV del Exp. A. | Metodología vaga/copiada sin correspondencia con el simulador; no adjunta los CSV, elimina/altera `seed_id` o los registros no corresponden a las series solicitadas. |
| **3. Desarrollo y cálculos en SI** | **20 pts** | Presenta al menos un **cálculo representativo paso a paso** y procesa todos los ensayos sin errores de unidades SI: asigna correctamente $K$ según `Apoyo`; calcula $P_{cr,\text{teórico}}$ y error % en Exp. A; calcula $A, r, L_e, \lambda_e, \lambda_c, \sigma_{\text{obs}}, \sigma_{cr,\text{teórico}}$ (Johnson/Euler según $\lambda_c$), errores % y razones $P_{\text{obs}}(K)/P_{\text{obs}}(K=1.0)$ en Serie III. Todo indicador mencionado en el informe tiene su cálculo explícito. | Metodología de cálculo y unidades SI correctas, con errores aritméticos menores o falta de un detalle secundario en el cálculo de ejemplo. | Errores sistemáticos de conversión SI (`mm`/`m`, `GPa`/`MPa`, `kN`/`N`), aplica mal el umbral $\lambda_c$, o presenta resultados sin explicar cómo se obtuvieron. | Cálculos ausentes, mayormente erróneos, incoherentes con los CSV adjuntos o con valores sin respaldo. |
| **4. Resultados: tablas, figuras y gráfico principal** | **20 pts** | Presenta los resultados de forma objetiva (**sin mezclar interpretaciones ni conclusiones**). Todas las tablas y figuras tienen número, título descriptivo, unidades SI y son citadas en el texto. Incluye 1 captura representativa por fenómeno clave (sin saturación de pantallazos). El gráfico principal de **dispersión XY** ($\sigma_{\text{obs}}$ vs. $\lambda_e$) muestra curva continua Johnson–Euler, marca $\lambda_c$ y diferencia claramente los 3 regímenes de falla. | Tablas, capturas y gráfico XY correctos y legibles, con detalles menores (p. ej., falta marcar $\lambda_c$, alguna tabla/figura sin citar en texto o captura poco nítida del fenómeno). | Presenta defectos técnicos relevantes: gráfico de líneas en vez de dispersión XY, falta curva teórica o diferenciación de regímenes, mezcla conclusiones en Resultados, o satura con imágenes agrupadas sin rotular. | Omite el gráfico principal o tablas resumen; figuras ilegibles, sin correspondencia con los datos o que no muestran lo que afirman. |
| **5. Discusión y conclusiones** | **20 pts** | **Discusión:** aprovecha a fondo el gráfico principal y cuantifica cada afirmación con cifras y unidades (sin calificativos vagos); analiza Exp. A ($\theta(t)$ y $4K_t/L$), delimita resistencia vs. estabilidad, valida $L^{-2}$, $d^4$ vs. $d^2$ y $K^{-2}$, y explica discrepancias por imperfecciones, variabilidad del material y sensores **sin introducir datos/umbrales no calculados** ni sobre-escalar el ensayo. **Conclusiones:** breves, responden ordenadamente a cada objetivo y a la Fase 0 **sin información nueva**, y sintetizan el riesgo de verificar solo $\sigma \le \sigma_Y$. | Aborda adecuadamente casi todos los ejes con respaldo cuantitativo y concluye en coherencia con objetivos y Fase 0, aunque un eje queda superficial o incluye algún calificativo poco cuantificado. | Discusión mayormente descriptiva, escaso aprovechamiento del gráfico principal, sobre-escala conclusiones hacia diseño real sin sustento, o las conclusiones no responden claramente a los objetivos/Fase 0. | Introduce cifras, estadísticos o umbrales inexistentes en Resultados, copia texto teórico sin usar datos propios, o conclusiones ausentes/contradictorias. |
| **6. Formato, redacción formal y referencias** | **10 pts** | Respeta la estructura de 8 secciones del informe. Redacción técnica impecable en español: voz impersonal, tiempos verbales coherentes (pasado en metodología/resultados; presente en teoría/figuras), sin modismos ni adjetivos personales; toda sigla/símbolo definida en su primer uso; unidades SI con espacio (`25 mm`); tipografía uniforme; referencias y citas en formato APA o IEEE. | Buena estructura y redacción formal general, con fallas puntuales de formato, ortografía, tiempos verbales, alguna sigla sin definir o detalles menores en citas APA/IEEE. | Inconsistencias frecuentes en redacción impersonal, tiempos verbales, uso de adjetivos vagos (*"mucho"*, *"alto"* sin cifra), cambios de fuente o referencias incompletas. | Informe desordenado, redacción coloquial o incoherente, múltiples errores formales/ortográficos y sin referencias en formato estándar. |

### Lista de verificación de rigor antes de entregar
Antes de enviar su informe, confirme los siguientes puntos críticos:
- **Alcance acotado:** solo se emplean los modelos del curso (Beer Cap. 10: barras rígidas, Euler y Parábola de Johnson); no se incluyen carga excéntrica, fórmula de la secante ni diseño normativo (ASD/LRFD), ni se extrapolan capacidades estructurales reales no demostradas por el ensayo.
- **Cero datos huérfanos:** ningún valor numérico, error porcentual, $R^2$ ni umbral citado en Discusión o Conclusiones aparece sin su cálculo explícito previo en Desarrollo/Resultados.
- **Precisión cuantitativa:** toda comparación incluye cifras y unidades SI (*"supera en 12 %"* o *"difiere en 4.2 MPa"*), evitando expresiones vagas como *"mucho mayor"*, *"gran capacidad"* o *"dispersión alta"* sin valor ni criterio.
- **Separación de secciones:** sin tablas de resultados en Metodología, sin interpretaciones ni conclusiones dentro de Resultados, y sin información nueva en Conclusiones.
- **Figuras, tablas y ecuaciones limpias:** una sola captura representativa por fenómeno clave (sin collages), todas las tablas, figuras y ecuaciones numeradas, tituladas y citadas en el texto (*"Según la Figura 1..."*), y toda sigla o símbolo definido en su primera aparición (`DAQ`, `LVDT`, $\lambda_e$, $\lambda_c$, etc.).
