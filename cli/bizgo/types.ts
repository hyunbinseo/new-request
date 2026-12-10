// The hand-written types that checker.ts compares against docs.tsv, read through the TypeScript API.

import type {
	AlimtalkMessageRegular,
	AlimtalkMessageTemplate,
	BrandMessageBasic,
	BrandMessageFree,
	BrandMessageTemplate,
} from '#bizgo/v1/channels/index.ts';
import type * as List from '#bizgo/v1/reservation/list/GET/types.ts';
import type * as Create from '#bizgo/v1/reservation/POST/types.ts';
import type * as Cancel from '#bizgo/v1/reservation/resvKey/cancel/POST/types.ts';
import type * as ListDestinations from '#bizgo/v1/reservation/resvKey/destinations/GET/types.ts';
import type * as DeleteDestination from '#bizgo/v1/reservation/resvKey/destinations/msgKey/DELETE/types.ts';
import type * as AddDestinations from '#bizgo/v1/reservation/resvKey/destinations/POST/types.ts';
import type * as Get from '#bizgo/v1/reservation/resvKey/GET/types.ts';
import type * as Update from '#bizgo/v1/reservation/resvKey/PUT/types.ts';
import type * as Resume from '#bizgo/v1/reservation/resvKey/resume/POST/types.ts';
import type * as Stop from '#bizgo/v1/reservation/resvKey/stop/POST/types.ts';
import type * as Send from '#bizgo/v1/send/omni/POST/types.ts';
import type { MessageFlowDestination } from '#bizgo/v1/types.ts';

// Path parameters are function arguments (e.g. `getReservation(resvKey, opts)`), so they aren't checked.
export type Endpoints = {
	'POST /api/comm/v1/send/omni': {
		'Body Parameters': Send.RequestBody;
		'Returns': Send.ResponseBody;
	};
	'POST /api/comm/v1/reservation': {
		'Body Parameters': Create.RequestBody;
		'Returns': Create.ResponseBody;
	};
	'GET /api/comm/v1/reservation/list': {
		'Query Parameters': List.Query;
		'Returns': List.ResponseBody;
	};
	'GET /api/comm/v1/reservation/resvKey/{resvKey}': {
		Returns: Get.ResponseBody;
	};
	'PUT /api/comm/v1/reservation/resvKey/{resvKey}': {
		'Body Parameters': Update.RequestBody;
		'Returns': Update.ResponseBody;
	};
	'POST /api/comm/v1/reservation/resvKey/{resvKey}/cancel': {
		Returns: Cancel.ResponseBody;
	};
	'POST /api/comm/v1/reservation/resvKey/{resvKey}/stop': {
		Returns: Stop.ResponseBody;
	};
	'POST /api/comm/v1/reservation/resvKey/{resvKey}/resume': {
		Returns: Resume.ResponseBody;
	};
	'POST /api/comm/v1/reservation/resvKey/{resvKey}/destinations': {
		'Body Parameters': AddDestinations.RequestBody;
		'Returns': AddDestinations.ResponseBody;
	};
	'GET /api/comm/v1/reservation/resvKey/{resvKey}/destinations': {
		'Query Parameters': ListDestinations.Query;
		'Returns': ListDestinations.ResponseBody;
	};
	'DELETE /api/comm/v1/reservation/resvKey/{resvKey}/destinations/msgKey/{msgKey}': {
		Returns: DeleteDestination.ResponseBody;
	};
};

type Flow<Body, Item> = Omit<Body, 'messageFlow'> & { messageFlow: Item[] };
type SendFlow<Item> = Flow<Send.RequestBody, Item>;
type TemplateFlow<Item> = Flow<Send.TemplateRequestBody, Item>;
type ReservationFlow<Item> = Flow<Create.RequestBody, Item>;

// Sections that document only one member of a union, keyed by page, endpoint, and title.
// Others are checked against the endpoint's body, where `messageFlow[].<channel>` already narrows
// to the channel's message type.
export type Sections = {
	'comm/kakao-alimtalk': {
		'POST /api/comm/v1/send/omni': {
			'알림톡 발송': SendFlow<{ alimtalk: AlimtalkMessageRegular }>;
			'템플릿 자동 치환 발송': TemplateFlow<{ alimtalk: AlimtalkMessageTemplate }>;
		};
		'POST /api/comm/v1/reservation': {
			'예약 발송': ReservationFlow<{ alimtalk: AlimtalkMessageRegular }>;
		};
	};
	'comm/kakao-brand': {
		'POST /api/comm/v1/send/omni': {
			'기본형 메시지 발송': SendFlow<{ brandmessage: BrandMessageBasic }>;
			'기본형 템플릿 자동 치환 발송': TemplateFlow<{ brandmessage: BrandMessageTemplate }>;
			'자유형 메시지 발송': SendFlow<{ brandmessage: BrandMessageFree }>;
		};
		'POST /api/comm/v1/reservation': {
			'기본형 예약 발송': ReservationFlow<{ brandmessage: BrandMessageBasic }>;
			'자유형 예약 발송': ReservationFlow<{ brandmessage: BrandMessageFree }>;
		};
	};
};

// Fields the docs don't list, but the sandbox returns (see the integration tests).
// https://github.com/hyunbinseo/new-request/issues/17
export type Undocumented =
	| 'POST /api/comm/v1/reservation | Returns | data.data.destinations[].ref'
	| `GET /api/comm/v1/reservation/resvKey/{resvKey}/destinations | Returns | data.data.destinations[].destData.${keyof MessageFlowDestination}`;
