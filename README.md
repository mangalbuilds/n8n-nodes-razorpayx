# n8n-nodes-razorpayx

Unofficial open-source **n8n** community node for [RazorpayX](https://razorpay.com/docs/api/x/) (Contacts, Fund Accounts, and Payouts).

> **Note:** Official `@razorpay/n8n-nodes-razorpay` covers standard Payment Gateway operations; this package focuses on RazorpayX Payouts with mandatory `X-Payout-Idempotency` enforcement.

## Implemented Operations

- **Contact:** `Create` (`POST /v1/contacts`), `Get` (`GET /v1/contacts/{id}`), `Get Many` (`GET /v1/contacts`)
- **Fund Account:** `Create` (`POST /v1/fund_accounts` — Bank Account or VPA), `Get` (`GET /v1/fund_accounts/{id}`), `Get Many` (`GET /v1/fund_accounts`)
- **Payout:** `Create` (`POST /v1/payouts` with mandatory `X-Payout-Idempotency` header), `Get` (`GET /v1/payouts/{id}`), `Get Many` (`GET /v1/payouts`)

## Financial Safety & Limitations

- Credentials default to **Test** mode; use `rzp_test_...` keys during development.
- Payout creation requires a non-empty **Idempotency Key** (`X-Payout-Idempotency`) and a positive integer `amount` in paise.
- Payout initiation returns RazorpayX's initial status (e.g., `queued` or `processing`) — **never** treat initiation as final settlement; use webhooks or `Payout: Get` to confirm `processed`.
- **Testing:** All operations are verified with **mocked** unit tests (`npm test`). Live API testing has not been performed.

## License

[MIT](./LICENSE)
