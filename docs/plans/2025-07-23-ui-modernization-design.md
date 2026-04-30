# UI Modernization Design - Metatrader Analyzer

## 1. Concept & Vision

Metatrader Analyzer evoluciona hacia una interfaz premium de análisis cuantitativo que combina la precisión de datos financieros con una experiencia visual sofisticada. El nuevo diseño utiliza **Glassmorphism** con profundidad visual, transiciones fluidas de Framer Motion, y un sistema responsivo que funciona perfectamente desde móviles hasta monitores ultra-wide.

La sensación es de **herramienta profesional** con la elegancia de apps fintech modernas como Robinhood Pro o Bloomberg Terminal reimaginado con un toque más accesible.

---

## 2. Design Language

### Color Palette

```css
/* Base */
--bg-primary: #09090f;        /* Fondo principal oscuro */
--bg-secondary: #0f0f18;      /* Panels y cards */
--bg-tertiary: #16161f;       /* Elementos elevados */
--surface-glass: rgba(255, 255, 255, 0.03);
--surface-glass-hover: rgba(255, 255, 255, 0.06);

/* Border */
--border-subtle: rgba(255, 255, 255, 0.06);
--border-default: rgba(255, 255, 255, 0.1);
--border-hover: rgba(255, 255, 255, 0.15);

/* Text */
--text-primary: #f4f4f5;       /* Títulos y valores */
--text-secondary: #a1a1aa;    /* Labels */
--text-muted: #52525b;        /* Placeholders */

/* Accent - Indigo/Violet gradient */
--accent-primary: #6366f1;
--accent-secondary: #8b5cf6;
--accent-gradient: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%);
--accent-glow: rgba(99, 102, 241, 0.4);

/* Status */
--positive: #10b981;
--positive-bg: rgba(16, 185, 129, 0.12);
--negative: #ef4444;
--negative-bg: rgba(239, 68, 68, 0.12);
--warning: #f59e0b;
--warning-bg: rgba(245, 158, 11, 0.12);

/* Shadows */
--shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
--shadow-md: 0 4px 12px rgba(0, 0, 0, 0.4);
--shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.5);
--shadow-glow: 0 0 40px rgba(99, 102, 241, 0.15);
```

### Typography

- **Font**: Inter (variable weight 300-700)
- **Headings**: 600 weight, tracking -0.02em
- **Body**: 400 weight, tracking 0
- **Mono (numbers)**: JetBrains Mono para valores numéricos

### Spatial System

- **Base unit**: 4px
- **Spacing scale**: 4, 8, 12, 16, 24, 32, 48, 64
- **Border radius**: sm=6px, md=10px, lg=16px, xl=24px
- **Card padding**: 20px desktop, 16px mobile

### Motion Philosophy

- **Entrance**: fade + slide up (opacity 0→1, y: 8→0), 300ms ease-out
- **Exit**: fade out, 200ms ease-in
- **Hover**: scale 1.01, shadow elevation, 150ms
- **Page transitions**: shared layout animations con Framer Motion
- **Stagger**: 50ms entre elementos hermanos

---

## 3. Layout & Structure

### Sidebar (240px → 72px collapsed)

```
┌──────────────────────────────────────────────────────────────┐
│ ┌──────┐                                                     │
│ │ Logo │  ← Glass icon con glow en hover                     │
│ └──────┘                                                     │
│                                                              │
│ ┌──────────────────────────────────────────────────────────┐ │
│ │ Dashboard        ← Icon + label, glass background       │ │
│ │ Resumen          ← Indigo accent cuando activo          │ │
│ │ ...              ← Animación de entrada stagger          │ │
│ └──────────────────────────────────────────────────────────┘ │
│                                                              │
│ ▼ Gráficos                                                   │
│   ├─ Equity                                                  │
│   ├─ Drawdown                                                │
│   └─ ...                        ← Submenu con slide-down    │
│                                                              │
│ Trades (42)  ← Badge con glass effect                        │
└──────────────────────────────────────────────────────────────┘
```

### Main Content Area

- **Header bar**: 64px altura, blur backdrop, sticky
- **Content grid**: Responsive breakpoints
  - Mobile: 1 columna
  - Tablet (< 1024px): 2 columnas
  - Desktop (≥ 1024px): 3-4 columnas para KPI cards
- **Card grid gap**: 24px desktop, 16px mobile

### Responsive Behavior

- **Sidebar**: Collapsible a icon-only (72px) en tablet, drawer en móvil
- **Cards**: Stack vertical en móvil con 100% width
- **Charts**: Full-width, altura responsive (300px desktop, 200px móvil)
- **Tables**: Horizontal scroll con sticky first column

---

## 4. Components

### GlassCard

```jsx
<GlassCard
  variant="default" | "elevated" | "interactive"
  glow="accent" | "positive" | "negative" | null
  padding="sm" | "md" | "lg"
>
  {children}
</GlassCard>
```

**Estados**:
- Default: bg con glass effect, border sutil
- Hover (interactive): scale 1.01, border brighter, shadow elevation
- Active: border accent, inner glow
- Loading: Skeleton con shimmer animation

### NavItem

- Default: text-secondary, bg transparent
- Hover: text-primary, bg glass-hover
- Active: bg glass con accent border-left (3px), text-primary
- Con submenu: chevron rotatable con spring animation

### Button Variants

- **Primary**: Gradient accent background, white text
- **Secondary**: Border glass, text-secondary
- **Ghost**: Transparent, text-secondary
- **Danger**: Red gradient

### Metric Display

```
┌─────────────────────────────────────┐
│  Balance                  ↑ +12.4% │
│  $24,521.00                       │
│  ━━━━━━━━━━━━━━━━━━━━━━  sparkline │
└─────────────────────────────────────┘
```

### Input Fields

- Dark glass background
- Focus: accent border glow
- Error: red border + shake animation
- With icon: icon dentro del field, posición izquierda

---

## 5. Animation Specifications

### Page Transitions

```jsx
// Layout wrapper con AnimatePresence
<AnimatePresence mode="wait">
  <motion.div
    key={location.pathname}
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.25, ease: "easeOut" }}
  />
</AnimatePresence>
```

### Card Entrance (stagger)

```jsx
const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
}

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 }
}
```

### Micro-interactions

- **Button press**: scale 0.98 en mousedown
- **Card hover**: y: -2, shadow-lg, 150ms
- **Number change**: Contador animado con Framer Motion
- **Chart load**: Draw animation de izquierda a derecha

---

## 6. Implementation Priorities

### Phase 1: Foundation
1. Actualizar variables CSS y tokens de diseño
2. Crear componente GlassCard
3. Nuevo Sidebar con glassmorphism y animaciones

### Phase 2: Core Components
4. Actualizar Button y Input components
5. Métricas/KPIs con animaciones de entrada
6. Animaciones de página con AnimatePresence

### Phase 3: Polish
7. Micro-interacciones globales
8. Mejorar responsividad del layout
9. Skeleton loaders para estados de carga

---

## 7. Technical Approach

### Dependencies a agregar (opcional)
- `framer-motion` (ya está, asegurar v11+)
- `@fontsource/inter` + `@fontsource/jetbrains-mono`

### Arquitectura de componentes

```
components/
├── ui/
│   ├── GlassCard.jsx      ← Nuevo
│   ├── Button.jsx         ← Actualizar
│   ├── Input.jsx          ← Actualizar
│   └── Skeleton.jsx       ← Nuevo
├── layout/
│   ├── Sidebar.jsx        ← Reescribir
│   ├── Layout.jsx         ← Agregar page transitions
│   └── PageTransition.jsx ← Nuevo wrapper
└── ...
```

### Performance Considerations

- Usar `will-change` solo para animaciones activas
- Lazy load de componentes pesados (charts) con `React.lazy`
- `useMemo` para estilos computados
- Evitar animaciones en preferencias `prefers-reduced-motion`