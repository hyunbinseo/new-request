import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { env } from 'node:process';
import { describe, test } from 'node:test';
import { PRODUCTION_BASE_URL } from '#bizgo/v1/constants.ts';
import { sandboxOpts } from '#bizgo/v1/sandbox/fetch.ts';
import { captureFetch } from '#lib/testing.ts';
import { getReservation } from './index.ts';

const opts = { apiKey: 'apiKey_stub' };

void describe('message/bizgo/v1/reservation/resvKey/GET', () => {
	void test('builds the URL from the encoded resvKey', async () => {
		const { fetch, requests } = captureFetch();
		await getReservation('key/with?special#chars', { ...opts, fetch });
		const [request] = requests;

		assert.ok(request);
		assert.equal(
			request.url,
			`${PRODUCTION_BASE_URL}/api/comm/v1/reservation/resvKey/key%2Fwith%3Fspecial%23chars`,
		);
	});

	void test('rejects an unknown resvKey in the sandbox', async (t) => {
		const { BIZGO_API_KEY } = env;
		if (!BIZGO_API_KEY) return t.skip();

		const response = await getReservation(randomUUID(), { ...sandboxOpts, apiKey: BIZGO_API_KEY });

		assert.ok(!(response instanceof Error));
		assert.equal(response.ok, false);
		assert.equal(response.body.data?.code, 'A821');
	});
});
