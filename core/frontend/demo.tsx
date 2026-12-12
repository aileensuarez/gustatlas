import { createContext, useContext, type ReactNode } from 'react';

// True when the server runs with IS_DEMO=true: pages keep what a visitor adds in the browser tab instead of the database.
const Demo = createContext(false);
export const DemoProvider = ({ demo, children }: { demo: boolean; children: ReactNode }) => <Demo.Provider value={demo}>{children}</Demo.Provider>;
export const useDemo = () => useContext(Demo);
