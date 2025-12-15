# Project Overview

This project is a React-based interactive dashboard for analyzing trading results from MetaTrader. It allows users to upload CSV files, visualize key performance indicators (KPIs), and analyze trading strategies. The application is built with Vite, uses Zustand for state management, and Recharts for charting.

# Building and Running

## Prerequisites

- Node.js 18+
- npm 9+

## Installation

1.  Install dependencies:
    ```bash
    npm install
    ```

## Running in Development

1.  Start the development server:
    ```bash
    npm run dev
    ```
2.  Open your browser and navigate to `http://localhost:5173/`.

## Building for Production

1.  Build the application:
    ```bash
    npm run build
    ```
2.  Preview the production build:
    ```bash
    npm run preview
    ```

# Development Conventions

## Linting

The project uses ESLint for code linting. To run the linter, use the following command:

```bash
npm run lint
```

## Code Style

The codebase is written in JavaScript with JSX and follows standard React conventions. It uses functional components and hooks. The Chakra UI library is used for UI components, and the code should adhere to its usage patterns.

## State Management

Global state is managed with Zustand. The main store is defined in `src/store/useStore.js`. The store is persisted to local storage to maintain user preferences across sessions.

## Routing

Routing is handled by `react-router-dom`. The main routes are defined in `src/App.jsx`.

## Data Parsing

CSV parsing is handled by `papaparse` in `src/services/csv.js`. This file also contains the logic for validating the CSV headers and normalizing the data.
