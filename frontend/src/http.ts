
const baseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const contract = import.meta.env.VITE_API_CONTRACT || 'auto';

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly missingRoute = false) {
    super(message);
    this.name = 'ApiError';
  }
}

let token: string | null = null;
export const sessionExpiredEvent = 'soreon:session-expired';

export function setApiToken(value: string | null) {
  token = value;
}

async function request<T>(route: string, params: Record<string, string> | undefined, method: string, body?: object): Promise<T> {
  const path = '/api' + route;
  const query = params ? '?' + new URLSearchParams(params) : '';
  const headers = new Headers({ Accept: 'application/json' });
  const sentToken = route === '/auth/login' ? null : token;
  if (sentToken) headers.set('Authorization', 'Bearer ' + sentToken);
  if (body) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(baseUrl + path + query, { method, headers, body: body && JSON.stringify(body) });
  } catch {
    throw new ApiError('Não foi possível conectar à API. Verifique o endereço e se o backend Java está disponível.', 0);
  }
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const message = typeof error?.message === 'string' ? error.message : '';
    // O erro de domínio Java contém { message }. O 404 sem mapeamento do Spring contém path/status,
    // ou um Problem Detail explícito, e não deve ser confundido com resultado ausente.
    const missingRoute = response.status === 404 && (
      /^No (static resource|endpoint) /i.test(error?.detail ?? message)
      || (!message && error?.status === 404 && error?.path === path)
    );
    if (response.status === 401 && sentToken && sentToken === token) {
      console.error('[Sessão encerrada]', {
        endpoint: path,
        status: response.status,
        mensagem: message
      });

      window.dispatchEvent(new Event(sessionExpiredEvent));
    }
    if (missingRoute) throw new ApiError('Rota indisponível nesta versão da API (' + path + ').', 404, true);
    const fallback = response.status === 401 ? 'Sessão inválida ou credenciais incorretas.'
      : response.status === 403 ? 'Seu perfil não tem acesso a esta operação.'
      : 'Falha na API (HTTP ' + response.status + ', ' + path + ').';
    throw new ApiError(message || fallback, response.status);
  }

  if (!/[/+]json(?:;|$)/i.test(response.headers.get('content-type') ?? '')) {
    throw new ApiError('A API respondeu em um formato inesperado (' + path + ').', response.status);
  }
  return response.json().catch(() => {
    throw new ApiError('A API retornou um JSON inválido (' + path + ').', response.status);
  });
}

export const get = <T>(path: string, params?: Record<string, string>) => request<T>(path, params, 'GET');

export const send = <T>(method: 'POST' | 'PATCH', path: string, body?: object) =>
  request<T>(path, undefined, method, body);

export const sendWithParams = <T>(
    method: 'POST' | 'PATCH',
    path: string,
    params: Record<string, string>,
    body?: object,
) => request<T>(path, params, method, body);

export async function cookbookGet<T>(
  preferred: string, params: Record<string, string>, developPath: string, developParams = params,
): Promise<T> {
  if (contract === 'develop') return get<T>(developPath, developParams);
  try {
    return await get<T>(preferred, params);
  } catch (error) {
    if (contract !== 'auto' || !(error instanceof ApiError) || !error.missingRoute) throw error;
    return get<T>(developPath, developParams);
  }
}

export function apiMessage(error: unknown) {
  return error instanceof Error ? error.message : 'A operação não pôde ser concluída.';
}
