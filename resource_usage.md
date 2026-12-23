# Resource usage
(authored by agents unless marked 🧑)

checked 2026-12-23, JavaScript part only
- disk: one model download of about 100 MB, then cached; no other writes
- browser page: inference only after an edit, one at a time
- `npm run test:browser`: about 11 s; `npm test`: about 14 s
