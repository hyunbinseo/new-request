## Bizgo Docs

Types follow <https://developers.bizgo.io>. Search `cli/bizgo/docs.tsv` and `llms-full.txt` (large, grep it) instead of browsing the HTML docs.

- `check:upstream` crawls the web docs and [`llms-full.txt`](https://developers.bizgo.io/llms-full.txt), reports where they differ (see [#18](https://github.com/hyunbinseo/new-request/issues/18)), and updates the snapshot (`cli/bizgo/docs.tsv`).
- `check` fails when the types differ from the snapshot, in either direction.
- Descriptions, allowed values, and some limits aren't in the snapshot (blank means unlisted, not unlimited). Read them in `llms-full.txt`.
- `llms-full.txt` is live and may be newer than the snapshot. If the snapshot looks out of date, run `check:upstream`, then `check`.
