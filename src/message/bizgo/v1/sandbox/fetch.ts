import { setTimeout as wait } from 'node:timers/promises';
import { throttle } from 'node:util';
import { is, object, picklist } from 'valibot';
import { SANDBOX_BASE_URL } from '#bizgo/v1/constants.ts';

// 기본 Rate Limit은 현재 기준 발송 API는 `200 TPS`,
// 그 외 관리·조회·리포트 등 비발송 API는 `5 TPS`로 적용됩니다.
// See https://developers.bizgo.io/api-sdk/api-reference#rate-limit
// Per process, so the `test` script runs test files one at a time (`--test-concurrency=1`).
const throttledFetch = throttle(fetch, 4, 1000, { strict: true });

// Retried with backoff (1s, 2s, 4s, 8s).
const createSandboxFetch = (codes: [string, ...string[]]): typeof fetch => {
	const RetryableSchema = object({ data: object({ code: picklist(codes) }) });

	return async (input, init) => {
		for (let attempt = 0; ; attempt++) {
			const response = await throttledFetch(input instanceof Request ? input.clone() : input, init);

			const body: unknown = await response
				.clone()
				.json()
				.catch(() => undefined);

			if (!is(RetryableSchema, body) || attempt === 4) return response;

			await wait(1000 * 2 ** attempt);
		}
	};
};

// The API key is shared with production, so `baseURL` must never be omitted.
// `A020`: rate limited, in case another client shares the API key.
export const sandboxOpts = {
	baseURL: SANDBOX_BASE_URL,
	fetch: createSandboxFetch(['A020']),
};

// `A821`: not found, since a new reservation takes a few seconds to be readable.
// Only for tests that create one, so others can assert `A821` without the backoff.
export const sandboxOptsForNewReservation = {
	baseURL: SANDBOX_BASE_URL,
	fetch: createSandboxFetch(['A020', 'A821']),
};
