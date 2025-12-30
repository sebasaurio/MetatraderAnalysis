# Metatrader Analyzer

## 1. Descripción del Proyecto

**Metatrader Analyzer** es una herramienta web avanzada diseñada para el análisis exhaustivo de datos de trading provenientes de plataformas como Metatrader 4 (MT4) y Metatrader 5 (MT5). Su objetivo principal es proporcionar a los traders una visión profunda y estadística de su rendimiento, permitiendo identificar patrones, optimizar estrategias y gestionar el riesgo de manera efectiva.

### Funcionalidad Principal
La aplicación procesa archivos CSV exportados (soportando formatos nativos y de herramientas como StrategyQuant) para generar:
*   **Dashboards Interactivos**: Visualización de métricas clave (Profit Factor, Win Rate, Drawdown, etc.).
*   **Análisis de Curvas de Equidad**: Gráficos detallados del crecimiento de la cuenta.
*   **Gestión de Riesgo**: Simulaciones de Monte Carlo, análisis de Ruina (Risk of Ruin) y métricas de estabilidad.
*   **Análisis Temporal**: Mapas de calor (Heatmaps), distribución por horas/días y análisis de duración de operaciones.
*   **Optimización de Portafolio**: Herramientas para analizar correlaciones y optimizar la asignación de estrategias.
*   **Análisis MAE/MFE**: Evaluación de la eficiencia de las entradas y salidas (Maximum Adverse Excursion / Maximum Favorable Excursion).

### Tecnologías Utilizadas
El proyecto está construido con un stack moderno y eficiente:
*   **Frontend**: [React 19](https://react.dev/)
*   **Build Tool**: [Vite](https://vitejs.dev/)
*   **Lenguaje**: JavaScript (ES6+)
*   **Visualización de Datos**: [Apache ECharts](https://echarts.apache.org/) (vía `echarts-for-react`)
*   **Gestión de Estado**: [Zustand](https://github.com/pmndrs/zustand)
*   **Procesamiento de Datos**: [PapaParse](https://www.papaparse.com/) (CSV parsing), [date-fns](https://date-fns.org/)
*   **UI Components**: Chakra UI, Framer Motion
*   **Rendimiento**: Web Workers para cálculos intensivos en segundo plano.

### Requisitos del Sistema
*   **Node.js**: Versión 18.0.0 o superior recomendada.
*   **Navegador Web**: Chrome, Firefox, Edge o Safari (versiones recientes).
*   **Sistema Operativo**: Windows, macOS o Linux.

---

## 2. Instrucciones de Instalación

Sigue estos pasos para configurar el entorno de desarrollo local:

### 1. Clonar el Repositorio
Si tienes acceso al repositorio git:
```bash
git clone <url-del-repositorio>
cd metatrader-analyzer
```

### 2. Instalar Dependencias
Asegúrate de estar en el directorio raíz del proyecto (`metatrader-analyzer`) y ejecuta:
```bash
npm install
```

### 3. Ejecutar en Desarrollo
Para iniciar el servidor local de desarrollo:
```bash
npm run dev
```
La aplicación estará disponible generalmente en `http://localhost:5173`.

### 4. Construir para Producción
Para generar los archivos optimizados para despliegue:
```bash
npm run build
```

---

## 3. Guía de Uso

### Carga de Datos
1.  Al abrir la aplicación, se presentará una interfaz para cargar datos.
2.  Arrastra y suelta tu archivo `.csv` o `.htm` (reporte de Metatrader) en el área designada.
3.  La aplicación procesará automáticamente las operaciones y generará los reportes.

### Navegación Principal
*   **Dashboard**: Resumen ejecutivo con KPIs principales (Beneficio Neto, DD Máximo, Factor de Recuperación).
*   **Overview**: Vista detallada del rendimiento acumulado.
*   **Charts**: Colección de gráficos especializados (Curva de Equidad, Drawdown, Histogramas de Retorno).
*   **Risk**: Herramientas de simulación de riesgo y análisis de probabilidad de ruina.
*   **Trades**: Tabla detallada de todas las operaciones con filtros avanzados.
*   **MAE/MFE**: Gráficos de dispersión para analizar la calidad de las entradas.
*   **Expectancy**: Análisis de la esperanza matemática de las estrategias.

### Opciones de Configuración
*   **Filtros**: Puedes filtrar por fecha, símbolo, tipo de operación (Buy/Sell) y "Magic Number" para aislar estrategias específicas.
*   **Configuración de Riesgo**: En la sección de riesgo, puedes ajustar parámetros como el capital inicial y el riesgo por operación para las simulaciones.

---

## 4. Información para Contribuciones

Si deseas contribuir al desarrollo de Metatrader Analyzer:

### Reporte de Issues
Si encuentras un error o tienes una sugerencia:
1.  Verifica si el problema ya ha sido reportado.
2.  Abre un nuevo "Issue" describiendo el error, los pasos para reproducirlo y el comportamiento esperado.

### Estándares de Código
*   **Linting**: El proyecto utiliza ESLint. Ejecuta `npm run lint` antes de enviar cambios.
*   **Estilo**: Sigue las convenciones de React Hooks y componentes funcionales.
*   **Commits**: Usa mensajes de commit descriptivos (ej: `feat: add kelly criterion chart`, `fix: csv parsing error`).

### Proceso de Pull Requests
1.  Haz un Fork del repositorio.
2.  Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`).
3.  Realiza tus cambios y haz commit.
4.  Haz push a tu rama (`git push origin feature/nueva-funcionalidad`).
5.  Abre un Pull Request hacia la rama `main`.

---

## 5. Licencia y Créditos

### Licencia
Este proyecto está configurado como **Privado** (`"private": true` en package.json). Todos los derechos están reservados al autor/propietario del repositorio. No se permite su distribución o uso comercial sin autorización explícita.

### Autores y Colaboradores
*   **Desarrollador Principal**: [Tu Nombre / Organización]
*   **Créditos de Librerías**: Agradecimientos a los creadores de React, Vite, ECharts y todas las librerías open-source utilizadas en este proyecto.
