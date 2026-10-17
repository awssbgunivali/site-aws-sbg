import { createContext, useContext } from 'react';

export interface GridMetrics {
  cols: number;
  cell: number;
}

export const GridContext = createContext<GridMetrics>({ cols: 8, cell: 48 });

export const useGrid = () => useContext(GridContext);
