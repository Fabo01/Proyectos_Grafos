# Simulador de Red de Distribución de Paquetes (INFO1158)

Aplicación web interactiva y módulo de verificación de propiedades para el estudio del **flujo máximo** y el **corte mínimo** en redes dirigidas de distribución de paquetes.

- **Estudiante:** Fabián García Valdebenito — Ingeniería Civil en Informática, Universidad Católica de Temuco
- **Asignatura:** INFO1158 — Teoría de Grafos (Docente: Elliott Jamil Mardones Arias)
- **Repositorio:** <https://github.com/Fabo01/Proyectos_Grafos>

---

## 1. Descripción del problema y modelo matemático

La red de distribución se modela como un grafo dirigido y capacitado:

$$G = (V, E), \qquad c: E \to \{1, 2, \dots, 12\}$$

donde:

- $V$ representa los centros logísticos, distinguiendo un centro de origen $s \in V$ y un centro de destino $t \in V$ con $s \neq t$.
- $E \subseteq V \times V$ representa las rutas dirigidas de un solo sentido entre centros (sin lazos $u = v$, sin rutas repetidas ni rutas en sentido contrario $(v, u)$). Cada ruta cuenta con un estado booleano `activa` para simular cortes sin eliminarla de la red.
- $c(u, v) \in \{1, \dots, 12\}$ indica la capacidad máxima de envío de cada ruta en paquetes por hora (`pq/h`).

La red inicial principal cumple además con las restricciones pedidas en el enunciado: $10 \le |V| \le 12$, $15 \le |E| \le 20$, sin vértices aislados y con al menos dos caminos dirigidos distintos entre $s$ y $t$.

Un flujo factible $x: E \to \mathbb{R}_{\ge 0}$ respeta las cotas de capacidad $0 \le x(u, v) \le c(u, v)$ en toda ruta activa (y flujo $0$ en rutas desactivadas), junto con la conservación de flujo en cada centro intermedio $v \in V \setminus \{s, t\}$. Por el **Teorema Flujo Máximo–Corte Mínimo**, el flujo máximo $|x|$ coincide exactamente con la capacidad $c(S, T) = \sum_{(u,v) \in E,\, u \in S,\, v \in T} c(u, v)$ de un corte mínimo $(S, T)$ que separa $s \in S$ de $t \in T$ (sin sumar a dicha capacidad los arcos que van en sentido inverso de $T$ hacia $S$).

---

## 2. Algoritmos e implementación propia

Toda la lógica de teoría de grafos está programada **desde cero en TypeScript (`strict: true`)**, sin usar librerías externas de grafos, flujo máximo, búsqueda de caminos ni paquetes externos de íconos:

- **Edmonds-Karp (BFS)** (`src/dominio/edmondsKarp.ts`): elige en cada iteración el camino aumentante con menos arcos sobre la red residual, asegurando término en tiempo polinomial y una traza reproducible.
- **Ford-Fulkerson (DFS)** (`src/dominio/fordFulkersonDfs.ts`): versión iterativa en profundidad con pila sobre la red residual, útil para comparar la cantidad de iteraciones y los caminos elegidos frente a BFS.
- **Red residual** (`src/dominio/grafoResidual.ts`): construye el grafo residual inicial con capacidad $c(u, v)$ en cada arco directo y $0$ en el arco inverso, aplica los aumentos según el cuello de botella $\Delta$ y extrae las aristas residuales con capacidad $> 0$ (directas `r=k` e inversas `inv=k`).
- **Corte mínimo $(S, T)$** (`src/dominio/corteMinimo.ts`): busca desde $s$ los nodos alcanzables en la red residual final para formar $S$, asigna $T = V \setminus S$, reúne las rutas activas de $S \to T$ y deja registradas aparte las rutas activas en sentido inverso $T \to S$ sin sumarlas a $c(S, T)$.
- **Verificador independiente** (`src/dominio/verificador.ts`): revisa en cada simulación las cinco condiciones del problema: respeto de capacidades, conservación en nodos intermedios, coincidencia del flujo neto en $s$ y $t$, validez de la partición $(S, T)$ e igualdad $|x| = c(S, T)$.

---

## 3. Estructura del código, interfaz y escenarios

El proyecto organiza el código en cuatro carpetas dentro de `src/`:

- `src/dominio/`: lógica pura de grafos, validadores (`validadores.ts`), algoritmos de flujo máximo, corte mínimo y verificador (sin depender de React ni del DOM).
- `src/datos/escenarios.ts`: los cinco escenarios predefinidos de prueba y comparación.
- `src/aplicacion/`: manejo de estado con recálculo manual o automático (`reductorRed.ts`), preparación de nodos y aristas para el diagrama `SVG` (`modeloVistaRed.ts`), comparador entre configuraciones (`comparadorEscenarios.ts`) y exportación a `SVG`/`PNG` usando el fondo del tema activo (`exportadorImagen.ts`).
- `src/presentacion/`: interfaz web construida con React, Tailwind CSS y `SVG` nativo (`tema.ts`, `App.tsx` y componentes en `src/presentacion/componentes/`), que parte en tema oscuro e incluye un botón para cambiar entre `Claro` y `Oscuro`.

### Interfaz y exportación de figuras

- **Barra superior:** reúne el selector de escenario, botón `Restaurar`, indicador de estado (`Actualizado`/`Sin recalcular`), interruptor `Auto`, botón `Recalcular`, acceso a `Comparar`, descarga `SVG`/`PNG` y el botón para alternar entre `Claro` y `Oscuro` (`src/presentacion/tema.ts`).
- **Resumen del escenario y diagrama SVG:** muestra los datos del escenario activo (con botón `? Detalle`), los indicadores `Flujo |x|`, `Corte c(S,T)`, `Iteraciones` (`BFS`/`DFS`) y `Verificación` (`5/5 ✓`), junto al grafo `SVG` interactivo (con nodos arrastrables y selección de rutas).
- **Paneles con pestañas:** debajo del grafo aparecen tres pestañas (`Resultados y Corte | Pasos de Aumento | Verificación Matemática`) y en la barra lateral derecha otras tres (`Configurar | Rutas | Agregar`).
- **Exportación a `SVG` y `PNG`:** las descargas usan el fondo del tema activo en pantalla (`#0f172a` en oscuro y `#ffffff` en claro). Antes de exportar las figuras para el informe PDF en `LaTeX`, cambia primero a modo **Claro** para obtener fondo blanco.

### Escenarios incluidos (`Presets 0 a 4`)

| Identificador | Nombre | Topología | Flujo máximo \|x\| | Qué evalúa |
| :--- | :--- | :--- | :---: | :--- |
| `preset0-figura1` | Ejemplo Figura 1 | 6 nodos, 7 rutas | `14 pq/h` | Caso de referencia rápida basado en la figura del enunciado |
| `preset1-inicial` | Configuración 1: Red inicial | 10 nodos, 17 rutas activas | `16 pq/h` | Red principal; incluye la ruta `C7 -> C5` en sentido `T -> S` |
| `preset2-disrupcion` | Configuración 2: Disrupción | 10 nodos, 16 activas (`r10` inactiva) | `12 pq/h` | Simula la caída de la ruta crítica `C4 -> C7` (`-4 pq/h`) |
| `preset3-expansion` | Configuración 3: Expansión | 10 nodos, 18 rutas (`r18: C3 -> C7`) | `21 pq/h` | Amplía capacidad (`+5 pq/h`) y desplaza el corte hacia `s` |
| `preset4-manual` | Configuración 4: Verificación manual | 5 nodos, 7 rutas | `9 pq/h` | Caso pequeño para contrastar paso a paso con el cálculo a mano |

---

## 4. Dependencias y ejecución en Windows (`cmd.exe` + `npm`)

### Dependencias del proyecto

- **Producción:** `react`, `react-dom`.
- **Desarrollo y compilación:** `typescript`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `tsx`, `@types/node`, `@types/react`, `@types/react-dom`.

### Comandos paso a paso desde `cmd.exe`

Abre `cmd.exe`, clona el repositorio y entra a la carpeta `proyecto2-red-paquetes\`:

```bat
git clone https://github.com/Fabo01/Proyectos_Grafos.git
cd Proyectos_Grafos\proyecto2-red-paquetes
```

*(Si ya clonaste el repositorio, entra directamente a `proyecto2-red-paquetes` desde la raíz).*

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
