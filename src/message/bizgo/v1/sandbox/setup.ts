import { env } from 'node:process';
import { is, literal, object, string } from 'valibot';
import { getReservations } from '#bizgo/v1/reservation/list/GET/index.ts';
import { sandboxOpts } from '#bizgo/v1/sandbox/fetch.ts';
import { getFutureResvSendTime } from '#bizgo/v1/sandbox/time.ts';

const ForbiddenSchema = object({
	common: object({
		authCode: literal('A403'),
		authResult: string(), // e.g. NOT_PERMISSION ACL Not Allowed. Please register: '<IP>'
	}),
});

// Warns before any test if the sandbox is unreachable or this IP is not on the API key's allowlist.
// Not thrown, so tests for other vendors still run.
export const globalSetup = async () => {
	const { BIZGO_API_KEY } = env;
	if (!BIZGO_API_KEY) return;

	const response = await getReservations(
		{ resvSendTime: getFutureResvSendTime(0), limit: 0 },
		{ ...sandboxOpts, apiKey: BIZGO_API_KEY },
	);
	if (response instanceof Error) {
		console.warn(`Bizgo sandbox: ${response.message}`);
	} else if (is(ForbiddenSchema, response.body)) {
		console.warn(`Bizgo sandbox: ${response.body.common.authResult}`);
	}
};
