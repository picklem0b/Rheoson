/**
 * Minimal HTTP transport used by the InnerTube client.
 * Wraps fetch with headers, body, timeouts, and typed errors so real network
 * calls and tests share one request contract.
 */
export interface HttpRequest {
  method: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
}

export interface HttpResponse {
  status: number;
  body: string;
}

export interface HttpTransport {
  request(url: string, request: HttpRequest): Promise<HttpResponse>;
}

export class HttpStatusError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
  ) {
    super(`HTTP ${status}`);
    this.name = 'HttpStatusError';
  }
}

export class HttpNetworkError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, cause == null ? undefined : { cause });
    this.name = 'HttpNetworkError';
  }
}

export class RequestTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`);
    this.name = 'RequestTimeoutError';
  }
}

/** Default transport. Converts timeouts to RequestTimeoutError and fetch failures to HttpNetworkError. */
export class FetchHttpTransport implements HttpTransport {
  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async request(url: string, request: HttpRequest): Promise<HttpResponse> {
    const controller = new AbortController();
    const timeoutMs = request.timeoutMs ?? 15_000;
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await this.fetchImpl(url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
        signal: controller.signal,
      });
      const body = await response.text();
      return { status: response.status, body };
    } catch (error) {
      if (controller.signal.aborted) {
        throw new RequestTimeoutError(timeoutMs);
      }
      throw new HttpNetworkError(
        error instanceof Error ? error.message : 'Network request failed',
        error,
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
