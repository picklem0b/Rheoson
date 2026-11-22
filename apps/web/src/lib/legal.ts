/**
 * The three legal documents, in one place so the text and the screens that
 * link to them cannot disagree. Each entry is written for this app: the
 * storage keys, catalogues and processors named here are the ones the code
 * actually uses.
 */

export type LegalBlock =
  | { kind: "text"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "rows"; rows: { label: string; value: string }[] };

export type LegalSection = {
  id: string;
  title: string;
  blocks: LegalBlock[];
};

export type LegalDoc = {
  slug: "privacy" | "terms" | "licence";
  title: string;
  eyebrow: string;
  summary: string;
  updated: string;
  sections: LegalSection[];
};

export const legalUpdated = "22 November 2026";

export const privacyPolicy: LegalDoc = {
  slug: "privacy",
  title: "Privacy policy",
  eyebrow: "What is collected",
  summary:
    "Rheoson keeps listening on this device. There is no advertising profile, no tracking pixel and no sale of personal data.",
  updated: legalUpdated,
  sections: [
    {
      id: "short-version",
      title: "The short version",
      blocks: [
        {
          kind: "text",
          text: "Rheoson is a free player for open music catalogues. Settings, saved music and listening history are stored in this browser unless you sign in. When you sign in, an account record and the library you choose to sync are stored on the server. Playback requests go to the catalogue that owns the audio. Product analytics run only when the operator of this instance has configured them.",
        },
      ],
    },
    {
      id: "operator",
      title: "Who runs this instance",
      blocks: [
        {
          kind: "text",
          text: "The hosted site at this address is operated by the Rheoson project. The source code is published under the Apache-2.0 licence, so anyone can run another copy under different terms. This policy describes this instance only.",
        },
        {
          kind: "text",
          text: "Privacy questions and deletion requests can be opened at github.com/picklem0b/Rheoson/issues.",
        },
      ],
    },
    {
      id: "this-device",
      title: "What stays in this browser",
      blocks: [
        {
          kind: "text",
          text: "These values live in localStorage. They are not sent anywhere unless you sign in and sync your library, or you export a backup yourself.",
        },
        {
          kind: "rows",
          rows: [
            { label: "rheoson-preferences", value: "Appearance, playback and privacy settings" },
            { label: "rheoson-theme", value: "The theme you selected" },
            { label: "rheoson-library", value: "Saved songs and playlists" },
            { label: "rheoson-follows", value: "Artists you follow" },
            { label: "rheoson-recents", value: "Recently played tracks" },
            { label: "rheoson-listening-plays", value: "Play counts used by your listening stats" },
            { label: "rheoson-search-history", value: "Recent searches, when history is on" },
            { label: "rheoson-queue, rheoson-volume", value: "The current queue and volume" },
            { label: "rheoson-hidden-tracks", value: "Tracks you disabled" },
            { label: "rheoson-profile", value: "Display name, handle and avatar colour" },
            {
              label: "rheoson-friend-id",
              value: "The anonymous identity the friends feature uses",
            },
          ],
        },
        {
          kind: "text",
          text: "Clearing site data removes all of it. Privacy & security in the Profile tab exports a backup and clears search history. Storage settings can also wipe this device's data.",
        },
      ],
    },
    {
      id: "catalogues",
      title: "What reaches the music catalogues",
      blocks: [
        {
          kind: "text",
          text: "Audio and artwork are served by the catalogue that owns them — Audius for full tracks, Deezer and iTunes for previews, Jamendo where enabled. When you play a track, your browser requests that file directly, so the catalogue sees your IP address, browser and the track requested, the same as on any web player. Rheoson does not proxy or copy the audio.",
        },
        {
          kind: "text",
          text: "Search terms are sent to the selected catalogues to return results. They are also kept in this browser's search history when that setting is on.",
        },
      ],
    },
    {
      id: "accounts",
      title: "When you sign in",
      blocks: [
        {
          kind: "text",
          text: "Signing in is optional. Guest listening stores nothing on the server. If you create an account, three processors are involved:",
        },
        {
          kind: "list",
          items: [
            "Clerk handles the sign-in flow and holds your email address, name and session. Clerk sets the cookies that keep you signed in.",
            "The app's Postgres database stores your saved tracks, playlists, followed artists and synced settings, keyed to your Clerk user id.",
            "The friends store keeps friend requests, messages and blends under the anonymous id this browser generated. That id is not linked to your Clerk account in this build.",
          ],
        },
        {
          kind: "text",
          text: "Playback, search and listening history are not written to the server unless a feature you use — such as sync — needs them.",
        },
      ],
    },
    {
      id: "analytics",
      title: "Analytics",
      blocks: [
        {
          kind: "text",
          text: "This build sends nothing unless the operator sets a PostHog project key. When it is set, the events are page paths, a track being played, a track being saved, the sign-in gate opening and sign-in itself. Autocapture, session replay, advertising identifiers and person profiles for signed-out visitors are turned off. Analytics storage uses this browser's localStorage and can be cleared the same way as any other site data.",
        },
      ],
    },
    {
      id: "sharing",
      title: "Sharing and friends",
      blocks: [
        {
          kind: "text",
          text: "Share buttons either use your device's share sheet or copy a link. Quiet share links leave the track title and artist out of the copied text, so only the URL leaves the app. If you turn on profile sharing, your display name and avatar colour are shown to friends you accepted; your email is never shown.",
        },
      ],
    },
    {
      id: "retention",
      title: "How long data is kept",
      blocks: [
        {
          kind: "text",
          text: "Browser data stays until you clear it, reset the app or uninstall the browser. Server data stays while your account exists. To remove server-stored data, sign out and open an issue asking for account deletion; requests are handled by hand in this build, not through a self-serve button.",
        },
      ],
    },
    {
      id: "cookies",
      title: "Cookies",
      blocks: [
        {
          kind: "text",
          text: "Rheoson sets no advertising or cross-site cookies. Clerk sets strictly necessary session cookies when you sign in. Preferences and history use localStorage, not cookies.",
        },
      ],
    },
    {
      id: "security",
      title: "Security",
      blocks: [
        {
          kind: "text",
          text: "Traffic is served over HTTPS. Account sessions are held by Clerk. No system is perfectly secure, so use a unique password for the email address you sign in with and keep a backup of anything you would not want to rebuild.",
        },
      ],
    },
    {
      id: "children",
      title: "Children",
      blocks: [
        {
          kind: "text",
          text: "The service is not directed at children under 13, and accounts for children under 13 are not knowingly created. If you believe a child has created an account, open an issue so it can be removed.",
        },
      ],
    },
    {
      id: "changes",
      title: "Changes to this policy",
      blocks: [
        {
          kind: "text",
          text: "When the way data is handled changes, this page changes with it and the date at the top is updated. Continuing to use the app after a change means the new policy applies.",
        },
      ],
    },
  ],
};

export const termsOfService: LegalDoc = {
  slug: "terms",
  title: "Terms of service",
  eyebrow: "Using Rheoson",
  summary:
    "A free player for open catalogues. Listen, save music and build playlists; do not attack the service or other people with it.",
  updated: legalUpdated,
  sections: [
    {
      id: "agreement",
      title: "The agreement",
      blocks: [
        {
          kind: "text",
          text: "By using this site you agree to these terms. If you do not agree, do not use the service. The source code is free software under the Apache-2.0 licence; these terms cover this hosted instance, not copies run by other people.",
        },
      ],
    },
    {
      id: "service",
      title: "What the service is",
      blocks: [
        {
          kind: "text",
          text: "Rheoson is a free music player. It searches open catalogues and plays the audio from the catalogue that hosts it. It does not host, store or redistribute audio files, and it does not sell downloads. Some catalogues only offer a 30-second preview; those tracks stop when the preview ends.",
        },
        {
          kind: "text",
          text: "The catalogue, the available tracks and the features can change at any time. There is no paid tier, no advertising and no promise that a specific track stays available.",
        },
      ],
    },
    {
      id: "accounts",
      title: "Accounts",
      blocks: [
        {
          kind: "text",
          text: "You may listen as a guest. If you create an account, you must be at least 13 years old, provide an email address you control, and keep access to it. You are responsible for activity under your account and for keeping your sign-in method secure. One person should not use another person's account without permission.",
        },
      ],
    },
    {
      id: "acceptable-use",
      title: "Acceptable use",
      blocks: [
        { kind: "text", text: "Do not use Rheoson to:" },
        {
          kind: "list",
          items: [
            "break the law or infringe someone else's copyright or other rights;",
            "upload, post or share content that is unlawful, threatening, hateful or invasive of another person's privacy;",
            "probe, scan, overload or disrupt the service or the catalogues behind it;",
            "scrape the service at a rate that interferes with other listeners, or work around catalogue limits;",
            "access another person's account, data or messages, or attempt to;",
            "impersonate the project, an artist or another listener.",
          ],
        },
        {
          kind: "text",
          text: "Accounts and devices that break these rules can be limited or removed. Where a problem can be fixed, it is reported first.",
        },
      ],
    },
    {
      id: "music",
      title: "Music, artwork and copyright",
      blocks: [
        {
          kind: "text",
          text: "Tracks, artwork and metadata belong to the artists and uploaders who published them. Rheoson claims no ownership of them. Playback is provided by the catalogue under that catalogue's own terms. If you believe something available through the app infringes your rights, contact the catalogue that hosts it and open an issue here so the listing can be hidden or reported.",
        },
      ],
    },
    {
      id: "your-content",
      title: "Your playlists and messages",
      blocks: [
        {
          kind: "text",
          text: "Playlists, saved tracks, messages and blends you create remain yours. You give the operator only the permission needed to store them and show them back to you and to the people you choose to share them with. Do not share content you do not have the right to share.",
        },
      ],
    },
    {
      id: "privacy",
      title: "Privacy",
      blocks: [
        {
          kind: "text",
          text: "The privacy policy explains what is stored in the browser, what is sent to catalogues and what is stored when you sign in. It forms part of these terms.",
        },
      ],
    },
    {
      id: "availability",
      title: "Availability and changes",
      blocks: [
        {
          kind: "text",
          text: "The service is offered as it is and may be unavailable during maintenance, catalogue outages or hosting limits. Features may be added, changed or removed. Data on this device remains yours to export from Privacy & security, and a backup is recommended before relying on it.",
        },
      ],
    },
    {
      id: "warranty",
      title: "No warranty",
      blocks: [
        {
          kind: "text",
          text: "To the extent permitted by law, the service is provided without warranties of any kind, express or implied, including fitness for a particular purpose, availability and non-infringement. Playback quality and catalogue availability depend on third parties and are not guaranteed.",
        },
      ],
    },
    {
      id: "liability",
      title: "Limitation of liability",
      blocks: [
        {
          kind: "text",
          text: "To the extent permitted by law, the operator is not liable for indirect, incidental or consequential loss, or for lost data, lost playlists, interrupted playback or damage arising from use of the service. Nothing here limits liability that cannot be limited by law.",
        },
      ],
    },
    {
      id: "termination",
      title: "Ending use",
      blocks: [
        {
          kind: "text",
          text: "You can stop using the service at any time and clear this device's data from Storage settings. Access may be suspended for abuse or where required by law. Sections that by their nature should survive — ownership, warranty, liability — survive termination.",
        },
      ],
    },
    {
      id: "changes",
      title: "Changes to these terms",
      blocks: [
        {
          kind: "text",
          text: "These terms may change as the service changes. The date at the top shows the current version. Continuing to use the app after a change means the new terms apply.",
        },
      ],
    },
    {
      id: "contact",
      title: "Contact",
      blocks: [
        {
          kind: "text",
          text: "Questions about these terms can be opened at github.com/picklem0b/Rheoson/issues.",
        },
      ],
    },
  ],
};

export const openSourceLicence: LegalDoc = {
  slug: "licence",
  title: "Open source licence",
  eyebrow: "Code, music and credits",
  summary:
    "Rheoson's own code is Apache-2.0. The music, the artwork and the third-party packages keep their own licences.",
  updated: legalUpdated,
  sections: [
    {
      id: "project",
      title: "The project licence",
      blocks: [
        {
          kind: "text",
          text: "Rheoson's source code is released under the Apache License, Version 2.0. That covers the application code in this repository, not the music, the artwork, the catalogue metadata or the third-party packages listed below.",
        },
        {
          kind: "rows",
          rows: [
            { label: "Licence", value: "Apache License 2.0" },
            { label: "Copyright", value: "The Rheoson contributors" },
            { label: "Full text", value: "apache.org/licenses/LICENSE-2.0" },
          ],
        },
      ],
    },
    {
      id: "permissions",
      title: "What you may do",
      blocks: [
        {
          kind: "list",
          items: [
            "Use the code commercially or privately, and run your own instance.",
            "Modify it and distribute modified versions.",
            "Include it in a larger work under a different licence, as long as the Apache-2.0 terms are still met.",
            "Patent use is granted by contributors for their contributions.",
          ],
        },
      ],
    },
    {
      id: "conditions",
      title: "What you must do",
      blocks: [
        {
          kind: "list",
          items: [
            "Keep the copyright, patent, trademark and attribution notices that come with the code.",
            "Give recipients a copy of the Apache-2.0 licence.",
            "State clearly which files you changed when you redistribute a modified version.",
            "Keep any NOTICE file's attribution text with the distribution.",
          ],
        },
      ],
    },
    {
      id: "limits",
      title: "What the licence does not cover",
      blocks: [
        {
          kind: "list",
          items: [
            "The Rheoson name and logo are not licensed for use as your own product branding.",
            "Music, artwork and metadata remain with their artists and uploaders and are played from the catalogue that hosts them.",
            "Third-party packages keep their own licences (listed below), and those terms win for those packages.",
            "No warranty is given. The licence provides the software as is, without liability.",
          ],
        },
      ],
    },
    {
      id: "third-party",
      title: "Third-party software",
      blocks: [
        {
          kind: "text",
          text: "The app is built on open-source packages. Each keeps its own licence and copyright, and the full texts ship with the packages in node_modules after install.",
        },
        {
          kind: "rows",
          rows: [
            { label: "Next.js, React, React DOM", value: "MIT" },
            { label: "Tailwind CSS, tailwind-merge, clsx", value: "MIT" },
            { label: "shadcn/ui, Base UI", value: "MIT" },
            { label: "Tabler Icons", value: "MIT" },
            { label: "next-themes, tw-animate-css", value: "MIT" },
            { label: "Hono", value: "MIT" },
            { label: "Clerk (@clerk/nextjs)", value: "MIT" },
            { label: "PostHog (posthog-js)", value: "MIT" },
            { label: "Svix", value: "MIT" },
            { label: "Drizzle ORM", value: "Apache-2.0" },
            { label: "class-variance-authority", value: "Apache-2.0" },
          ],
        },
      ],
    },
    {
      id: "fonts",
      title: "Typefaces",
      blocks: [
        {
          kind: "text",
          text: "Geist, Instrument Sans, Instrument Serif and Outfit are used under the SIL Open Font License 1.1, which allows embedding and redistribution with the software. The fonts are served by Next.js from this deployment.",
        },
      ],
    },
    {
      id: "audio",
      title: "Audio and catalogue terms",
      blocks: [
        {
          kind: "text",
          text: "Audius, Deezer, iTunes and Jamendo provide the catalogue data and audio. Their APIs have their own terms, and preview clips are supplied for preview use. Rheoson does not grant any right to download, re-host or redistribute audio obtained through those catalogues.",
        },
      ],
    },
    {
      id: "contributing",
      title: "Reusing and contributing",
      blocks: [
        {
          kind: "text",
          text: "Forks and self-hosted copies are welcome under the Apache-2.0 terms. If you send a change back, it is accepted under the same licence. Report security or licensing problems at github.com/picklem0b/Rheoson/issues.",
        },
      ],
    },
  ],
};

export const legalDocs: Record<LegalDoc["slug"], LegalDoc> = {
  privacy: privacyPolicy,
  terms: termsOfService,
  licence: openSourceLicence,
};
