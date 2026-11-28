# Simulador Interactivo de Laberintos y Rutas Alternativas (INFO1158)

Aplicación web interactiva y módulo de verificación de propiedades para el estudio de **caminos mínimos**, **rutas arista-disjuntas** y **corte mínimo de pasillos** en laberintos dirigidos.

- **Estudiante:** Fabián García Valdebenito — Ingeniería Civil en Informática, Universidad Católica de Temuco
- **Asignatura:** INFO1158 — Teoría de Grafos (Docente: Elliott Jamil Mardones Arias)
- **Repositorio:** <https://github.com/Fabo01/Proyectos_Grafos>

---

## 1. Descripción del problema y modelo matemático

Un laberinto se modela como un grafo dirigido simple de capacidad unitaria:

$$G = (V, E), \qquad c(u, v) = 1 \quad \forall (u, v) \in E$$

donde:

- $V$ representa los espacios o intersecciones del laberinto, distinguiendo una entrada $s \in V$ y una salida $t \in V$ con $s \neq t$.
- $E \subseteq V \times V$ representa los pasillos de un solo sentido entre espacios (sin lazos $u = v$, sin pasillos repetidos ni recíprocos $(v, u)$). Cada pasillo tiene un estado booleano `activo` para simular bloqueos sin perder la estructura del escenario.

El laberinto inicial principal cumple las restricciones pedidas en el proyecto: $10 \le |V| \le 12$, $14 \le |E| \le 20$, sin vértices aislados y con al menos dos caminos dirigidos arista-disjuntos desde $s$ hasta $t$.

Sobre el subgrafo activo $G_{\text{activo}}$ se resuelven al mismo tiempo tres problemas:

1. **Distancia y camino mínimo $d_G(s, t)$:** cantidad mínima de pasillos activos para llegar desde $s$ hasta $t$ (indicando explícitamente cuando $t$ no es alcanzable).
2. **Familia máxima de rutas arista-disjuntas ($k^*$):** número máximo de caminos dirigidos simples de $s$ a $t$ que no comparten ningún pasillo entre sí (pudiendo pasar por un mismo vértice intermedio si hace falta).
3. **Corte mínimo en pasillos ($C$) y Teorema de Menger:** partición $(S, T)$ de $V$ con $s \in S$ y $t \in T$ tal que el conjunto de pasillos activos que cruzan de $S$ hacia $T$, $C = \{(u, v) \in E_{\text{activo}} : u \in S,\, v \in T\}$, tiene cardinalidad mínima $|C| = k^*$ y desconecta por completo a $t$ de $s$ en $G - C$. Cuando no existe camino activo entre $s$ y $t$, resulta $k^* = 0$ y $C = \emptyset$.

---

## 2. Algoritmos e implementación propia

Toda la lógica de grafos está programada **desde cero en TypeScript (`strict: true`)**, sin utilizar librerías externas de grafos, flujo máximo, búsqueda de caminos ni paquetes externos de íconos:

- **Camino mínimo BFS** (`src/dominio/caminoMinimoBfs.ts`): recorre en anchura los pasillos activos asegurando la longitud mínima $d_G(s, t)$ o devolviendo `{ existe: false, mensaje }` si no hay conexión.
- **Búsqueda DFS comparativa** (`src/dominio/caminoDfs.ts`): recorrido iterativo en profundidad con pila, usado en pruebas y en el informe para mostrar por qué DFS no garantiza minimizar el número de pasillos.
- **Enfoque voraz anti-greedy** (`src/dominio/caminosVoraces.ts`): extrae caminos BFS mínimos eliminando sus pasillos sin usar arcos inversos residuales. Con el pasillo trampa `P1 -> P6` del escenario inicial demuestra por qué un algoritmo voraz queda atrapado en una solución subóptima ($1 < k^* = 2$).
- **Grafo residual unitario y Edmonds-Karp unitario** (`src/dominio/grafoResidualUnitario.ts`, `src/dominio/edmondsKarpUnitario.ts`): arma la red residual con capacidad $1$ por pasillo activo y aplica aumentos con BFS sobre caminos aumentantes (incluyendo cancelación de flujo mediante arcos inversos), obteniendo el valor máximo exacto $k^*$.
- **Descomposición en caminos simples** (`src/dominio/descompositorCaminos.ts`): reconstruye los $k^*$ caminos dirigidos simples usando los pasillos con flujo unitario, evitando ciclos internos y permitiendo vértices intermedios compartidos sin repetir pasillos.
- **Corte mínimo de pasillos** (`src/dominio/corteMinimoPasillos.ts`): identifica el conjunto $S$ de espacios alcanzables desde $s$ en el grafo residual final, define $T = V \setminus S$ y reúne los pasillos activos de $S \to T$ (entregando $C = \emptyset$ si el flujo máximo es $0$).
- **Verificador independiente en $G - C$** (`src/dominio/verificador.ts`): revisa seis condiciones en cada análisis: validez del camino mínimo, respeto de orientación y estado activo en todas las rutas, ausencia de pasillos compartidos, igualdad de Menger ($k^* = |C|$), desconexión comprobada mediante un BFS independiente sobre $G - C$ y coherencia cuando no hay camino.

---

## 3. Estructura del código, interfaz y escenarios

El proyecto organiza su código en cuatro carpetas dentro de `src/`:

- `src/dominio/`: modelos matemáticos, validaciones (`validadores.ts`), algoritmos (`BFS`, `DFS`, voraz, `Edmonds-Karp` unitario), descomposición de caminos, corte mínimo y verificador (`analizarLaberinto.ts`), sin dependencias de React ni del DOM.
- `src/datos/escenarios.ts`: los cinco escenarios predefinidos del estudio (`Presets 0 a 4`).
- `src/aplicacion/`: manejo de estado con recálculo manual o automático (`reductorLaberinto.ts`), preparación de elementos para dibujar cada capa en el `SVG` (`modeloVistaLaberinto.ts`), comparador de las tres configuraciones (`comparadorEscenarios.ts`) y exportación a `SVG`/`PNG` usando el fondo del tema activo (`exportadorImagen.ts`).
- `src/presentacion/`: interfaz web construida con React, Tailwind CSS y `SVG` nativo (`tema.ts`, `App.tsx` y componentes en `src/presentacion/componentes/`), que parte en tema oscuro e incluye un botón para cambiar entre `Claro` y `Oscuro`.

### Interfaz y exportación de figuras

- **Barra superior:** integra el selector de escenario, botón `Restaurar`, estado (`Actualizado`/`Sin recalcular`), interruptor `Auto`, botón `Recalcular`, acceso a `Comparar`, descarga `SVG`/`PNG` y el botón de alternancia `Claro`/`Oscuro` (`src/presentacion/tema.ts`).
- **Resumen, selector de capas y diagrama SVG:** muestra los datos del escenario (con botón `? Detalle`), los indicadores `Camino d_G`, `Disjuntas k*`, `Corte |C|` y `Verificación` (`6/6 ✓`), la barra de cuatro capas (`Todas las soluciones`, `Camino mínimo`, `Rutas disjuntas`, `Corte mínimo`) y el lienzo `SVG` donde se pueden arrastrar espacios y seleccionar pasillos.
- **Paneles con pestañas:** debajo del grafo hay dos pestañas (`Resultados y Rutas | Verificación (G − C)`) y en la barra lateral derecha tres (`Configurar | Pasillos | Agregar`).
- **Exportación a `SVG` y `PNG`:** los archivos descargados usan el color de fondo del tema visible en pantalla (`#0f172a` en oscuro y `#ffffff` en claro). Antes de exportar las figuras para el informe PDF en `LaTeX`, cambia primero a modo **Claro** para obtener fondo blanco.

### Escenarios incluidos (`Presets 0 a 4`)

| Identificador | Nombre | Topología | Métricas verificadas | Qué evalúa |
| :--- | :--- | :--- | :--- | :--- |
| `preset0-figura1` | Ejemplo Figura 1 | 9 espacios, 12 pasillos | $d_G = 4$, $k^* = 2$, $\|C\| = 2$ | Grilla $3 \times 3$ de referencia rápida basada en el enunciado |
| `preset1-inicial` | Configuración 1: Laberinto inicial | 10 espacios, 16 activos | $d_G = 3$, $k^* = 2$, $\|C\| = 2$ | Escenario base con pasillo trampa `P1 -> P6` (el voraz obtiene $1 < 2$) |
| `preset2-bloqueo` | Configuración 2: Bloqueo crítico | 10 espacios, 15 activos (`a9` bloqueado) | $d_G = 4$, $k^* = 1$, $\|C\| = 1$ | Bloqueo de `P6 -> t`: sube la distancia mínima y cae la conectividad |
| `preset3-expansion` | Configuración 3: Expansión de resiliencia | 10 espacios, 17 activos (`a17: P8 -> t`) | $d_G = 3$, $k^* = 3$, $\|C\| = 3$ | Agrega pasillo hacia `t`; sube a 3 rutas disjuntas y el corte pasa a la entrada `s` |
| `preset4-manual` | Configuración 4: Verificación manual | 5 espacios, 7 pasillos | $d_G = 2$, $k^* = 2$, $\|C\| = 2$ | Caso compacto para contrastar paso a paso con el cálculo a mano |

---

## 4. Dependencias y ejecución en Windows (`cmd.exe` + `npm`)

### Dependencias del proyecto

- **Producción:** `react`, `react-dom`.
- **Desarrollo y pruebas:** `typescript`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `tsx`, `@types/node`, `@types/react`, `@types/react-dom`.

### Comandos paso a paso desde `cmd.exe`

Abre `cmd.exe`, clona el repositorio y entra a la carpeta `proyecto1-laberintos\`:

```bat
git clone https://github.com/Fabo01/Proyectos_Grafos.git
cd Proyectos_Grafos\proyecto1-laberintos
```

*(Si ya clonaste el repositorio, entra directamente a `proyecto1-laberintos` desde la raíz).*

1. **Instalar dependencias:**
   ```bat
   npm install
   ```
2. **Levantar el servidor de desarrollo local:**
   ```bat
   npm run dev
   ```
3. **Verificar tipos con TypeScript (`strict: true`):**
   ```bat
   npx tsc --noEmit
   ```
4. **Ejecutar la suite de pruebas unitarias (Vitest):**
   ```bat
   npx vitest run
   ```
5. **Generar la compilación de producción:**
   ```bat
   npm run build
   ```
6. **Exportar tablas LaTeX y empaquetar el informe (scripts definidos en `package.json`):**
   ```bat
   npm run export:latex
   npm run package:latex
   ```
