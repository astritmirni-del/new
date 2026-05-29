# Admin License API - cURL Example

Grant or revoke a business license as a platform admin.

Replace `<ADMIN_JWT>` with a valid admin session token and `<BUSINESS_ID>`.

Grant license (set expiry):

```bash
curl -X POST https://your-app.example.com/api/admin/licenses \
  -H "Authorization: Bearer <ADMIN_JWT>" \
  -H "Content-Type: application/json" \
  -d '{"businessId":"<BUSINESS_ID>", "expiresAt":"2026-12-31T23:59:59.000Z"}'
```

Revoke license (set expiresAt to null):

```bash
curl -X POST https://your-app.example.com/api/admin/licenses \
  -H "Authorization: Bearer <ADMIN_JWT>" \
  -H "Content-Type: application/json" \
  -d '{"businessId":"<BUSINESS_ID>", "expiresAt": null}'
```

Verify in DB:

```sql
SELECT id, license_expires_at FROM businesses WHERE id = '<BUSINESS_ID>';
SELECT * FROM business_audit_log WHERE business_id = '<BUSINESS_ID>' ORDER BY created_at DESC LIMIT 5;
```
