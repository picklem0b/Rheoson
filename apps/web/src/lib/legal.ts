/**
 * The three legal documents as plain text properties. One module keeps the
 * wording in one place: the Legal screen in Privacy & security renders these
 * sections, and nothing about the text depends on a route or a layout.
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
    "Listening stays on this device unless you sign in. No advertising profile, no tracking pixel, no sale of personal data.",
  updated: legalUpdated,
  sections: [
    {
      id: "scope",
      title: "1. Scope and who is responsible",
      blocks: [
        {
          kind: "text",
          text: "This policy explains what Rheoson collects, why, where it is kept and how to remove it. It covers the hosted site at this address and every screen in it. The Rheoson project is the controller of the data described here. The code is open source under the Apache-2.0 licence, so a copy run by someone else is that operator's responsibility, not this one's.",
        },
        {
          kind: "text",
          text: "Privacy questions, access requests and deletion requests can be opened at github.com/picklem0b/Rheoson/issues. This build has no support inbox; the issue tracker is the contact channel.",
        },
      ],
    },
    {
      id: "summary",
      title: "2. The short version",
      blocks: [
        {
          kind: "list",
          items: [
            "Guest listening keeps everything in this browser. Nothing is stored on the server.",
            "Playback requests go straight to the catalogue that hosts the audio, so it sees your IP address and the track you asked for.",
            "Signing in is optional. If you do, Clerk holds the sign-in and the app's database holds the library you sync.",
            "Product analytics run only when the operator has configured a PostHog key. They are page and player events, not session recordings.",
            "There are no advertising cookies, no data brokers and no sale of personal data.",
            "You can export a backup and clear everything this browser holds from Privacy & security.",
          ],
        },
      ],
    },
    {
      id: "device",
      title: "3. What stays in this browser",
      blocks: [
        {
          kind: "text",
          text: "The app uses localStorage, not a database, for a guest. These keys are readable by this site only and are removed when you clear site data, reset the app from Storage settings, or use a private window.",
        },
        {
          kind: "rows",
          rows: [
            {
              label: "rheoson-preferences",
              value:
                "Every device setting: theme, type size, playback, discovery, privacy switches",
            },
            { label: "rheoson-theme", value: "The selected theme class" },
            { label: "rheoson-library", value: "Saved songs and the playlists you made" },
            { label: "rheoson-follows", value: "Artists you follow" },
            { label: "rheoson-recents", value: "Recently played tracks and the time they played" },
            { label: "rheoson-listening-plays", value: "Play counts behind your listening stats" },
            {
              label: "rheoson-search-history",
              value: "Recent searches, capped by your chosen limit",
            },
            {
              label: "rheoson-queue, rheoson-volume",
              value: "The current queue and the volume level",
            },
            { label: "rheoson-hidden-tracks", value: "Tracks you disabled so they cannot play" },
            { label: "rheoson-profile", value: "Display name, handle and avatar colour you chose" },
            { label: "rheoson-friend-id", value: "The anonymous id the friends feature uses" },
          ],
        },
        {
          kind: "text",
          text: "Saved songs, followed artists, profile details and settings are also written to the server when you are signed in and sync is on. Search history and listening history are not synced in this build.",
        },
      ],
    },
    {
      id: "catalogues",
      title: "4. Requests to the music catalogues",
      blocks: [
        {
          kind: "text",
          text: "Rheoson does not host audio. Full tracks come from Audius; Deezer and iTunes supply 30-second previews; Jamendo is used where it is enabled. When you press play, your browser requests the file or preview directly from the catalogue's own servers. That request necessarily reveals your IP address, browser and operating system, the track requested and the time, exactly as any web player does. Rheoson does not proxy, record or copy the audio.",
        },
        {
          kind: "text",
          text: "Search terms are sent to the selected catalogues so they can return results. Terms are also stored in this browser's search history when that switch is on. Artwork is loaded from the catalogue's CDN, which sees the same kind of request.",
        },
        {
          kind: "text",
          text: "Each catalogue has its own privacy policy, which governs what it does with those requests. Links to the source page of a track are shown in the track's Details panel.",
        },
      ],
    },
    {
      id: "accounts",
      title: "5. If you sign in",
      blocks: [
        {
          kind: "text",
          text: "Signing in is optional and only needed for sync. Guests are the default. When you create an account, these processors are involved:",
        },
        {
          kind: "rows",
          rows: [
            {
              label: "Clerk",
              value:
                "Sign-in flow, session cookies, and the email address and name attached to the account",
            },
            {
              label: "Postgres (this app)",
              value:
                "Saved tracks, playlists, followed artists and synced settings, keyed to your Clerk user id",
            },
            {
              label: "Friends store",
              value:
                "Friend requests, messages and blends under this browser's anonymous id, not your Clerk id",
            },
            {
              label: "PostHog",
              value: "Product events, only when the operator configures a project key",
            },
          ],
        },
        {
          kind: "text",
          text: "The server never receives your catalogue passwords because there are none: Rheoson plays public catalogue audio and does not connect to a streaming account.",
        },
      ],
    },
    {
      id: "analytics",
      title: "6. Analytics",
      blocks: [
        {
          kind: "text",
          text: "A fresh clone sends nothing. When the operator sets a PostHog project key, the events are limited to page paths, a track being played, a track being saved, the sign-in gate opening and sign-in itself. Autocapture, page-leave beacons, session replay, advertising identifiers and person profiles for signed-out visitors are disabled. Analytics persistence uses localStorage and can be cleared like any other site data.",
        },
        {
          kind: "text",
          text: "Analytics data is used to understand which screens and catalogues work, not to build advertising audiences. It is never sold or shared with advertisers.",
        },
      ],
    },
    {
      id: "cookies",
      title: "7. Cookies and similar storage",
      blocks: [
        {
          kind: "rows",
          rows: [
            {
              label: "Session cookies",
              value: "Set by Clerk when you sign in. Strictly necessary to keep you signed in.",
            },
            {
              label: "Theme and preferences",
              value: "localStorage on this device. Not cookies, not sent with requests.",
            },
            {
              label: "Analytics",
              value: "localStorage from PostHog, only when analytics is enabled.",
            },
            {
              label: "Advertising",
              value: "None. Rheoson sets no advertising or cross-site tracking cookies.",
            },
          ],
        },
      ],
    },
    {
      id: "bases",
      title: "8. Why the data is processed",
      blocks: [
        {
          kind: "text",
          text: "Where the GDPR or a similar law applies, the legal bases are: performance of a contract (providing playback, sync and the features you ask for), legitimate interests (keeping the service working, secure and free of abuse, and measuring product use), and consent where a switch asks for it (for example profile sharing with friends). You can withdraw consent by turning the switch off.",
        },
      ],
    },
    {
      id: "rights",
      title: "9. Your rights",
      blocks: [
        {
          kind: "text",
          text: "Depending on where you live, you may have the right to:",
        },
        {
          kind: "list",
          items: [
            "know whether personal data is processed and receive a copy of it;",
            "correct inaccurate data, such as your display name;",
            "delete data — clear this browser, or ask for server-side deletion;",
            "export your data in a portable format using the backup in Privacy & security;",
            "object to processing based on legitimate interests, and opt out of analytics;",
            "restrict processing while a complaint is investigated;",
            "complain to your local data protection authority.",
          ],
        },
        {
          kind: "text",
          text: "Guest data lives only in your browser, so clearing site data is the complete erasure. For account data, sign out, open an issue and state the email address on the account. Requests are handled by hand in this build and answered within 30 days.",
        },
      ],
    },
    {
      id: "retention",
      title: "10. How long data is kept",
      blocks: [
        {
          kind: "list",
          items: [
            "Browser data stays until you clear it, reset the app or remove the browser profile.",
            "Account records stay while the account exists and are removed when a deletion request is completed.",
            "Saved library rows are deleted with the account or when you remove them in the app.",
            "Friend messages stay until deleted by the sender, the recipient or a deletion request.",
            "Analytics events are retained according to the operator's PostHog plan and are not linked to signed-out visitors.",
          ],
        },
      ],
    },
    {
      id: "security",
      title: "11. Security",
      blocks: [
        {
          kind: "text",
          text: "Traffic is served over HTTPS. Sign-in sessions are held by Clerk, and server data is stored in a managed Postgres database. Secrets stay in server-side environment variables and never reach the browser. No system is perfectly secure: use a unique password for the address you sign in with, and keep a backup of playlists you would not want to rebuild.",
        },
      ],
    },
    {
      id: "transfers",
      title: "12. International transfers",
      blocks: [
        {
          kind: "text",
          text: "The app's processors operate in several regions. Data may be stored or processed outside your country, including in the United States and the EU. Where required, transfers rely on the processors' standard contractual clauses and equivalent safeguards.",
        },
      ],
    },
    {
      id: "children",
      title: "13. Children",
      blocks: [
        {
          kind: "text",
          text: "Rheoson is not directed at children under 13, and accounts for children under 13 are not knowingly created. If you believe a child has created an account, open an issue so it can be removed.",
        },
      ],
    },
    {
      id: "links",
      title: "14. Other sites",
      blocks: [
        {
          kind: "text",
          text: "Track pages, artist pages and share links can lead to catalogue websites and other services with their own policies. Rheoson does not control those sites and is not responsible for their handling of your data.",
        },
      ],
    },
    {
      id: "changes",
      title: "15. Changes to this policy",
      blocks: [
        {
          kind: "text",
          text: "When the way data is handled changes, this text changes with it and the date at the top is updated. Material changes are noted in the repository's release notes. Continuing to use the app after a change means the new policy applies.",
        },
      ],
    },
    {
      id: "contact",
      title: "16. Contact",
      blocks: [
        {
          kind: "text",
          text: "Open an issue at github.com/picklem0b/Rheoson/issues for any privacy question, access request or deletion request. Do not include passwords or full card numbers in an issue.",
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
    "A free player for open catalogues. Listen, save music and build playlists; do not attack the service or use it against other people.",
  updated: legalUpdated,
  sections: [
    {
      id: "agreement",
      title: "1. Agreement and definitions",
      blocks: [
        {
          kind: "text",
          text: 'These terms are an agreement between you and the operator of this Rheoson instance ("we", "us"). By loading the site, you accept them. If you do not accept them, do not use the service.',
        },
        {
          kind: "list",
          items: [
            '"Service" means this website, its player, search, library, discovery feed, chat and every related screen.',
            '"Catalogue" means a third-party music service whose public API and audio the app reads, such as Audius, Deezer, iTunes or Jamendo.',
            '"Content" means tracks, artwork, metadata, lyrics and other material supplied by a catalogue.',
            '"Your content" means playlists, saved tracks, messages, profile details and anything else you create in the app.',
          ],
        },
      ],
    },
    {
      id: "service",
      title: "2. What the service is",
      blocks: [
        {
          kind: "text",
          text: "Rheoson is a free music player for open catalogues. It searches those catalogues and plays audio directly from the catalogue that hosts it. It does not host, store, copy or redistribute audio files, and it does not sell downloads or subscriptions.",
        },
        {
          kind: "text",
          text: "Some catalogues provide only a 30-second preview. Those tracks stop when the preview ends even though the catalogue reports a longer song. The player shows the length that actually plays, and the full length is listed separately in Details.",
        },
        {
          kind: "text",
          text: "There is no paid tier, no advertising and no promise that a particular track, artist or catalogue stays available. Catalogue terms and catalogue availability are outside our control.",
        },
      ],
    },
    {
      id: "eligibility",
      title: "3. Eligibility and accounts",
      blocks: [
        {
          kind: "list",
          items: [
            "You may listen as a guest. Guest listening requires no account and stores data only in your browser.",
            "To sign in you must be at least 13 years old and able to enter into this agreement.",
            "Provide an email address you control and keep access to it.",
            "You are responsible for activity under your account and for keeping your sign-in secure.",
            "Do not share an account, sell it, or use another person's account without permission.",
            "One person should not maintain duplicate accounts to evade a suspension.",
          ],
        },
      ],
    },
    {
      id: "licence",
      title: "4. Your licence to use the service",
      blocks: [
        {
          kind: "text",
          text: "We grant you a personal, worldwide, non-exclusive, non-transferable, revocable licence to use the service for listening and for the features it offers, subject to these terms. All rights not expressly granted are reserved.",
        },
        {
          kind: "text",
          text: "This licence does not give you any right to the catalogue content, to the Rheoson name or logo, or to the source code beyond the Apache-2.0 licence described in the licence notice.",
        },
      ],
    },
    {
      id: "acceptable-use",
      title: "5. Acceptable use",
      blocks: [
        { kind: "text", text: "You must not use Rheoson to:" },
        {
          kind: "list",
          items: [
            "break any law or regulation;",
            "infringe copyright, trade marks, privacy or other rights;",
            "upload or share content that is unlawful, defamatory, hateful, harassing, sexually exploitative or invasive of another person's privacy;",
            "probe, scan, overload or disrupt the service, its server or the catalogues behind it;",
            "scrape at a rate that degrades the service, or work around catalogue rate limits;",
            "bypass authentication, access another person's data, messages or account, or attempt to;",
            "distribute malware or use the service to send spam;",
            "impersonate the project, an artist, another listener or a catalogue;",
            "resell, sublicense or rebrand the hosted service as your own.",
          ],
        },
        {
          kind: "text",
          text: "Accounts or devices that break these rules may be limited or removed. Where a problem can be resolved, we will say what needs to change first.",
        },
      ],
    },
    {
      id: "copyright",
      title: "6. Catalogue content and copyright",
      blocks: [
        {
          kind: "text",
          text: "Tracks, artwork, lyrics and metadata belong to the artists, labels and uploaders who published them. Rheoson claims no ownership of catalogue content and grants no licence to it. Playback is provided by the catalogue under that catalogue's own terms.",
        },
        {
          kind: "text",
          text: "If you believe something reachable through the app infringes your rights, contact the catalogue that hosts it first, because it controls the file. Then open an issue here with the track link so the listing can be hidden or reported. We will act on clear notices and may remove or hide the listing while a complaint is checked.",
        },
        {
          kind: "text",
          text: "Downloading, re-hosting or redistributing audio obtained through the catalogues may breach their terms and copyright law. Do not use Rheoson to do it.",
        },
      ],
    },
    {
      id: "your-content",
      title: "7. Your content",
      blocks: [
        {
          kind: "text",
          text: "Your content remains yours. You grant the operator a non-exclusive, royalty-free licence to store, copy and display it only as needed to run the service and show it back to you and to the people you share it with. That licence ends when you delete the content or your account, except for copies in backups that expire on their normal cycle.",
        },
        {
          kind: "text",
          text: "You confirm you have the right to share anything you add, including names, images and messages, and that your content does not break these terms or the law.",
        },
      ],
    },
    {
      id: "social",
      title: "8. Friends, chat and sharing",
      blocks: [
        {
          kind: "text",
          text: "The friends feature carries an anonymous identity created by this browser. Messages, friend requests and blends are visible to the people involved. Treat other listeners with respect: no harassment, hate speech, doxxing, spam or unsolicited advertising. Messages and friend links can be reported through the issue tracker.",
        },
        {
          kind: "text",
          text: "Share links may reveal the track you were listening to. Quiet share links leave the title and artist out of the copied text; use them if that matters to you.",
        },
      ],
    },
    {
      id: "third-parties",
      title: "9. Third-party services",
      blocks: [
        {
          kind: "text",
          text: "The service depends on catalogue APIs, Clerk for sign-in and hosting providers for delivery. Their terms apply alongside these terms. We are not responsible for their availability, content or acts, and a change to their terms or limits can change what the app can do.",
        },
      ],
    },
    {
      id: "availability",
      title: "10. Availability and changes",
      blocks: [
        {
          kind: "text",
          text: "The service is provided free of charge and may be unavailable during maintenance, catalogue outages, hosting limits or abuse mitigation. Features may be added, changed or removed without notice. We may impose reasonable limits to keep the service usable for everyone.",
        },
        {
          kind: "text",
          text: "Export a backup from Privacy & security before relying on this device's data. Guest data can disappear if the browser clears storage.",
        },
      ],
    },
    {
      id: "warranty",
      title: "11. No warranty",
      blocks: [
        {
          kind: "text",
          text: 'To the fullest extent permitted by law, the service is provided "as is" and "as available", without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose, non-infringement, accuracy of metadata and uninterrupted availability. Nothing in these terms excludes a warranty that cannot be excluded by law, including mandatory consumer rights.',
        },
      ],
    },
    {
      id: "liability",
      title: "12. Limitation of liability",
      blocks: [
        {
          kind: "text",
          text: "To the fullest extent permitted by law, the operator is not liable for indirect, incidental, special, consequential or punitive loss, or for lost data, lost playlists, lost profits, interrupted playback or damage arising from use of or inability to use the service, however caused and whatever the theory of liability.",
        },
        {
          kind: "text",
          text: "Where liability cannot be excluded, the operator's total liability for all claims relating to the service is limited to the greater of the amount you paid for the service (which is zero) and the minimum amount required by applicable law. These limits do not apply to fraud, wilful misconduct or liability that law does not allow to be limited.",
        },
      ],
    },
    {
      id: "indemnity",
      title: "13. Indemnity",
      blocks: [
        {
          kind: "text",
          text: "You agree to indemnify the operator against claims, losses and reasonable costs arising from your content, your misuse of the service, or your breach of these terms or of another person's rights. This does not apply to the extent a claim is caused by the operator's own conduct.",
        },
      ],
    },
    {
      id: "termination",
      title: "14. Suspension and termination",
      blocks: [
        {
          kind: "text",
          text: "You may stop using the service at any time and clear this device's data from Storage settings. We may suspend or terminate access where these terms are broken, where required by law, or where the service is withdrawn. Sections on catalogue content, your content licence, disclaimers, liability, indemnity and governing law survive termination.",
        },
      ],
    },
    {
      id: "law",
      title: "15. Governing law and disputes",
      blocks: [
        {
          kind: "text",
          text: "These terms are governed by the laws of the country in which the operator of this instance is established, without regard to conflict-of-law rules. Mandatory consumer protections in your country of residence continue to apply and are not displaced by this clause.",
        },
        {
          kind: "text",
          text: "Before starting formal proceedings, raise the dispute through the issue tracker so it can be resolved directly. Courts with jurisdiction over the operator's establishment have exclusive jurisdiction, except where local law gives you the right to sue in your own courts.",
        },
      ],
    },
    {
      id: "general",
      title: "16. General",
      blocks: [
        {
          kind: "list",
          items: [
            "If a provision is found unenforceable, the rest of these terms remains in force.",
            "A failure to enforce a provision is not a waiver of it.",
            "You may not assign your rights under these terms; the operator may assign them with the service.",
            "These terms, the privacy policy and the licence notice are the entire agreement about the hosted service.",
            "We may revise these terms; the date at the top shows the current version. Continuing to use the service after a revision means the new terms apply.",
          ],
        },
      ],
    },
    {
      id: "contact",
      title: "17. Contact",
      blocks: [
        {
          kind: "text",
          text: "Questions about these terms, copyright notices and reports of abuse can be opened at github.com/picklem0b/Rheoson/issues.",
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
    "Rheoson's own code is Apache-2.0. The music, artwork, fonts and third-party packages keep their own licences.",
  updated: legalUpdated,
  sections: [
    {
      id: "summary",
      title: "1. Summary",
      blocks: [
        {
          kind: "rows",
          rows: [
            { label: "Project licence", value: "Apache License, Version 2.0" },
            { label: "Copyright", value: "The Rheoson contributors" },
            {
              label: "Full text",
              value: "apache.org/licenses/LICENSE-2.0 · also in the LICENSE file",
            },
            { label: "Covers", value: "The application source in this repository" },
            {
              label: "Does not cover",
              value: "Music, artwork, metadata, fonts, third-party packages",
            },
          ],
        },
        {
          kind: "text",
          text: "Apache-2.0 is a permissive licence with an explicit patent grant. It lets anyone use, modify and redistribute the code, including commercially, provided the notices are kept and changes are stated. It also includes a trademark carve-out and a patent retaliation clause.",
        },
      ],
    },
    {
      id: "permissions",
      title: "2. What you may do",
      blocks: [
        {
          kind: "list",
          items: [
            "Run the code for any purpose, privately or commercially.",
            "Modify it and publish or distribute modified versions.",
            "Combine it with code under other licences and distribute the combined work, provided the Apache-2.0 obligations are met for the Apache-2.0 parts.",
            "Use the patent claims the contributors hold in their contributions; that grant ends if you sue over the software.",
            "Charge for a hosted instance, support or customisation.",
          ],
        },
      ],
    },
    {
      id: "conditions",
      title: "3. What you must do",
      blocks: [
        {
          kind: "list",
          items: [
            "Give recipients a copy of the Apache-2.0 licence.",
            "Keep all copyright, patent, trademark and attribution notices that ship with the code.",
            "State clearly, in modified files, that you changed them.",
            "Keep the contents of any NOTICE file with the distribution.",
            "Do not imply endorsement by the Rheoson project or its contributors.",
          ],
        },
      ],
    },
    {
      id: "distribution",
      title: "4. Modifications and distribution",
      blocks: [
        {
          kind: "text",
          text: "You may add your own terms to your modifications, provided they do not restrict the rights Apache-2.0 grants in the original code. If you run a modified instance, you are its operator: its privacy policy, terms and legal compliance are yours, not the Rheoson project's.",
        },
      ],
    },
    {
      id: "trademarks",
      title: "5. Name and marks",
      blocks: [
        {
          kind: "text",
          text: 'The Apache-2.0 licence does not grant rights to the Rheoson name, wordmark or logo. A fork should use its own name and branding so listeners can tell which instance they are using. Descriptive references such as "built on Rheoson" are fine.',
        },
      ],
    },
    {
      id: "music",
      title: "6. Music, artwork and metadata",
      blocks: [
        {
          kind: "text",
          text: "Audio, cover art, artist images, lyrics and metadata belong to their artists, labels and uploaders. They are not covered by the software licence. Rheoson streams them from public catalogues and claims no rights over them. Nothing in this repository grants a right to download, re-host or redistribute catalogue audio, and previews remain subject to the catalogue's terms.",
        },
      ],
    },
    {
      id: "third-party",
      title: "7. Third-party software",
      blocks: [
        {
          kind: "text",
          text: "The app is built on open-source packages. Each keeps its own copyright and licence, and the full texts ship with the packages after install.",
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
      title: "8. Typefaces",
      blocks: [
        {
          kind: "text",
          text: "Geist, Instrument Sans, Instrument Serif and Outfit are used under the SIL Open Font License 1.1, which permits embedding and redistribution with the software, including self-hosted web fonts. The fonts are served from this deployment; a fork should keep the OFL notice with them.",
        },
      ],
    },
    {
      id: "data",
      title: "9. Catalogue data and APIs",
      blocks: [
        {
          kind: "text",
          text: "Audius, Deezer, iTunes and Jamendo provide catalogue data under their own API terms. Those terms can limit caching, attribution, rate limits and commercial use. Running a public instance means complying with each catalogue's terms, including attribution requirements, and not using the app to bulk-copy a catalogue.",
        },
      ],
    },
    {
      id: "contributions",
      title: "10. Contributing",
      blocks: [
        {
          kind: "text",
          text: "By sending a change, you confirm you have the right to submit it and agree it may be distributed under the Apache-2.0 licence, with the same copyright and patent grant as the rest of the project. Report security or licensing problems privately through the issue tracker rather than in a public thread when they are sensitive.",
        },
      ],
    },
    {
      id: "compliance",
      title: "11. Where to find the full texts",
      blocks: [
        {
          kind: "rows",
          rows: [
            { label: "Apache-2.0", value: "apache.org/licenses/LICENSE-2.0" },
            { label: "MIT", value: "opensource.org/license/mit" },
            { label: "SIL OFL 1.1", value: "openfontlicense.org" },
            { label: "Repository copy", value: "LICENSE in the project root" },
          ],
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
