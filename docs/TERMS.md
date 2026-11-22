# Terms of service

The terms now ship inside the app at `/terms`, next to the privacy policy and the licence, so a
reader never has to leave the player for a GitHub page.

- Text and structure: `apps/web/src/lib/legal.ts` (`termsOfService`)
- Screen: `apps/web/src/app/terms/page.tsx`
- Linked from: Privacy & security in the Profile tab, and the Settings footer

Update `legal.ts` rather than a second copy here. The licence page is `/licence`
(`openSourceLicence`).
