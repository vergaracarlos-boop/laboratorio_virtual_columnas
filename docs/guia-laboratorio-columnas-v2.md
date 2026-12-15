# Guía de Laboratorio Virtual: Análisis Experimental de Estabilidad y Resistencia en Columnas

Esta guía estructura una práctica de investigación experimental orientada a cursos universitarios de Resistencia de Materiales. A diferencia de una demostración pasiva de fórmulas, la actividad exige formular hipótesis previas, incrementar cargas de forma gradual en el [Laboratorio Virtual de Estabilidad de Columnas](https://vergaracarlos-boop.github.io/laboratorio_virtual_columnas/), registrar observaciones propias y contrastarlas cuantitativamente con la teoría de estabilidad estructural.

## 1. Título y Objetivo

**Título de la práctica:** Estudio Experimental Virtual de Estabilidad Elástica, Transición Inelástica y Falla por Resistencia en Columnas bajo Compresión Axial Céntrica.

El objetivo general de la experiencia es caracterizar la capacidad de carga última y el mecanismo de falla de elementos prismáticos sometidos a compresión axial céntrica al variar su longitud ($L$), su sección transversal ($d$) y sus condiciones de apoyo ($K$), contrastando los registros experimentales con los modelos teóricos de Euler y la Parábola de Johnson. Para alcanzar este propósito, la práctica persigue los siguientes objetivos específicos:

- Verificar experimentalmente la transición entre equilibrio estable e inestable en un sistema discreto de dos barras rígidas con resorte torsional central.
- Distinguir en la observación del ensayo cuándo una columna falla por resistencia del material (cedencia por compresión en elementos cortos y compactos) y cuándo falla por pérdida de estabilidad lateral (pandeo inelástico o pandeo elástico).
- Cuantificar la influencia de las condiciones de contorno mediante el concepto de longitud efectiva ($L_e = K \cdot L$).

## 2. Fundamento Teórico

El análisis de elementos prismáticos sometidos a compresión axial exige distinguir dos criterios de desempeño estructural: la **resistencia**, entendida como la capacidad de soportar una carga sin superar el esfuerzo de cedencia del material ($\sigma_Y$), y la **estabilidad**, entendida como la capacidad de conservar la configuración de equilibrio sin experimentar un cambio súbito hacia una configuración deflectada. En elementos esbeltos, el colapso por pandeo puede presentarse bajo esfuerzos normales inferiores al límite elástico del material.

### 2.1. Modelo Discreto con Resorte Torsional (Experimento A)

Para introducir el concepto de bifurcación del equilibrio, se analiza un sistema compuesto por dos barras rígidas articuladas de longitud total $L$, conectadas en su pasador central mediante un resorte torsional de rigidez $K_t$ (expresada en $\text{N}\cdot\text{m/rad}$). La carga crítica que separa el equilibrio estable del inestable viene dada por la relación:

$$P_{cr} = \frac{4 K_t}{L}$$

Cuando la carga axial aplicada cumple $P < P_{cr}$, el momento restaurador del resorte supera al momento desestabilizador de la carga tras una pequeña perturbación angular, por lo que el sistema oscila y retorna a la vertical. Si $P > P_{cr}$, el equilibrio vertical se torna inestable y cualquier perturbación hace que el sistema diverja lateralmente.

### 2.2. Columna Continua, Longitud Efectiva y Regímenes de Falla (Experimento B)

En una columna continua de sección circular maciza de diámetro $d$, las propiedades geométricas que gobiernan su rigidez axial y flexural son el área transversal ($A = \pi d^2 / 4$), el segundo momento de área ($I = \pi d^4 / 64$) y el radio de giro ($r = \sqrt{I/A} = d/4$). El efecto de las restricciones en los extremos se incorpora mediante el factor de longitud efectiva $K$, que define la longitud equivalente $L_e = K \cdot L$ y la relación de esbeltez efectiva $\lambda_e = L_e / r$.

La capacidad crítica teórica de la columna queda definida por la transición entre dos modelos según la esbeltez crítica $\lambda_c = \pi \sqrt{2E / \sigma_Y}$, punto en el que ambas formulaciones son tangentes y coinciden en $\sigma_{cr} = \sigma_Y / 2$:

$$P_{cr,\text{Euler}} = \frac{\pi^2 E I}{L_e^2}, \qquad \sigma_{cr,\text{Euler}} = \frac{\pi^2 E}{\lambda_e^2} \qquad (\lambda_e > \lambda_c)$$

$$\sigma_{cr,\text{Johnson}} = \sigma_Y \left[ 1 - \frac{\sigma_Y \lambda_e^2}{4\pi^2 E} \right] \qquad (\lambda_e \le \lambda_c)$$

En columnas muy cortas y compactas (banda de columna corta, $\lambda_e < 20$), la curva de Johnson se aproxima a una meseta cercana a $\sigma_Y$: el elemento alcanza la fluencia por compresión directa —manifestándose físicamente mediante acortamiento axial y abultamiento lateral simétrico— antes de desarrollar inestabilidad por pandeo. La tabla siguiente sintetiza las ecuaciones y unidades en el Sistema Internacional (SI) empleadas como referencia teórica en el simulador.

| Módulo | Concepto | Ecuación de referencia | Unidades (SI) | Régimen asociado |
| :--- | :--- | :--- | :--- | :--- |
| Experimento A | Carga crítica discreta | $P_{cr} = 4 K_t / L$ | $\text{N}$ o $\text{kN}$ ($K_t$ en $\text{N}\cdot\text{m/rad}$) | Bifurcación estable / inestable |
| Experimento B | Geometría circular maciza | $A = \pi d^2 / 4$, $I = \pi d^4 / 64$, $r = d / 4$ | $\text{m}^2$, $\text{m}^4$, $\text{m}$ | Propiedades de sección |
| Experimento B | Esbeltez efectiva | $L_e = K \cdot L$, $\lambda_e = L_e / r$ | $\text{m}$, adimensional | Apoyos $K \in \{1.0, 2.0, 0.5, 0.7\}$ |
| Experimento B | Pandeo elástico de Euler | $\sigma_{cr} = \pi^2 E / \lambda_e^2$ | $\text{MPa}$ ($\text{N/m}^2$) | Columnas esbeltas ($\lambda_e > \lambda_c$) |
| Experimento B | Parábola de Johnson | $\sigma_{cr} = \sigma_Y [1 - \sigma_Y \lambda_e^2 / (4\pi^2 E)]$ | $\text{MPa}$ | Transición inelástica ($20 \le \lambda_e \le \lambda_c$) |
| Experimento B | Falla por resistencia | $\sigma_{cr} \approx \sigma_Y$ | $\text{MPa}$ | Columnas cortas ($\lambda_e < 20$) |

## 3. Entorno Digital, Instrumentos y Probetas Virtuales

Al tratarse de una práctica ejecutada en un laboratorio virtual web, el equipamiento físico tradicional se sustituye por módulos de simulación, actuadores digitales e instrumentos de registro en unidades del Sistema Internacional (SI). Antes de iniciar los ensayos, verifique que dispone de los siguientes recursos operativos:

- **Plataforma de simulación web:** Navegador actualizado con acceso directo al [Laboratorio Virtual de Estabilidad de Columnas](https://vergaracarlos-boop.github.io/laboratorio_virtual_columnas/) (`https://vergaracarlos-boop.github.io/laboratorio_virtual_columnas/`), que integra los módulos Experimento A y Experimento B.
- **Probeta discreta virtual (Experimento A):** Modelo de dos barras rígidas con pasador central y rigidez torsional $K_t$ configurable en $\text{N}\cdot\text{m/rad}$, dotado de actuador de carga axial $P$ y disparador de perturbación lateral.
- **Probetas continuas virtuales (Experimento B):** Columna de sección circular maciza con selector de material ($E$, $\sigma_Y$), longitud $L$, diámetro $d$ y cuatro configuraciones ideales de apoyo ($K = 1.0$ articulado-articulado, $K = 2.0$ empotrado-libre, $K = 0.5$ empotrado-empotrado y $K = 0.7$ empotrado-articulado).
- **Instrumentación y registro digital:** Indicadores de carga aplicada y deflexión/acortamiento, gráfico en vivo $\sigma_{cr}$ vs. $\lambda_e$, tabla de registro experimental y módulo de exportación en formato CSV.
- **Herramientas de procesamiento:** Planilla de cálculo o entorno de análisis numérico (Excel, Python o R) para procesar el archivo CSV y elaborar las gráficas del informe.

## 4. Condiciones Previas de Operación y Rigor Experimental

Aunque la simulación elimina los riesgos físicos de aplastamiento o proyección de piezas, la validez científica de los resultados requiere cumplir condiciones estrictas de operación digital y rigor metodológico. Antes de comenzar la toma de muestras, verifique las siguientes pautas:

1. **Condiciones del espacio de trabajo:** Ejecutar la práctica en un entorno tranquilo, libre de interrupciones, destinando el tiempo necesario para observar cada ensayo con libreta o archivo de apuntes para registrar hipótesis y observaciones cualitativas.
2. **Coherencia de unidades y estado inicial:** Confirmar que todas las entradas y lecturas se registren exclusivamente en el Sistema Internacional ($\text{m}$, $\text{mm}$, $\text{kN}$, $\text{MPa}$), e iniciar cada ensayo desde carga nula ($P = 0$) incrementando la carga axial de manera gradual hasta observar el modo de falla.
3. **Límites de validez del modelo (fidelidad epistémica):** El simulador representa compresión axial céntrica idealizada; no incluye carga excéntrica (fórmula de la secante) ni factores de diseño normativos (ASD/LRFD). Sus resultados no deben extrapolarse directamente a diseño estructural real sin verificación normativa.
4. **Respaldo de evidencia experimental:** Exportar y guardar periódicamente el archivo CSV de mediciones para evitar la pérdida de datos ante recargas o cierres accidentales del navegador.

## 5. Procedimiento Experimental

La secuencia experimental se organiza en una fase previa de predicción y dos bloques de ensayo activo en la plataforma [Laboratorio Virtual de Estabilidad de Columnas](https://vergaracarlos-boop.github.io/laboratorio_virtual_columnas/). Evite operar los controles de forma mecánica; observe la deformada de la probeta en cada incremento de carga antes de registrar la medición.

### 5.1. Fase 0: Predicción Previa

Antes de operar el simulador, formule y registre por escrito sus hipótesis sobre los siguientes puntos:

1. En el régimen elástico, si se duplica la longitud $L$ de una columna manteniendo constantes su diámetro $d$, material y apoyos, indique en qué factor espera que varíe su carga crítica $P_{cr}$.
2. Describa cómo espera que cambie el mecanismo de falla (aplastamiento/cedencia, pandeo inelástico o pandeo elástico) al pasar de una columna corta y gruesa a una columna larga y delgada.
3. Ordene de menor a mayor capacidad de carga crítica las cuatro condiciones de apoyo ($K = 2.0$, $K = 1.0$, $K = 0.7$ y $K = 0.5$) para una misma probeta.

### 5.2. Parte A: Estabilidad Discreta con Resorte Torsional (Experimento A)

El objetivo de esta etapa es identificar experimentalmente el umbral de bifurcación entre equilibrio estable e inestable mediante perturbaciones laterales:

1. Seleccione una rigidez torsional inicial $K_t$ y una longitud $L$ en el módulo del Experimento A.
2. Aplique una carga axial $P$ baja y active la perturbación lateral; observe si las barras oscilan y retornan a la posición vertical original.
3. Incremente $P$ de forma escalonada y repita la perturbación en cada nivel hasta determinar experimentalmente el valor crítico de transición donde el sistema deja de recuperarse y diverge lateralmente.
4. Repita el procedimiento para al menos tres combinaciones distintas de $K_t$ y $L$, registrando en cada caso la carga crítica observada.

### 5.3. Parte B: Resistencia frente a Inestabilidad en Columna Continua (Experimento B)

En este bloque se evalúa sistemáticamente el efecto de la longitud, la sección transversal y las condiciones de contorno sobre el comportamiento de la columna. Para cada ensayo, incremente la carga $P$ gradualmente hasta observar el colapso —ya sea mediante acortamiento con abultamiento simétrico (falla por resistencia) o deflexión lateral (pandeo)— y presione **Registrar medición**:

1. **Serie I — Influencia de la longitud ($L$):** Seleccione un material, fije un diámetro $d$ intermedio y mantenga la condición articulada-articulado ($K = 1.0$). Ejecute al menos 6 ensayos incrementando $L$ progresivamente desde una columna muy corta ($\lambda_e < 20$, donde se observe falla por resistencia con abultamiento) hasta una columna esbelta ($\lambda_e > \lambda_c$).
2. **Serie II — Influencia de la sección transversal ($d$):** Mantenga constantes el material, una longitud $L$ fija y el apoyo articulado-articulado ($K = 1.0$). Evalúe al menos 5 diámetros crecientes desde una barra delgada hasta una sección robusta, registrando la carga máxima observada y el cambio de régimen de falla.
3. **Serie III — Influencia de las condiciones de apoyo ($K$):** Seleccione una geometría ubicada en la zona esbelta y ensaye la columna bajo los cuatro tipos de apoyo ($K = 1.0$, $K = 2.0$, $K = 0.5$ y $K = 0.7$), registrando la carga crítica observada y el régimen de falla en cada configuración.
4. Al concluir las tres series, descargue el archivo CSV completo desde la tabla de registro.

## 6. Registro y Tratamiento de Datos

El archivo CSV exportado constituye la evidencia primaria del estudio. A partir de dicha matriz de datos, realice el procesamiento numérico y la organización de resultados siguiendo estos pasos:

1. Verifique la coherencia de unidades SI de todas las columnas exportadas (por ejemplo, $d$ en $\text{mm}$ o $\text{m}$, $L$ en $\text{m}$ y $P_{\text{obs}}$ en $\text{kN}$).
2. Calcule para cada medición registrada el área $A$, el radio de giro $r$, la longitud efectiva $L_e = K \cdot L$, la esbeltez efectiva $\lambda_e = L_e / r$ y el esfuerzo crítico experimental $\sigma_{\text{obs}} = P_{\text{obs}} / A$ en $\text{MPa}$.
3. Determine el esfuerzo crítico teórico $\sigma_{cr,\text{teórico}}$ correspondiente a cada ensayo utilizando la Parábola de Johnson para $\lambda_e \le \lambda_c$ o la ecuación de Euler para $\lambda_e > \lambda_c$, y calcule el error relativo porcentual respecto a $\sigma_{\text{obs}}$.
4. En la Serie III, calcule las razones experimentales de carga de cada condición de apoyo respecto al caso de referencia articulado-articulado ($K = 1.0$).
5. Construya una gráfica $\sigma_{\text{obs}}$ vs. $\lambda_e$ que superponga los puntos experimentales de las tres series sobre la curva teórica compuesta (Johnson + Euler), diferenciando visualmente los ensayos que fallaron por resistencia de aquellos que fallaron por pandeo inelástico o elástico.

## 7. Análisis, Discusión y Conclusiones

El informe final debe interpretar los resultados obtenidos más allá de la simple presentación de tablas, articulando la evidencia numérica con los principios de la Mecánica de Materiales:

1. **Delimitación entre resistencia y estabilidad:** A partir del gráfico $\sigma_{\text{obs}}$ vs. $\lambda_e$ y de las observaciones visuales en el simulador, discuta en qué rango geométrico domina la falla por resistencia (cedencia con abultamiento axial sin deflexión lateral) y a partir de qué umbral gobierna la inestabilidad elástica de Euler.
2. **Validación de dependencias geométricas y de contorno:** Analice si la Serie I confirma la relación inversa cuadrática de $P_{cr}$ con $L$ en el tramo esbelto, cómo influye el aumento de diámetro $d$ (Serie II) sobre la rigidez a flexión $I \propto d^4$ frente al área $A \propto d^2$, y si los cocientes experimentales entre apoyos concuerdan con los valores teóricos esperados para $K = 0.5$ (cuatro veces la carga de referencia), $K = 0.7$, $K = 1.0$ y $K = 2.0$ (un cuarto de la carga de referencia).
3. **Comparación entre registros y modelos teóricos:** Evalúe el grado de concordancia entre los valores observados ($\sigma_{\text{obs}}$) y las curvas teóricas de Euler y la Parábola de Johnson, identificando posibles diferencias asociadas al paso de incremento de carga o a la resolución de lectura durante el ensayo.
4. **Conclusiones:** Contraste sus hallazgos cuantitativos con las hipótesis formuladas en la Fase 0 y sintetice las implicaciones ingenieriles de dimensionar columnas sometidas a compresión considerando exclusivamente el criterio de esfuerzo admisible ($\sigma = P/A \le \sigma_Y$) sin verificar estabilidad.
