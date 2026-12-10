import assert from 'node:assert/strict';
import { env } from 'node:process';
import { describe, test } from 'node:test';
import { sandboxOpts } from '#bizgo/v1/sandbox/fetch.ts';
import { toResvSendTime } from '#bizgo/v1/sandbox/time.ts';
import { captureFetch } from '#lib/testing.ts';
import { getReservations, type Query } from './index.ts';

const opts = { apiKey: 'apiKey_stub' };

void describe('message/bizgo/v1/reservation/list/GET', () => {
	void test('sets the query params when provided', async () => {
		const input: Query = {
			resvSendTime: '2026-05-01 10:00:00',
			paymentCode: 'SMS07',
			lastSeq: 100,
			limit: 50,
		};

		const expected = {
			resvSendTime: '2026-05-01 10:00:00',
			paymentCode: 'SMS07',
			lastSeq: '100',
			limit: '50',
		};

		const { fetch, requests } = captureFetch();
		await getReservations(input, { ...opts, fetch });
		const [request] = requests;

		assert.ok(request);

		const url = new URL(request.url);

		assert.deepEqual(Object.fromEntries(url.searchParams), expected);
	});

	void test('omits the optional query params when undefined', async () => {
		const input: Query = { resvSendTime: '2026-05-01 10:00:00' };
		const expected = { resvSendTime: '2026-05-01 10:00:00' };

		const { fetch, requests } = captureFetch();
		await getReservations(input, { ...opts, fetch });
		const [request] = requests;

		assert.ok(request);

		const url = new URL(request.url);

		assert.deepEqual(Object.fromEntries(url.searchParams), expected);
	});

	void test('rejects a limit over 1000', async (t) => {
		const { BIZGO_API_KEY } = env;
		if (!BIZGO_API_KEY) return t.skip();

		const opts = { ...sandboxOpts, apiKey: BIZGO_API_KEY };

		const response = await getReservations({ resvSendTime: toResvSendTime(0), limit: 1001 }, opts);

		assert.ok(!(response instanceof Error));
		assert.equal(response.ok, false);
		assert.equal(response.body.data?.code, 'A213');
	});
});
