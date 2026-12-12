const DEFAULT_TIMEOUT = 60000;

export class NetworkError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'NetworkError';
    this.status = status;
  }
}

export async function jsonRequest<T>(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
    signal?: AbortSignal;
    timeout?: number;
  } = {},
): Promise<T> {
  const { method = 'GET', headers = {}, body, timeout = DEFAULT_TIMEOUT } = options;

  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (options.signal?.aborted) cancel();
  options.signal?.addEventListener('abort', cancel);
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      throw new NetworkError(
        `HTTP ${response.status}: ${errorBody || response.statusText}`,
        response.status,
      );
    }

    return (await response.json()) as T;
  } finally {
    options.signal?.removeEventListener('abort', cancel);
    clearTimeout(timeoutId);
  }
}

export async function multipartUpload(
  url: string,
  formData: FormData,
  headers: Record<string, string> = {},
  timeout: number = DEFAULT_TIMEOUT,
): Promise<ArrayBuffer> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      throw new NetworkError(`Upload failed: HTTP ${response.status}: ${errorBody}`, response.status);
    }

    return await response.arrayBuffer();
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function dataRequest(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    timeout?: number;
  } = {},
): Promise<ArrayBuffer> {
  const { method = 'POST', headers = {}, body, timeout = DEFAULT_TIMEOUT } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      method,
      headers,
      body,
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      throw new NetworkError(`HTTP ${response.status}: ${errorBody}`, response.status);
    }

    return await response.arrayBuffer();
  } finally {
    clearTimeout(timeoutId);
  }
}
