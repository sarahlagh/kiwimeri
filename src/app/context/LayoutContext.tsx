import { createContext, use } from 'react';

interface LayoutContextSpec {
  openMenu: () => void;
  closeMenu: () => void;
}

const LayoutContext = createContext<LayoutContextSpec | undefined>(undefined);

export const useLayoutContext = () => {
  const context = use(LayoutContext);
  if (context === undefined) {
    throw new Error(
      'useLayoutContext must be used within a LayoutContext provider'
    );
  }
  return context;
};

export default LayoutContext;
