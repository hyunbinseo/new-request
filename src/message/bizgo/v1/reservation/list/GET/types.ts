// See https://developers.bizgo.io/api-sdk/api-reference/comm/reservation

import type { Reservation } from '#bizgo/v1/reservation/types.ts';
import type { Options, ResponseBodyException, ResultBody } from '#bizgo/v1/types.ts';

export type { Options, ResponseBodyException };

export type Query = {
	/** `yyyy-MM-dd HH:mm:ss` in KST (e.g. `2026-05-01 10:00:00`) */
	resvSendTime: string;
	paymentCode?: string;
	lastSeq?: number;
	/**
	 * - Up to 1000
	 * - Over 1000 is rejected with `A213`
	 */
	limit?: number;
};

export type ResponseBody = ResultBody<{
	reservations: Reservation[];
	lastSeq: number;
	hasNext: boolean;
}>;
