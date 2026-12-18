# Phone Tech admin setup

1. Use a staging Supabase project first. For a new project, run `supabase/schema.sql`, then `supabase/migrations/20261218000004_add_admin.sql`. Run `supabase/seed.sql` only when you want sample inventory. For an existing project, apply the missing migrations in filename order through `20261218000004_add_admin.sql`. The admin migration expects the review and product option migrations to be installed.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the project. Keep the existing phone sign-in and SMS provider for shoppers. Enable email and password authentication for staff. The admin route uses the signed-in staff token with the same public project key.
3. In Supabase Authentication, create the first staff email/password account. Copy its user ID. In the SQL editor, run the following statement as the project database administrator after replacing the placeholder.

```sql
insert into public.staff_members (user_id, role, active)
values ('REPLACE_WITH_AUTH_USER_UUID'::uuid, 'owner', true);
```

4. Sign in at `/admin`. To add another staff member, create their login in Supabase Authentication, then use **Staff → Add staff** with their authentication user ID. Disable or change staff access in the same screen.
5. Confirm the migration created the `product-images` Storage bucket. Catalog staff can upload JPG, PNG, WebP, and AVIF images up to 5 MB. Only upload photos intended for public storefront display. Removing a photo from a product removes its listing reference. Clean up unused uploads through Supabase Storage when appropriate.

| Role | Admin access |
| --- | --- |
| Owner | All sections, staff access, settings, and the full activity log |
| Catalog Manager | Products, stock adjustments, and product photo uploads |
| Fulfillment Staff | Orders, delivery, offline payment records, and order activity |
| Support | Review moderation and sell requests |

## Store operations

- Use the same variant group for configurations of the same model and a unique SKU for each configuration. Archive a product to remove it from the storefront while retaining its order history.
- Use **Store Settings** for PINs, contact details, policy links, and warranty text. Empty text fields preserve the storefront defaults. Leaving **Use delivery PINs from environment configuration** unchecked with an empty list disables automatic PIN confirmation. Use **Products → Featured** to find products shown in featured storefront sections.
- Cancel unshipped orders to release reserved stock. For physical returns, confirm receipt and select the resale checkbox only after inspecting the item. Fulfillment and offline payment records are managed separately.
- Verify a review using a delivered order reference for the same product after confirming that the reviewer is the purchaser. Existing reviews without a linked order can be verified again from the moderation screen.
- Customers can view delivery details from **My orders** in their account. Orders placed after the migration capture product names, condition, and configuration at the time of purchase. Older orders retain the recorded product ID, quantity, and price.

Before using production, verify one product publication, one photo upload, one order and shipment, one refund, and separate staff and customer sessions in staging.

Supabase references for the database and upload policies. [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).
