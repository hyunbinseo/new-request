# 비즈고

Each module path mirrors its endpoint, without `/api/comm` and path parameter values. Example:

```ts
// POST /api/comm/v1/reservation/resvKey/{resvKey}/cancel
import { cancelReservation } from 'new-request/message/bizgo/v1/reservation/resvKey/cancel/POST';
```

## Fallback with `messageFlow`

AlimTalk fails for some recipients (e.g. no KakaoTalk), so add a fallback channel (e.g. SMS):

```ts
import { sendMessage } from 'new-request/message/bizgo/v1/send/omni/POST';

await sendMessage(
	{
		destinations: [{ to: '01012345678', replaceWords: { 이름: '홍길동' } }],
		messageFlow: [
			{ alimtalk: { senderKey, sendType: 'template', templateCode } },
			{ sms: { from: '0212345678', text: '#{이름}님, 주문이 접수되었습니다.' } },
		],
	},
	{ apiKey },
);
```

Each template variable (e.g. `#{이름}`) needs a `replaceWords` key with its name (e.g. `이름`).

### AlimTalk

Uses the pre-registered template, and `replaceWords` also fills its buttons (e.g. URLs).

### SMS

No pre-registered templates. Pass a plain body or a `#{ }` template (filled by `replaceWords`) to `sms.text`.

## Bizgo Docs

If the bundled types don't answer a question, search (don't read in full) in this order:

1. [`cli/bizgo/docs.tsv`](../../../cli/bizgo/docs.tsv) in this package for fields, types, and most limits and defaults (column names are in the first line, blank means unlisted, not unlimited). It is a snapshot as of this version, so `llms-full.txt` may be newer.
2. [`llms-full.txt`](https://developers.bizgo.io/llms-full.txt) for descriptions, allowed values, and error codes. It is large, so download it and grep for the field or error code in question.
