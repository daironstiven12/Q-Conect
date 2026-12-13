import type { ReactNode } from 'react';
import { BrowserRouter } from 'react-router';
import { AuthProvider } from '../../features/auth/AuthProvider';

/**
 * Composition root for app-wide providers.
 * Remote-data providers (e.g. TanStack Query) are added when APIs are integrated.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return <BrowserRouter><AuthProvider>{children}</AuthProvider></BrowserRouter>;
}
