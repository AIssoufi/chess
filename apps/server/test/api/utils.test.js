import { describe, expect, it } from 'vitest';
import {
  errorResponse,
  hasJsonBody,
  isApiPath,
  jsonResponse,
  readJsonObject,
  withApiHeaders,
} from '../../src/api/utils.js';

/**
 * Builds a request with a body and a `Content-Type`.
 *
 * @param {object} params
 * @param {string | null} params.type The `Content-Type`, none when `null`.
 * @param {string} [params.body] The body.
 * @returns {Request} The request.
 */
function buildRequest({ type, body = '' }) {
  const headers = type === null ? {} : { 'Content-Type': type };
  return new Request('https://chess.test/api/me', { method: 'PATCH', headers, body });
}

describe('isApiPath', () => {
  it.each([['/api/'], ['/api/me'], ['/api/auth/sign-in/email']])(
    '%s is a path of the API',
    (path) => {
      expect(isApiPath(path)).toBe(true);
    }
  );

  it.each([['/api'], ['/apidocs'], ['/'], ['/partie/api/'], ['']])('%j is not', (path) => {
    expect(isApiPath(path)).toBe(false);
  });
});

describe('withApiHeaders', () => {
  it('sets the headers of the API over those of the response, and keeps the others', async () => {
    const response = withApiHeaders(
      new Response('{}', {
        status: 302,
        headers: { 'Cache-Control': 'max-age=60', Location: '/', 'Set-Cookie': 'a=1' },
      })
    );

    expect(response.status).toBe(302);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('Location')).toBe('/');
    expect(response.headers.getSetCookie()).toEqual(['a=1']);
    expect(await response.text()).toBe('{}');
  });
});

describe('jsonResponse and errorResponse', () => {
  it('answer with a JSON body, the status and the headers given', async () => {
    const response = jsonResponse({ body: { pseudo: 'Ada' }, status: 200 });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/json');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ pseudo: 'Ada' });
  });

  it('give an error its code and more headers', async () => {
    const response = errorResponse({ code: 'NOT_FOUND', status: 404, headers: { Allow: 'GET' } });

    expect(response.status).toBe(404);
    expect(response.headers.get('Allow')).toBe('GET');
    expect(await response.json()).toEqual({ code: 'NOT_FOUND' });
  });
});

describe('hasJsonBody', () => {
  it.each([['application/json'], ['application/json; charset=utf-8'], [' Application/JSON ']])(
    'recognizes %j',
    (type) => {
      expect(hasJsonBody(buildRequest({ type }))).toBe(true);
    }
  );

  it.each([['text/plain'], ['application/jsonp'], ['multipart/form-data'], [''], [null]])(
    'refuses %j',
    (type) => {
      expect(hasJsonBody(buildRequest({ type }))).toBe(false);
    }
  );
});

describe('readJsonObject', () => {
  it('reads an object', async () => {
    expect(await readJsonObject(buildRequest({ type: null, body: '{"pseudo":"Ada"}' }))).toEqual({
      pseudo: 'Ada',
    });
  });

  it.each([['[1]'], ['"Ada"'], ['42'], ['null'], ['{'], ['']])(
    'gives null for %j',
    async (body) => {
      expect(await readJsonObject(buildRequest({ type: null, body }))).toBeNull();
    }
  );
});
