/*
 * ErrorState: traduce un error del cliente al aviso que ve el usuario.
 */

import { useRouter } from '@tanstack/react-router';
import { Alert, Button, Stack } from '@ai27-tech/ui';
import { isApiError } from '@/lib/api/errors';

function BotonIniciarSesion() {
  const router = useRouter();
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() =>
        void router.navigate({
          to: '/login',
          search: { redirect: router.state.location.href },
        })
      }
    >
      Iniciar sesión
    </Button>
  );
}

export function ErrorState({
  error,
  onRetry,
}: {
  readonly error: unknown;
  readonly onRetry?: () => void;
}) {
  const degradado = isApiError(error) && error.esDegradacion;
  const noAutorizado = isApiError(error) && error.kind === 'noAutorizado';
  // Solo con 401: la sesión ya no sirve. Con 403 la sesión sigue vigente y un login nuevo
  // sobrescribiría los tokens sin cerrarla.
  const sesionInvalida = isApiError(error) && error.status === 401;
  const noEncontrado = isApiError(error) && error.kind === 'noEncontrado';

  const deAcceso = noAutorizado || sesionInvalida;
  const title = degradado
    ? 'No podemos mostrar esto ahora mismo'
    : deAcceso
      ? 'Tu sesión no permite ver esto'
      : noEncontrado
        ? 'No encontramos lo que buscas'
        : 'Algo se rompió';

  const detail = degradado
    ? 'Un servicio del que dependemos no está respondiendo. No es que el dato no exista: es que no lo tenemos en este momento.'
    : deAcceso
      ? sesionInvalida
        ? 'Vuelve a iniciar sesión. Si el problema sigue, tu acceso pudo haber cambiado.'
        : 'Tu cuenta no tiene acceso a este contenido. Si crees que es un error, avisa al equipo de AI27.'
      : noEncontrado
        ? 'Revisa el enlace o vuelve a tu lista de viajes.'
        : 'Se registró el fallo. Puedes reintentar.';

  return (
    <Alert variant={degradado ? 'warning' : 'danger'} title={title}>
      <Stack gap={3} align="start">
        <span>{detail}</span>
        {onRetry !== undefined && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Reintentar
          </Button>
        )}
        {sesionInvalida && <BotonIniciarSesion />}
      </Stack>
    </Alert>
  );
}
