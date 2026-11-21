"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  acceptFriendInvite,
  createFriendInvite,
  emptySocialState,
  getSocialSnapshot,
  removeFriend,
  sendFriendMessage,
  setTypingTo,
  startSocialSync,
  subscribeToSocial,
} from "@/lib/friends/client";

export function useFriends() {
  const state = useSyncExternalStore(subscribeToSocial, getSocialSnapshot, () => emptySocialState);

  useEffect(() => startSocialSync(), []);

  return {
    ...state,
    sendMessage: sendFriendMessage,
    invite: createFriendInvite,
    accept: acceptFriendInvite,
    remove: removeFriend,
    setTyping: setTypingTo,
  };
}
