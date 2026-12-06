import { Data } from 'effect';

export class RequestRejected extends Data.TaggedError('RequestRejected')<{
  readonly status: 400 | 403 | 404 | 405 | 413 | 415;
  readonly message: string;
}> {}

export class TurnLimitReached extends Data.TaggedError('TurnLimitReached')<{
  readonly message: string;
}> {}

export class ServiceUnavailable extends Data.TaggedError('ServiceUnavailable')<{
  readonly message: string;
}> {}

export type TurnError = RequestRejected | TurnLimitReached | ServiceUnavailable;

export function errorResponse(error: TurnError): Response {
  switch (error._tag) {
    case 'RequestRejected':
      return json({ error: error.message }, error.status);
    case 'TurnLimitReached':
      return json({ error: error.message }, 429);
    case 'ServiceUnavailable':
      return json({ error: error.message }, 503);
  }
}

export function json(data: { text: string } | { error: string }, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });
}
