import { createContext, useContext } from 'react';

export const LifestyleContext = createContext(null);

export function useLifestyle() {
  const ctx = useContext(LifestyleContext);
  if (!ctx) {
    throw new Error('useLifestyle must be used inside LifestyleProvider');
  }
  return ctx;
}
