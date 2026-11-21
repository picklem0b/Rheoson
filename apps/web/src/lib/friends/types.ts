import type { Track } from "@music/providers";

/** The little now-playing card a friend sees next to your name. */
export type SharedTrackInfo = {
  id: string;
  title: string;
  artist: string;
  artworkUrl: string | null;
};

/** The identity this browser keeps: a stable id plus the profile it presents. */
export type FriendIdentity = {
  id: string;
  name: string;
  handle: string;
  accent: string;
};

export type FriendView = FriendIdentity & {
  online: boolean;
  lastSeenAt: number;
  nowPlaying: SharedTrackInfo | null;
  /** True while their composer is active in your conversation. */
  typing: boolean;
  /** When the friendship started. */
  since: number;
};

export type FriendMessage = {
  id: string;
  from: string;
  to: string;
  text: string;
  at: number;
  /** A track sent from the player or a row menu, playable by the receiver. */
  track: Track | null;
};

export type OutgoingInvite = {
  code: string;
  createdAt: number;
  accepted: boolean;
};

export type SocialSnapshot = {
  me: FriendIdentity | null;
  friends: FriendView[];
  invites: OutgoingInvite[];
  messages: FriendMessage[];
};

export type BlendMember = FriendIdentity;

/** A blend is a playlist several people own and add to. */
export type Blend = {
  id: string;
  name: string;
  owner: string;
  members: BlendMember[];
  tracks: Track[];
  createdAt: number;
  updatedAt: number;
};

export const emptySocialSnapshot: SocialSnapshot = {
  me: null,
  friends: [],
  invites: [],
  messages: [],
};
