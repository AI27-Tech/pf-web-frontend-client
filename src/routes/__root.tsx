import { Link, Outlet, createRootRoute } from '@tanstack/react-router';
import { EmptyState } from '@ai27-tech/ui';
import { FileQuestion } from 'lucide-react';
import { GuardaCaptura } from '@/app/shell/GuardaCaptura';
import { PageProgress } from '@/app/shell/PageProgress';
import { ScreenAccessibility } from '@/app/shell/ScreenAccessibility';
import { ErrorState } from '@/components/ui/ErrorState';

export const Route = createRootRoute({
  component: () => (
    <>
      <ScreenAccessibility />
      <PageProgress />
      <GuardaCaptura />
      <Outlet />
    </>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-2xl p-6">
      <ErrorState error={error} />
    </div>
  ),
  notFoundComponent: () => (
    <main id="contenido" className="mx-auto max-w-2xl p-6">
      <EmptyState
        icon={<FileQuestion />}
        title="Esta página no existe"
        description="Revisa el enlace o vuelve a tu historial de viajes."
        action={
          <Link to="/viajes" className="text-primary font-semibold hover:underline">
            Ir al historial
          </Link>
        }
      />
    </main>
  ),
});
