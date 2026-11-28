# Proyectos INFO1158 — Teoría de Grafos

- **Estudiante:** Fabián García Valdebenito — Ingeniería Civil en Informática, Universidad Católica de Temuco
- **Asignatura:** INFO1158 — Teoría de Grafos (Docente: Elliott Jamil Mardones Arias)
- **Repositorio:** <https://github.com/Fabo01/Proyectos_Grafos>

Repositorio con los dos proyectos prácticos de **INFO1158 (Teoría de Grafos)**, desarrollados en TypeScript (`strict: true`), React, Vite y Tailwind CSS. Todos los algoritmos sobre grafos y sus estructuras auxiliares están programados desde cero dentro de `src/dominio/`, sin librerías externas de grafos ni paquetes de íconos.

## Proyectos incluidos

- [`proyecto2-red-paquetes/`](proyecto2-red-paquetes/README.md): simulador interactivo de flujo máximo y corte mínimo en una red dirigida de distribución de paquetes. Incluye `Edmonds-Karp` (`BFS`) y `Ford-Fulkerson` (`DFS`), verificación automática de conservación de flujo y corte mínimo, comparación entre escenarios, exportación de diagramas a `SVG` y `PNG`, pruebas unitarias con Vitest y scripts para generar tablas e informe en `LaTeX`.
- [`proyecto1-laberintos/`](proyecto1-laberintos/README.md): simulador interactivo para calcular caminos mínimos (`BFS`) y la cantidad máxima de rutas arista-disjuntas (`Edmonds-Karp` unitario / teorema de Menger) en un laberinto dirigido, junto con el corte mínimo de pasillos, comparación con `DFS` y una estrategia voraz, visualización por capas, pruebas unitarias con Vitest y scripts para el informe en `LaTeX`.

## Organización del código

Ambos proyectos separan el código en cuatro carpetas dentro de `src/`, manteniendo la lógica matemática aislada de la interfaz web:

1. `src/dominio/`: modelos matemáticos, validaciones de estructura, algoritmos de grafos y verificación independiente (sin importar React ni el DOM).
2. `src/datos/`: escenarios predefinidos de prueba y datos iniciales de cada configuración.
3. `src/aplicacion/`: manejo de estado del simulador (con recálculo manual o automático), preparación de nodos y arcos para el diagrama `SVG`, comparador de configuraciones y exportación a `SVG`/`PNG`.
4. `src/presentacion/`: interfaz gráfica construida con React, Tailwind CSS y gráficos `SVG` nativos (`tema.ts` inicia en tema oscuro e incluye un botón para alternar entre `Claro` y `Oscuro`).

### Interfaz y exportación de figuras

- **Tema oscuro y claro:** los dos simuladores inician en modo oscuro (`src/presentacion/tema.ts`) y cuentan con un botón en la barra superior para cambiar entre `Claro` y `Oscuro`.
- **Distribución en pantalla:** barra superior en una sola fila (selector de escenario, `Restaurar`, estado `Actualizado`/`Sin recalcular`, interruptor `Auto`, `Recalcular`, `Comparar`, descarga `SVG`/`PNG` y botón de tema), franja de resumen con las métricas principales, diagrama `SVG` interactivo, panel inferior con pestañas (`Resultados y Corte | Pasos de Aumento | Verificación Matemática` en el Proyecto 2; `Resultados y Rutas | Verificación (G − C)` en el Proyecto 1) y panel lateral derecho con tres pestañas (`Configurar | Rutas | Agregar` en el Proyecto 2; `Configurar | Pasillos | Agregar` en el Proyecto 1).
- **Exportación a `SVG` y `PNG`:** las imágenes exportadas usan el color de fondo del tema que esté activo en pantalla (`#0f172a` en oscuro y `#ffffff` en claro). Antes de descargar figuras para los informes PDF en `LaTeX`, cambia primero a modo **Claro** para obtener fondo blanco.

Cada proyecto incluye además `tests/` para pruebas unitarias, `scripts/` para automatizar tareas en Node.js con TypeScript e `informe-latex/` con el informe compilable en Overleaf (`pdfLaTeX`).

## Requisitos previos

- Git.
- Node.js (versión LTS recomendada, incluye `npm`).
- Consola de Windows (`cmd.exe` o PowerShell).

## Ejecución en Windows (`cmd.exe` + `npm`)

Cada proyecto es independiente y tiene su propio `package.json`. Para probar cualquiera de los dos desde `cmd.exe`, clona el repositorio y entra a la carpeta del proyecto correspondiente:

```bat
git clone https://github.com/Fabo01/Proyectos_Grafos.git
cd Proyectos_Grafos\proyecto2-red-paquetes
```

*(o `cd Proyectos_Grafos\proyecto1-laberintos` para el Proyecto 1; si ya estás dentro de la raíz del repositorio, usa directamente `cd proyecto2-red-paquetes` o `cd proyecto1-laberintos`).*

Una vez dentro de la carpeta del proyecto, ejecuta los comandos necesarios:

```bat
:: Instalar dependencias
npm install

:: Iniciar servidor de desarrollo local
npm run dev

:: Verificar tipos de TypeScript sin generar archivos
npx tsc --noEmit
:: (también disponible como: npm run typecheck)

:: Ejecutar las pruebas unitarias
npx vitest run
:: (también disponible como: npm test)

:: Compilar la aplicación web para producción (carpeta dist/)
npm run build

:: Previsualizar localmente la compilación de producción
npm run preview

:: Verificar escenarios y exportar tablas a informe-latex/generado/
npm run export:latex

:: Generar la carpeta y el archivo .zip listos para Overleaf en informe-latex/
npm run package:latex
```
