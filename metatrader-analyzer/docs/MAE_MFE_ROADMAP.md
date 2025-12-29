# Documentación Técnica y Roadmap: Análisis MAE/MFE y Futuras Mejoras

## 1. Evaluación Técnica Detallada

### 1.1 Arquitectura Actual del Sistema
El sistema opera bajo una arquitectura **Client-Side SPA (Single Page Application)** construida con React (Vite). La lógica de negocio y procesamiento de datos está desacoplada del hilo principal de la UI mediante el uso de **Web Workers**.

*   **Frontend:** React 18+ con Chakra UI para componentes visuales.
*   **Visualización:** ECharts (via `echarts-for-react`) para gráficos complejos e interactivos; Recharts para gráficos simples.
*   **Gestión de Estado:** `zustand` (implícito en `useStore`, `useRiskStore`) para estado global y React Hooks (`useState`, `useReducer`) para estado local.
*   **Procesamiento de Datos:**
    *   **Ingesta:** Parsing de CSV (formato Metatrader/QuantAnalyzer) en el cliente.
    *   **Cálculo:** `analysis.worker.js` actúa como el motor de cálculo principal, ejecutando algoritmos pesados (Grid Search, K-Means, Agrupación de Buckets) en un hilo secundario para evitar congelar la interfaz.

### 1.2 Rendimiento y Escalabilidad
*   **Rendimiento Actual:** Alto para datasets medianos (< 50,000 trades). El uso de Web Workers permite mantener la UI fluida durante cálculos intensivos.
*   **Cuellos de Botella Potenciales:**
    *   **Renderizado de Gráficos:** ECharts puede ralentizarse con >100,000 puntos si no se habilita el modo `large: true` o muestreo (sampling).
    *   **Memoria del Navegador:** Al cargar archivos CSV masivos (>100MB), el límite de memoria del navegador (V8 heap) es la única restricción real, ya que no hay paginación desde servidor.
*   **Escalabilidad:** Limitada horizontalmente por ser una solución puramente cliente. No hay persistencia en base de datos centralizada, lo que dificulta el análisis histórico cruzado entre sesiones o usuarios.

### 1.3 Tecnologías Implementadas
*   **Core:** React, Vite.
*   **UI:** Chakra UI, React Icons.
*   **Charts:** Apache ECharts, Recharts.
*   **Algoritmos:** Implementaciones custom en JS vanilla dentro del Worker (K-Means, Pearson Correlation, Grid Search iterativo).

### 1.4 Flujos de Usuario Existentes
1.  **Carga de Datos:** Usuario sube CSV -> Parser valida -> Store actualiza.
2.  **Análisis Básico:** Dashboard muestra KPIs instantáneos.
3.  **Análisis Profundo (MAE/MFE):**
    *   Usuario navega a la pestaña.
    *   Worker calcula distribuciones MAE/MFE.
    *   Usuario interactúa con filtros (Grid Search, Clustering).
    *   UI se actualiza asíncronamente vía mensajes del Worker.

---

## 2. Propuesta de Mejoras Basadas en Algoritmos Avanzados

### 2.1 Sistemas de Recomendación Personalizados (Smart Insights)
Implementar un motor de reglas y heurísticas que analice los patrones de MAE/MFE y genere sugerencias en lenguaje natural.

*   **Ejemplo:** "Detectamos que el 85% de tus trades perdedores tocan un MAE de -15 pips antes de tocar SL. Reducir tu SL a 18 pips mejoraría tu Risk/Reward sin afectar el Win Rate significativamente."
*   **Implementación:** Módulo `SmartInsights` en el Worker que ejecute una batería de comprobaciones lógicas sobre los datos procesados.

### 2.2 Optimización mediante Machine Learning (Client-Side)
Integrar librerías de ML ligeras en el navegador (TensorFlow.js o ONNX Runtime) para ir más allá del Grid Search lineal.

*   **Clustering Avanzado:** Migrar de K-Means (sensible a ruido) a **DBSCAN** o **Isolation Forest** para detección de anomalías (trades atípicos que distorsionan la estadística).
*   **Regresión Predictiva:** Entrenar un modelo de regresión lineal simple en tiempo real para predecir el `Profit` esperado dado un `MAE` y `Duration`.

### 2.3 Procesamiento de Lenguaje Natural (NLP)
Permitir consultas simples sobre los datos.
*   **Fase 1 (Regex/Heurística):** "Mostrar trades viernes tarde" -> Filtra automáticamente.
*   **Fase 2 (LLM Local):** Integración con WebLLM para chat con tus datos (experimental, alto consumo de recursos).

### 2.4 Mecanismos de Predicción y Análisis Predictivo
*   **Simulación de Montecarlo Avanzada:** Ya existente, pero mejorar con "Walk-Forward Analysis" (entrenar en pasado, probar en futuro reciente) para validar la robustez de la estrategia.
*   **Probabilidad Bayesiana:** Calcular la probabilidad posterior de que un trade sea ganador dado que ha alcanzado X nivel de MAE.

---

## 3. Innovaciones Tecnológicas a Incorporar

### 3.1 Funcionalidades Disruptivas
*   **"Trade Replay" Visual:** Reproducir la evolución del balance tick a tick (simulado) basado en los datos de cierre/apertura.
*   **Comparativa de Estrategias (A/B Testing):** Permitir cargar dos CSVs y compararlos lado a lado con tests de significancia estadística (T-Test).

### 3.2 Visualización Avanzada
*   **Gráficos 3D Interactivos:** Para superficies de optimización (ya iniciado con Matrix 2D, expandir a 3D con WebGL).
*   **Sankey Diagrams:** Flujo de dinero (Capital Inicial -> Gross Profit / Gross Loss -> Fees -> Net Profit).

### 3.3 Automatización Inteligente
*   **Reportes Automáticos:** Generar un PDF/Markdown descargable con el "Resumen Semanal" y recomendaciones automáticas cada viernes.

---

## 4. Roadmap de Implementación Priorizado

### Fase 1: Cimientos de Inteligencia (Corto Plazo - 1-2 Semanas)
*   [x] **Refactorización de ECharts:** Solucionar conflictos de ejes (Completado).
*   [ ] **Motor de "Smart Insights":** Crear el módulo en el Worker que genere texto de recomendación basado en reglas estadísticas simples (Pareto, Correlaciones).
*   [ ] **Visualización de Insights:** Componente UI tipo "Asistente" en la página MAE/MFE.

### Fase 2: Machine Learning en el Cliente (Medio Plazo - 1 Mes)
*   [ ] **Librería ML:** Integrar una librería ligera de estadística/ML (ej. `simple-statistics` o `ml-matrix`).
*   [ ] **Detección de Anomalías:** Implementar algoritmo para marcar trades "Raros" automáticamente en los scatters.
*   [ ] **Predicción de Probabilidad:** Gráfico de "Probabilidad de Recuperación" (Chance de volver a BE dado un Drawdown actual).

### Fase 3: Ecosistema y Comparativas (Largo Plazo - 2-3 Meses)
*   [ ] **Modo Comparativo A/B:** Arquitectura para soportar múltiples stores de datos simultáneos.
*   [ ] **Generador de Reportes PDF:** Exportación de dashboard a formato imprimible.
*   [ ] **Integración LLM (Opcional):** Chatbot asistente experimental.

---

## 5. Criterios de Evaluación

| Criterio | Impacto UX | Viabilidad Técnica | ROI (Valor/Esfuerzo) |
| :--- | :--- | :--- | :--- |
| **Smart Insights** | ⭐⭐⭐⭐⭐ (Alto) | Alta (JS Puro) | **Muy Alto** |
| **ML Clustering** | ⭐⭐⭐ (Medio) | Media (Librerías externas) | Medio |
| **NLP Chat** | ⭐⭐⭐⭐ (Alto) | Baja (Complejidad/Recursos) | Bajo (por ahora) |
| **Reportes PDF** | ⭐⭐⭐⭐ (Alto) | Alta | Alto |
