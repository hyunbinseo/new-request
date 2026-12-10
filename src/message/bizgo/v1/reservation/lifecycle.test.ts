import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { env } from 'node:process';
import { describe, test } from 'node:test';
import { 국내_수신번호, 카카오톡_알림톡_메시지 } from '#bizgo/v1/sandbox/constants.ts';
import { sandboxOptsForNewReservation } from '#bizgo/v1/sandbox/fetch.ts';
import { KST_OFFSET, toResvSendTime } from '#bizgo/v1/sandbox/time.ts';
import type { MessageFlowDestination } from '#bizgo/v1/types.ts';
import { getReservations, type Query } from './list/GET/index.ts';
import { createReservation } from './POST/index.ts';
import { cancelReservation } from './resvKey/cancel/POST/index.ts';
import {
	getReservationDestinations,
	type Query as DestinationsQuery,
} from './resvKey/destinations/GET/index.ts';
import { deleteReservationDestination } from './resvKey/destinations/msgKey/DELETE/index.ts';
import { addReservationDestinations } from './resvKey/destinations/POST/index.ts';
import { getReservation } from './resvKey/GET/index.ts';
import { updateReservation } from './resvKey/PUT/index.ts';
import { resumeReservation } from './resvKey/resume/POST/index.ts';
import { stopReservation } from './resvKey/stop/POST/index.ts';

void describe('message/bizgo/v1/reservation', () => {
	void test('creates, edits, and cancels a reservation in the sandbox', async (t) => {
		const { BIZGO_API_KEY } = env;
		if (!BIZGO_API_KEY) return t.skip();

		const opts = { ...sandboxOptsForNewReservation, apiKey: BIZGO_API_KEY };

		const destination = {
			to: 국내_수신번호,
			replaceWords: { name: '홍길동' },
			ref: 'dest-ref',
			fallbackFlag: 'N',
		} satisfies MessageFlowDestination;

		// Sent as UTC to check that it is read as KST.
		const intended = Date.now() + 10 * 60 * 60 * 1000;
		const utc = new Date(intended).toISOString().slice(0, 19).replace('T', ' ');

		const created = await createReservation(
			{
				destinations: [destination],
				messageFlow: [카카오톡_알림톡_메시지],
				resvSendTime: utc,
				resvName: '알림톡 예약 발송',
				ref: `mt-resv-${Date.now()}-${randomBytes(4).toString('hex')}`,
			},
			opts,
		);

		assert.ok(!(created instanceof Error));
		assert.equal(created.ok, true);
		assert.ok('resvKey' in created.body.data);
		assert.equal(created.body.data.data.destinations[0]?.ref, 'dest-ref');

		const { resvKey } = created.body.data;

		// Cancel even if a later step fails, so it doesn't linger in the sandbox.
		let cancelled = false;
		t.after(async () => {
			if (cancelled) return;

			const response = await cancelReservation(resvKey, opts);

			assert.ok(!(response instanceof Error));
			assert.equal(response.ok, true);
		});

		await t.test('GET resvKey', async () => {
			const response = await getReservation(resvKey, opts);

			assert.ok(!(response instanceof Error));
			assert.equal(response.ok, true);
			assert.ok('data' in response.body.data);

			const { data } = response.body.data;

			assert.equal(data.resvKey, resvKey);

			for (const value of [data.resvSendTime, data.updateDate, data.regDate])
				assert.match(value, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+09:00$/);

			assert.equal(Date.parse(data.resvSendTime), Math.floor(intended / 1000) * 1000 - KST_OFFSET);
		});

		await t.test('GET destinations', async (t) => {
			await t.test('echoes the sent destination as destData', async () => {
				const response = await getReservationDestinations(resvKey, {}, opts);

				assert.ok(!(response instanceof Error));
				assert.equal(response.ok, true);
				assert.ok('data' in response.body.data);
				assert.deepEqual(
					response.body.data.data.destinations.map((d) => d.destData),
					[destination],
				);
			});

			await t.test('rejects a limit over 1000', async () => {
				const response = await getReservationDestinations(resvKey, { limit: 1001 }, opts);

				assert.ok(!(response instanceof Error));
				assert.equal(response.ok, false);
				assert.equal(response.body.data?.code, 'A213');
			});
		});

		const resvSendTime = toResvSendTime(40 * 60 * 1000);

		await t.test('PUT resvKey', async () => {
			const response = await updateReservation(
				resvKey,
				{ resvSendTime, resvName: '알림톡 예약 수정' },
				opts,
			);

			assert.ok(!(response instanceof Error));
			assert.equal(response.ok, true);
			assert.ok('data' in response.body.data);
			assert.equal(response.body.data.data.resvName, '알림톡 예약 수정');
		});

		await t.test('PUT resvKey rejects an out-of-range resvSendTime', async (t) => {
			const cases = [
				{ name: 'less than 10 minutes ahead', ms: 5 * 60 * 1000, code: 'A823' },
				{
					name: 'more than 1 year ahead',
					ms: 367 * 24 * 60 * 60 * 1000, // over a year even across Feb 29
					code: 'A331',
				},
			];

			for (const { name, ms, code } of cases) {
				await t.test(name, async () => {
					const response = await updateReservation(
						resvKey,
						{ resvSendTime: toResvSendTime(ms) },
						opts,
					);

					assert.ok(!(response instanceof Error));
					assert.equal(response.ok, false);
					assert.equal(response.body.data?.code, code);
				});
			}
		});

		await t.test('GET list', async () => {
			const query: Query = { resvSendTime, limit: 1000 };

			for (;;) {
				const response = await getReservations(query, opts);

				assert.ok(!(response instanceof Error));
				assert.equal(response.ok, true);
				assert.ok('data' in response.body.data);

				const { data } = response.body.data;
				if (data.reservations.some((r) => r.resvKey === resvKey)) break;

				assert.ok(data.hasNext, 'the reservation is not in the list');
				assert.notEqual(data.lastSeq, query.lastSeq, 'lastSeq did not advance');

				query.lastSeq = data.lastSeq;
			}
		});

		await t.test('POST destinations rejects over 1000 destinations', async () => {
			const response = await addReservationDestinations(
				resvKey,
				{ destinations: Array.from({ length: 1001 }, () => ({ to: 국내_수신번호 })) },
				opts,
			);

			assert.ok(!(response instanceof Error));
			assert.equal(response.ok, false);
			assert.equal(response.body.data?.code, 'A318');
		});

		await t.test('POST destinations rejects the whole request for one invalid number', async () => {
			const response = await addReservationDestinations(
				resvKey,
				{ destinations: [{ to: 국내_수신번호 }, { to: '123' }] },
				opts,
			);

			assert.ok(!(response instanceof Error));
			assert.equal(response.ok, false);
			assert.equal(response.body.data?.code, 'A306');
		});

		await t.test('POST, GET, and DELETE destinations', async () => {
			const added = await addReservationDestinations(
				resvKey,
				{ destinations: [{ to: 국내_수신번호, ref: 'added-ref' }] },
				opts,
			);

			assert.ok(!(added instanceof Error));
			assert.equal(added.ok, true);
			assert.ok('data' in added.body.data);
			assert.equal(added.body.data.data.destinations.length, 1);

			const msgKey = added.body.data.data.destinations[0]?.msgKey;
			assert.ok(msgKey);

			const query: DestinationsQuery = {};

			for (;;) {
				const response = await getReservationDestinations(resvKey, query, opts);

				assert.ok(!(response instanceof Error));
				assert.equal(response.ok, true);
				assert.ok('data' in response.body.data);

				const { data } = response.body.data;
				const destination = data.destinations.find((d) => d.msgKey === msgKey);

				if (destination) {
					assert.deepEqual(destination.destData, { to: 국내_수신번호, ref: 'added-ref' });
					break;
				}

				assert.ok(data.hasNext, 'the added destination is not in the list');
				assert.notEqual(data.lastSeq, query.lastSeq, 'lastSeq did not advance');

				query.lastSeq = data.lastSeq;
			}

			const deleted = await deleteReservationDestination(resvKey, msgKey, opts);

			assert.ok(!(deleted instanceof Error));
			assert.equal(deleted.ok, true);
		});

		await t.test('POST stop and resume reject a pending reservation', async () => {
			const stopped = await stopReservation(resvKey, opts);

			assert.ok(!(stopped instanceof Error));
			assert.equal(stopped.ok, false);
			assert.equal(stopped.body.data?.code, 'A824');

			const resumed = await resumeReservation(resvKey, opts);

			assert.ok(!(resumed instanceof Error));
			assert.equal(resumed.ok, false);
			assert.equal(resumed.body.data?.code, 'A824');
		});

		await t.test('POST cancel', async () => {
			const response = await cancelReservation(resvKey, opts);

			assert.ok(!(response instanceof Error));
			assert.equal(response.ok, true);

			cancelled = true;
		});
	});
});
