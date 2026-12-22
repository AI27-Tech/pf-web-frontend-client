/*
 * Custodia de la sesión.
 *
 * La sesión completa (sesionId, accessToken, expiraEn y refreshToken) vive
 * únicamente en memoria: no se persiste en localStorage ni en sessionStorage.
 * Recargar la página o abrir otra pestaña pide iniciar sesión de nuevo. Es la
 * política que DEC-102 fijó para el refreshToken, extendida a toda la sesión
 * (DEC-162). La cookie HttpOnly sigue como evolución futura y exige cambiar el
 * contrato.
 */

export interface SessionTokens {
  readonly sesionId: string;
  readonly accessToken: string;
  readonly expiraEn: string;
  readonly refreshToken?: string;
}

export interface TokenStore {
  getAccessToken(): string | null;
  getRefreshToken(): string | null;
  getSession(): SessionTokens | null;
  set(session: SessionTokens): void;
  clear(): void;
  msHastaExpiracion(now?: number): number | null;
  subscribe(listener: () => void): () => void;
}

/**
 * Clave con la que versiones anteriores persistían la sesión. Ya no se escribe
 * ni se lee; solo se borra para no dejar un token vivo en navegadores que la
 * conservan.
 */
const CLAVE_PERSISTIDA_ANTERIOR = 'ai27.sesion';

let sesionEnMemoria: SessionTokens | null = null;

function borrarPersistidaAnterior(): void {
  try {
    globalThis.localStorage?.removeItem(CLAVE_PERSISTIDA_ANTERIOR);
  } catch {
    // Sin acceso al almacenamiento (modo privado o política del navegador): no hay nada que borrar.
  }
}

borrarPersistidaAnterior();

function createBrowserTokenStore(): TokenStore {
  const listeners = new Set<() => void>();
  const notify: () => void = () => listeners.forEach((listener) => listener());

  return {
    getAccessToken: () => sesionEnMemoria?.accessToken ?? null,
    getRefreshToken: () => sesionEnMemoria?.refreshToken ?? null,
    getSession: () => sesionEnMemoria,

    set: (session) => {
      sesionEnMemoria = session;
      notify();
    },

    clear: () => {
      sesionEnMemoria = null;
      borrarPersistidaAnterior();
      notify();
    },

    msHastaExpiracion: (now = Date.now()) => {
      if (sesionEnMemoria === null) return null;
      return new Date(sesionEnMemoria.expiraEn).getTime() - now;
    },

    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const tokenStore: TokenStore = createBrowserTokenStore();
