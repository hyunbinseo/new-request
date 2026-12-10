// See https://developers.bizgo.io/api-sdk/api-reference/comm/reservation

import type { MessageFlowDestination, ResultBody } from '#bizgo/v1/types.ts';

export type DestinationsInput<Recipient> = {
	/**
	 * - 1–1000 (docs recommend 200)
	 * - Over 1000 is rejected with `A318`
	 * - One invalid `to` fails the whole request with `A306`
	 */
	destinations: Recipient[];
};

export type ResvSendTimeInput = {
	/**
	 * - `yyyy-MM-dd HH:mm:ss` in KST (e.g. `2026-05-01 10:00:00`)
	 * - 10 minutes to 1 year ahead
	 * - Not 20:00–08:00 KST for ads
	 * - Sooner is rejected with `A823` on update
	 * - Later is rejected with `A331` on update
	 */
	resvSendTime: string;
};

export type Reservation = {
	seq: number;
	resvKey: string;
	paymentCode?: string;
	resvName?: string;
	productType: string;
	status: 'PENDING' | 'PROCESSING' | 'STOPPED' | 'CANCELLED' | 'COMPLETED';
	adYn: 'Y' | 'N';
	/** `yyyy-MM-ddTHH:mm:ss+09:00` */
	resvSendTime: string;
	resvData?: string;
	expectedCnt: number;
	sentCnt: number;
	successCnt: number;
	failCnt: number;
	/** `yyyy-MM-ddTHH:mm:ss+09:00` */
	updateDate: string;
	/** `yyyy-MM-ddTHH:mm:ss+09:00` */
	regDate: string;
};

export type ReservationDestination = {
	msgKey: string;
	destSeq: number;
	to: string;
	/** Echoes the sent destination, whose shape is missing in the docs */
	destData?: MessageFlowDestination;
	status?: string;
	responseCode?: string;
	responseText?: string;
};

export type ReservationResponseBody = ResultBody<Reservation>;
