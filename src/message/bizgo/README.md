# 비즈고

Each module path mirrors its endpoint, without `/api/comm` and path parameter values. Example:

```ts
// POST /api/comm/v1/reservation/resvKey/{resvKey}/cancel
import { cancelReservation } from 'new-request/message/bizgo/v1/reservation/resvKey/cancel/POST';
```

If the bundled types don't answer a question, search (don't read in full) in this order:

1. [`cli/bizgo/docs.tsv`](../../../cli/bizgo/docs.tsv) in this package for fields, types, and most limits and defaults (column names are in the first line, blank means unlisted, not unlimited). It is a snapshot as of this version, so `llms-full.txt` may be newer.
2. [`llms-full.txt`](https://developers.bizgo.io/llms-full.txt) for descriptions, allowed values, and error codes. It is large, so download it and grep for the field or error code in question.
