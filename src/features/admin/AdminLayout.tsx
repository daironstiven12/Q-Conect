import type { ReactNode } from 'react';
import { PanelLayout } from '../../components/layout/PanelLayout';
import { linksForUser } from '../../config/navigationRoles';
import { useAuth } from '../auth/AuthProvider';

export function AdminLayout({titulo,children}:{titulo:string;children:ReactNode}){ const {user}=useAuth(); const enlaces=linksForUser(user).filter((l)=>l.to.startsWith('/admin/gestion-conectividad')); return <PanelLayout titulo={titulo} enlaces={enlaces}>{children}</PanelLayout>; }
