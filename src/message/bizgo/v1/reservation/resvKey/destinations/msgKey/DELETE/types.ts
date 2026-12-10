// See https://developers.bizgo.io/api-sdk/api-reference/comm/reservation

import type { Options, ResponseBodyException, ResultStatusBody } from '#bizgo/v1/types.ts';

export type { Options, ResponseBodyException };

// No `data.data` on success.
export type ResponseBody = ResultStatusBody;
