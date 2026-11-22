# Privacy

The privacy policy now ships inside the app at `/privacy`, so it can be read without leaving the
player and cannot drift from the code that implements it.

- Text and structure: `apps/web/src/lib/legal.ts` (`privacyPolicy`)
- Screen: `apps/web/src/app/privacy/page.tsx`
- Linked from: Privacy & security in the Profile tab, and the Settings footer

Keep the storage-key table in `legal.ts` in step with `apps/web/src/lib` when a new localStorage key
is added.
