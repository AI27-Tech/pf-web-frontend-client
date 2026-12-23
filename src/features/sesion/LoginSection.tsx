/*
 * LoginSection. La `*Section` del dominio `sesion`.
 *
 * Es Client por necesidad —es un formulario— y esa es la regla: la interactividad
 * baja hasta donde de verdad hace falta. Las Sections que solo muestran datos no
 * gestionan estado ni traen datos; esta lo hace porque un login es, literalmente,
 * un comando con estado de envio.
 */

import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { ArrowRight, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useSession } from '@/context/SessionContext';
import { Alert, Button, Checkbox, Form, FormField, Input } from '@ai27-tech/ui';
import { isApiError } from '@/lib/api/errors';

/** Errores por campo, mostrados bajo cada control. Solo correo y contraseña se validan. */
interface ErroresCampo {
  readonly usuario?: string | undefined;
  readonly password?: string | undefined;
}

interface LoginSectionProps {
  /** Adonde volver tras autenticarse. Lo lee la RUTA y lo pasa por props. */
  readonly redirectTo?: string | undefined;
}

export function LoginSection({ redirectTo }: LoginSectionProps) {
  const { login } = useSession();
  const navigate = useNavigate();

  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [segundoFactor, setSegundoFactor] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [erroresCampo, setErroresCampo] = useState<ErroresCampo>({});
  const usuarioRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Estado puramente de UI: no viaja a `login()` ni afecta la autenticacion.
  const [rememberMe, setRememberMe] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    const errores: ErroresCampo = {
      ...(usuario.trim() === '' ? { usuario: 'Escribe tu correo' } : {}),
      ...(password.trim() === '' ? { password: 'Escribe tu contraseña' } : {}),
    };
    setErroresCampo(errores);
    if (errores.usuario !== undefined) {
      usuarioRef.current?.focus();
      return;
    }
    if (errores.password !== undefined) {
      passwordRef.current?.focus();
      return;
    }

    setPending(true);

    try {
      /*
       * Paso unico. El contrato de sesion (`CredencialesEntrada`) recibe `usuario`,
       * `contrasena` y `segundo_factor` opcional (TOTP, `tracer.20`). El portal NO
       * construye un tramo propio de OTP: el reto es del IdP (Keycloak), que lo
       * valida; `bff`/`identidad` solo lo transportan (DEC-031/ADR 13, DEC-071). Por
       * eso el codigo viaja JUNTO a las credenciales en un solo `POST /sesion` y la
       * ruta `/two-factor` separada se retira.
       *
       * Se envia `segundo_factor` solo cuando el usuario escribio algo; vacio se omite
       * para no forzar la forma del cuerpo (el contrato lo declara opcional/nullable).
       */
      const codigo = segundoFactor.trim();
      await login({
        usuario,
        contrasena: password,
        ...(codigo.length > 0 ? { segundo_factor: codigo } : {}),
      });

      await navigate({ to: redirectTo ?? '/' });
    } catch (cause) {
      /*
       * Un login fallido no distingue "usuario no existe" de "password incorrecta" ni
       * de "segundo factor invalido o vencido": todas son el mismo 401 uniforme del
       * lado de `identidad` (DEC-094), y distinguirlas seria un oraculo de enumeracion
       * de cuentas. El mensaje es, a proposito, identico exista o no el usuario.
       *
       * Lo que SI se distingue son las causas que no son del usuario, porque decirle
       * "credenciales incorrectas" cuando el servicio no responde —o cuando el IdP no
       * esta disponible— es la misma clase de mentira que el diseno persigue en la
       * ruta de datos: presentar un fallo nuestro como un fallo suyo.
       */
      if (isApiError(cause) && cause.esDegradacion) {
        setError(
          'El servicio de identidad no está disponible en este momento. Intenta de nuevo en unos minutos.',
        );
      } else if (isApiError(cause) && cause.kind === 'noEncontrado') {
        setError('No encontramos el servicio de sesión. Revisa la configuración del entorno.');
      } else if (isApiError(cause) && cause.kind === 'noAutorizado') {
        setError('Usuario, contraseña o código de verificación incorrectos.');
      } else {
        setError('No pudimos completar el acceso. Inténtalo de nuevo.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Form onSubmit={(event) => void onSubmit(event)} noValidate>
      <FormField label="Correo electrónico empresarial" error={erroresCampo.usuario}>
        <Input
          inputRef={usuarioRef}
          type="text"
          autoComplete="username"
          placeholder="nombre@empresa.com"
          startAdornment={<Mail aria-hidden="true" className="size-4" />}
          value={usuario}
          onChange={(event) => {
            setUsuario(event.target.value);
            setErroresCampo((prev) => ({ ...prev, usuario: undefined }));
          }}
          required
        />
      </FormField>

      <FormField label="Contraseña" error={erroresCampo.password}>
        <Input
          inputRef={passwordRef}
          type="password"
          passwordToggle
          autoComplete="current-password"
          startAdornment={<Lock aria-hidden="true" className="size-4" />}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErroresCampo((prev) => ({ ...prev, password: undefined }));
          }}
          required
        />
      </FormField>

      {/*
       * Segundo factor (TOTP). La politica de MFA es del IdP,
       * no del portal; por eso el campo no es `required` en el cliente.
       */}
      <FormField label="Código de verificación">
        <Input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="123456"
          startAdornment={<KeyRound aria-hidden="true" className="size-4" />}
          value={segundoFactor}
          onChange={(event) => setSegundoFactor(event.target.value)}
        />
      </FormField>

      <div className="flex items-center justify-between text-sm">
        <Checkbox
          label="Recordarme"
          checked={rememberMe}
          onChange={(event) => setRememberMe(event.target.checked)}
        />

        {/*
         * Enlace inerte: el diseno lo pide, pero no hay flujo de recuperacion de
         * contrasena implementado. `href="#"` evita un <a> sin destino real
         * mientras no exista la ruta.
         */}
        <a href="#" className="text-primary-container font-medium hover:underline">
          ¿Olvidaste tu contraseña?
        </a>
      </div>

      {error !== null && <Alert variant="danger">{error}</Alert>}

      <Button
        type="submit"
        loading={pending}
        fullWidth
        endIcon={!pending ? <ArrowRight aria-hidden="true" className="size-4" /> : undefined}
      >
        {pending ? 'Entrando' : 'Iniciar sesión'}
      </Button>

      {/* Nota de confianza del diseno. */}
      <p className="text-on-surface-variant flex items-center gap-1.5 text-xs">
        <ShieldCheck aria-hidden="true" className="size-3.5" />
        Tu conexión es segura y está protegida por los protocolos de seguridad de AI27.
      </p>
    </Form>
  );
}
