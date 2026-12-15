Base de conocimiento técnico: imperfecciones y aleatoriedad en columnas de acero esbeltas

 

Alcance y uso de este documento 

Este documento es una **base de conocimiento de referencia**. No es una especificación de configuración ni un conjunto de instrucciones de implementación.

 

Reglas de uso para el agente:

Utilizar este contenido únicamente como fundamento técnico para justificar, explicar o calibrar la incorporación de imperfecciones aleatorias a un laboratorio de pandeo ya existente.

No modificar la configuración, la estructura ni los parámetros vigentes del laboratorio a partir de este documento. Si una instrucción del usuario o un parámetro del laboratorio contradice un valor de este texto, prevalece el del usuario.

Los valores numéricos se presentan como rangos de referencia reportados en la literatura. No constituyen datos medidos de la muestra del usuario. Cuando se utilicen, deben declararse como supuestos. 

Si se requiere un valor que no figura aquí, indicarlo explícitamente y consultarlo al usuario. No inventar valores ni atribuirlos a una fuente.

Los valores marcados con **[V]** deben verificarse contra la fuente original antes de usarse en material formal.

 

 1. Fundamento físico: columna ideal y columna real

 

La carga crítica de Euler corresponde a una columna ideal:



P_e = π² · E · I / (K·L)²        σ_e = π² · E / (K·L/r)

 

Hipótesis de la columna ideal: eje perfectamente recto, carga aplicada exactamente en el centroide, material homogéneo y elástico, sección uniforme, sin tensiones residuales y con condiciones de apoyo exactas.

 

En una columna real ninguna de estas hipótesis se cumple. La consecuencia central es que **no existe una bifurcación del equilibrio**: la columna comienza a flectarse desde el inicio de la carga, la deflexión lateral crece de forma gradual y se acelera al aproximarse a la carga de Euler, y la falla ocurre por fluencia o por inestabilidad inelástica antes de alcanzar `P_e` (Koiter, 1945/1967; Timoshenko y Gere, 1961). Por ello, Euler es un **límite superior teórico** de la resistencia, no una predicción de la carga de falla.

 

Fuentes de imperfección y su tratamiento estadístico

 

| Imperfección | Origen físico | Modelo estadístico habitual | Valores de referencia en la literatura |

|---|---|---|---|

| Curvatura inicial (desviación de rectitud) | Laminado, enfriamiento diferencial, enderezado, transporte | Amplitud a media altura `δ0`, forma de media onda senoidal. Variable positiva y asimétrica: lognormal o similar, acotada por tolerancia | Media del orden de `L/1500` a `L/2000`; límite de fabricación del orden de `L/1000` **[V]** (Bjorhovde, 1972; Ziemian, 2010) |

| Excentricidad de carga | Desalineación de apoyos, placas base, montaje | Normal de media cero, magnitud pequeña | Del orden de `L/1000` a `L/2000` como desviación característica; muy dependiente del montaje **[V]** (Ellingwood et al., 1980; Kala, 2009) |

| Tensión de fluencia, `Fy` | Variabilidad de la colada, espesor, velocidad de ensayo | Lognormal o normal | Relación media/nominal entre 1,05 y 1,15; coeficiente de variación entre 0,05 y 0,10 **[V]** (Galambos y Ravindra, 1978; Bartlett et al., 2003) |

| Módulo de elasticidad, `E` | Variabilidad del material | Normal, dispersión baja | Media cercana a 200 GPa; coeficiente de variación entre 0,03 y 0,06 **[V]** (Galambos y Ravindra, 1978) |

| Tensiones residuales | Enfriamiento desigual tras el laminado, soldadura | Patrón determinista (lineal tipo Lehigh o parabólico tipo ECCS) con magnitud pico aleatoria | Pico compresivo del orden de 0,2 a 0,3 `Fy` en perfiles laminados; mayor en perfiles soldados **[V]** (Tall, 1964; Bjorhovde, 1972) |

| Condición de apoyo | Rigidez rotacional parcial, holguras | Longitud efectiva variable (`K` entre el valor teórico y uno mayor) | Sin distribución universal; depende del dispositivo de ensayo (Ziemian, 2010) |

| Variación de sección | Tolerancias de laminado en área y momento de inercia | Normal, dispersión muy baja | Variaciones geométricas del orden de pocos por ciento **[V]** (Galambos y Ravindra, 1978) |

 

Observaciones generales:

 

- La **curvatura inicial y la excentricidad de carga** son las imperfecciones dominantes en columnas esbeltas (régimen elástico).

- Las **tensiones residuales** y la **fluencia** dominan en esbelteces bajas e intermedias (régimen inelástico).

- La variabilidad de `E` tiene efecto menor que la de `Fy` y la de las imperfecciones geométricas.

 

Modelos mecánicos que incorporan la imperfección

 

3.1 Amplificación de la deflexión

Para una columna biarticulada con curvatura inicial senoidal de amplitud `δ0`, la deflexión total a media altura bajo carga axial `P` es:

  δ = δ0 / (1 − P/P_e) 

Esta relación explica por qué la curva carga-deflexión crece asintóticamente hacia `P_e` y por qué una imperfección pequeña produce deflexiones grandes cerca de la carga de Euler.

 

3.2 Fórmula de la secante (carga excéntrica)

σ_max = (P/A) · [ 1 + (e·c / r²) · sec( (K·L / 2r) · √(P / (E·A)) ) ]

donde `e` es la excentricidad equivalente y `c` la distancia del eje neutro a la fibra extrema. La falla por primera fluencia ocurre cuando `σ_max = Fy`. No admite solución cerrada para `P`; requiere búsqueda de raíces.

 

3.3 Fórmula de Ayrton-Perry (curvatura inicial)

Con `σ = P/A`, `σ_e = π²E/(K·L/r)²` y `η = δ0·c / r²`, la falla por primera fluencia cumple:

(Fy − σ) · (σ_e − σ) = η · σ_e · σ

que tiene solución cerrada (raíz menor de la ecuación cuadrática):

σ_f = [ (Fy + (1+η)·σ_e) − √( (Fy + (1+η)·σ_e)² − 4·Fy·σ_e ) ] / 2 

Propiedades útiles: si `η = 0`, `σ_f = min(Fy, σ_e)`; para `η > 0`, `σ_f < min(Fy, σ_e)`; la reducción es máxima cuando `Fy ≈ σ_e` (esbeltez intermedia), que es el comportamiento observado experimentalmente (Ayrton y Perry, 1886).

 

3.4 Imperfección generalizada en normativa europea

La norma europea EN 1993-1-1 emplea el formato Perry-Robertson con un parámetro de imperfección generalizada:

η = α · (λ̄ − 0,2)

donde `λ̄` es la esbeltez adimensional y `α` depende de la curva de pandeo (valores usuales: 0,13; 0,21; 0,34; 0,49 y 0,76 para las curvas a0, a, b, c y d) **[V]**. Este parámetro agrupa en un solo valor la curvatura inicial y las tensiones residuales, lo que ilustra que la imperfección equivalente de diseño es mayor que la curvatura geométrica medida.

 

4. Qué incluye ya la curva de AISC y cómo evitar el doble conteo

 

- La resistencia nominal `Pn` del Capítulo E3 de AISC 360 deriva de las curvas de la SSRC e incorpora una **curvatura inicial del orden de `L/1500`** y **tensiones residuales** típicas (AISC, 2022, Comentario al Capítulo E; Ziemian, 2010). **[V]**

- Por lo tanto, `Pn` es una curva **de diseño**, no una media ni un valor determinista exento de imperfecciones.

- Al comparar una nube de resultados con imperfecciones aleatorias contra `Pn`, no debe añadirse la curvatura de `L/1500` por segunda vez a la curva de AISC. La comparación se realiza entre la nube simulada y la curva nominal tal como está.

- La comparación debe efectuarse con `Pn` **sin el factor de resistencia φ** (φ = 0,90 para compresión). El factor φ cubre incertidumbres adicionales de diseño y no pertenece a la resistencia nominal.

- Que parte de la nube quede por encima o por debajo de `Pn` es un resultado esperable y depende de los valores estadísticos adoptados. No indica por sí mismo un error del modelo ni de la norma.

 

Criterios para generar muestras aleatorias realistas

 

1. **Variables estrictamente positivas** (`Fy`, amplitud de curvatura, `E`): usar distribuciones que no admitan valores negativos o nulos, como la lognormal.

2. **Truncamiento:** acotar la curvatura inicial al límite de tolerancia de fabricación. El truncamiento debe hacerse por **rechazo y remuestreo**, no por recorte (el recorte acumula artificialmente masa de probabilidad en el límite).

3. **Signo y dirección:** el signo de la curvatura y de la excentricidad no altera la resistencia en una columna simétrica. Basta modelar su magnitud. En columnas con esbeltez distinta por eje, el eje débil gobierna.

4. **Independencia:** la literatura suele tratar `Fy`, `E`, curvatura y excentricidad como variables independientes en primera aproximación. Existen correlaciones débiles (por ejemplo, entre `Fy` y espesor), que pueden omitirse en un laboratorio didáctico y declararse como simplificación.

5. **Tamaño de la muestra:** el método de Monte Carlo requiere un número suficiente de repeticiones para estabilizar la media y los percentiles extremos. Se recomienda verificar la convergencia aumentando el tamaño de muestra hasta que el cambio relativo de media y percentiles 5 % y 95 % sea despreciable. Del orden de 1 000 a 10 000 muestras es habitual en la literatura (Kala, 2009).

6. **Reproducibilidad:** utilizar una semilla del generador de números aleatorios que se pueda fijar y registrar.

7. **Dispersión por esbeltez:** la dispersión relativa de la resistencia no es constante. Es mayor en esbelteces intermedias (donde influyen `Fy` y las imperfecciones) y menor en esbelteces muy altas (donde gobierna `E` y la carga tiende a Euler).

 

Incertidumbre de medición frente a imperfección de la muestra

 

Conviene distinguir dos fuentes de variabilidad que no deben mezclarse:

 

| Concepto | Naturaleza | Efecto sobre el resultado |

|---|---|---|

| Imperfección de la muestra | Propiedad física de cada columna (curvatura, excentricidad, `Fy`) | Modifica la resistencia real de la columna |

| Error de medición | Ruido del instrumento (celda de carga, transductor de deflexión) | No modifica la resistencia; modifica solo la lectura |

 

Si el laboratorio simula además instrumentos de medida, el ruido de medición debe añadirse a las lecturas y no a las propiedades de la columna.

 

Comportamiento observado en ensayos reales

 

- **Ausencia de bifurcación brusca:** la deflexión lateral aparece desde cargas bajas y crece de forma continua. La carga máxima soportada queda por debajo de `P_e` en el régimen inelástico y se aproxima a ella en el régimen elástico.

- **Dispersión de resultados:** columnas nominalmente idénticas presentan cargas máximas distintas. Esta dispersión es un resultado físico esperable.

- **Método de Southwell:** a partir de los pares carga-deflexión medidos, el gráfico `Δ/P` versus `Δ` tiende a una recta cuya pendiente es `1/P_e` y cuya ordenada al origen es `δ0/P_e`. Permite estimar la carga de Euler y la imperfección inicial sin llevar la columna a la falla (Southwell, 1932).

- **Efecto de la esbeltez:** en esbeltez alta la resistencia se aproxima a Euler; en esbeltez baja se aproxima a la fluencia del material; la mayor reducción respecto de ambos límites se produce en esbelteces intermedias.

 

Comprobaciones de coherencia (conocimiento de validación)

 

Los siguientes criterios permiten juzgar si un laboratorio con imperfecciones aleatorias se comporta de forma físicamente razonable:

 

1. Con todas las imperfecciones iguales a cero, la resistencia coincide con `min(P_e, Fy·A)`.

2. Ninguna muestra supera `P_e` ni `Fy·A`.

3. A mayor amplitud de curvatura inicial, menor resistencia (monotonía).

4. La reducción relativa respecto de la columna ideal es mayor en esbelteces intermedias que en los extremos.

5. Con esbeltez muy alta, la media tiende a `P_e` nominal, con diferencias atribuibles solo a la variabilidad de `E`.

6. La media de la nube queda en un orden de magnitud coherente con la curva de AISC E3; diferencias moderadas son esperables y dependen de las distribuciones elegidas.

7. Con la misma semilla y los mismos parámetros, los resultados se repiten exactamente.

 

Limitaciones y supuestos que deben declararse

 

- Los valores estadísticos de la literatura provienen de poblaciones específicas de perfiles y de aceros (principalmente de Norteamérica). Su aplicación al material de otro origen es una aproximación.

- La fórmula de Perry y la de la secante predicen la **primera fluencia** de la fibra extrema, lo que es conservador respecto de la capacidad plástica de la sección.

- Los modelos aquí descritos no incorporan explícitamente tensiones residuales ni pandeo local, torsional o flexotorsional. Este documento se refiere al pandeo flexional de columnas esbeltas.

- Las distribuciones de este documento son modelos calibrados con datos históricos y no sustituyen la medición directa de las probetas del usuario.

 

Referencias (formato APA)

 

AISC. (2022). *Specification for structural steel buildings* (ANSI/AISC 360-22). American Institute of Steel Construction.

 

Ayrton, W. E., y Perry, J. (1886). On struts. *The Engineer, 62*, 464–465.

 

Bartlett, F. M., Dexter, R. J., Graeser, M. D., Jelinek, J. J., Schmidt, B. J., y Galambos, T. V. (2003). Updating standard shape material properties database for design and reliability. *Engineering Journal, AISC, 40*(1), 2–14.

 

Bjorhovde, R. (1972). *Deterministic and probabilistic approaches to the strength of steel columns* [Tesis doctoral, Lehigh University].

 

CEN. (2005). *Eurocode 3: Design of steel structures. Part 1-1: General rules and rules for buildings* (EN 1993-1-1). European Committee for Standardization.

 

Ellingwood, B., Galambos, T. V., MacGregor, J. G., y Cornell, C. A. (1980). *Development of a probability based load criterion for American National Standard A58* (NBS Special Publication 577). National Bureau of Standards.

 

Galambos, T. V., y Ravindra, M. K. (1978). Properties of steel for use in LRFD. *Journal of the Structural Division, ASCE, 104*(ST9), 1459–1468.

 

Kala, Z. (2009). Sensitivity assessment of steel members under compression. *Engineering Structures, 31*(6), 1344–1348.

 

Koiter, W. T. (1967). *On the stability of elastic equilibrium* (Informe técnico NASA TT F-10833). National Aeronautics and Space Administration. (Obra original publicada en 1945).

 

Southwell, R. V. (1932). On the analysis of experimental observations in problems of elastic stability. *Proceedings of the Royal Society of London. Series A, 135*(828), 601–616.

 

Tall, L. (Ed.). (1964). *Structural steel design*. Ronald Press.

 

Timoshenko, S. P., y Gere, J. M. (1961). *Theory of elastic stability* (2.ª ed.). McGraw-Hill.

 

Ziemian, R. D. (Ed.). (2010). *Guide to stability design criteria for metal structures* (6.ª ed.). Wiley.

 

> Nota de verificación: las referencias y los valores numéricos marcados con **[V]** fueron compilados de memoria. Deben contrastarse con las fuentes originales (páginas, volúmenes y valores exactos) antes de su uso en material oficial.

 

