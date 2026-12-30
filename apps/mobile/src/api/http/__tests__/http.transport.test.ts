import {
  FetchHttpTransport,
  HttpNetworkError,
  HttpStatusError,
  RequestTimeoutError,
} from '../http.transport';

describe('http.transport', () => {
  it('returns status and body from fetch', async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const fakeFetch = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return { status: 200, text: async () => '{"ok":true}' };
    }) as unknown as typeof fetch;
    const transport = new FetchHttpTransport(fakeFetch);
    const response = await transport.request('https://example.com/api', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: '{"a":1}',
      timeoutMs: 1000,
    });
    expect(response).toEqual({ status: 200, body: '{"ok":true}' });
    expect(calls[0]?.url).toBe('https://example.com/api');
    expect(calls[0]?.init?.method).toBe('POST');
    expect(calls[0]?.init?.headers).toEqual({ Accept: 'application/json' });
    expect(calls[0]?.init?.body).toBe('{"a":1}');
    expect(calls[0]?.init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('wraps fetch failures in HttpNetworkError', async () => {
    const fakeFetch = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    const transport = new FetchHttpTransport(fakeFetch);
    await expect(transport.request('https://example.com', { method: 'GET' })).rejects.toMatchObject({
      name: 'HttpNetworkError',
      message: 'offline',
    });
  });

  it('uses a fallback message for non-Error failures', async () => {
    const fakeFetch = (async () => {
      throw 'broken';
    }) as unknown as typeof fetch;
    const transport = new FetchHttpTransport(fakeFetch);
    await expect(transport.request('https://example.com', { method: 'GET' })).rejects.toMatchObject({
      name: 'HttpNetworkError',
      message: 'Network request failed',
    });
  });

  it('aborts slow requests with RequestTimeoutError', async () => {
    const fakeFetch = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      })) as unknown as typeof fetch;
    const transport = new FetchHttpTransport(fakeFetch);
    await expect(
      transport.request('https://example.com/slow', { method: 'GET', timeoutMs: 5 }),
    ).rejects.toBeInstanceOf(RequestTimeoutError);
  });

  it('exposes error metadata', () => {
    const statusError = new HttpStatusError(404, 'missing');
    expect(statusError.name).toBe('HttpStatusError');
    expect(statusError.status).toBe(404);
    expect(statusError.body).toBe('missing');
    expect(statusError.message).toBe('HTTP 404');
    expect(new RequestTimeoutError(2500).message).toBe('Request timed out after 2500ms');
    const cause = new Error('root');
    expect(new HttpNetworkError('failed', cause).cause).toBe(cause);
  });
});
