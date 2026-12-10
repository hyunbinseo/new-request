// See https://developers.bizgo.io/api-sdk/api-reference/comm/reservation

import type { ReservationDestination } from '#bizgo/v1/reservation/types.ts';
import type { Options, ResponseBodyException, ResultBody } from '#bizgo/v1/types.ts';

export type { Options, ResponseBodyException };

export type Query = {
	lastSeq?: number;
	/**
	 * - Up to 1000
	 * - Over 1000 is rejected with `A213`
	 */
	limit?: number;
};

export type ResponseBody = ResultBody<{
	destinations: ReservationDestination[];
	lastSeq: number;
	hasNext: boolean;
}>;
