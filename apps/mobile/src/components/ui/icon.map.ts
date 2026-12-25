/** Logical icon names mapped to iOS SF Symbols and Android symbols. */
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';

export type IconName =
  | 'album'
  | 'artist'
  | 'back'
  | 'check'
  | 'checkCircle'
  | 'chevronDown'
  | 'chevronRight'
  | 'clock'
  | 'close'
  | 'copy'
  | 'delete'
  | 'dragHandle'
  | 'download'
  | 'edit'
  | 'equalizer'
  | 'error'
  | 'filter'
  | 'heart'
  | 'heartFilled'
  | 'history'
  | 'home'
  | 'inbox'
  | 'info'
  | 'lock'
  | 'lockOpen'
  | 'lyrics'
  | 'more'
  | 'moreVert'
  | 'music'
  | 'moon'
  | 'next'
  | 'palette'
  | 'pause'
  | 'play'
  | 'playlistAdd'
  | 'plus'
  | 'previous'
  | 'queue'
  | 'queuePlayNext'
  | 'refresh'
  | 'repeat'
  | 'search'
  | 'settings'
  | 'share'
  | 'shuffle'
  | 'sort'
  | 'sparkles'
  | 'star'
  | 'starFilled'
  | 'sun'
  | 'timer'
  | 'tune'
  | 'warning';

export interface IconGlyph {
  ios: SFSymbol;
  android: AndroidSymbol;
}

export const iconMap: Record<IconName, IconGlyph> = {
  album: { ios: 'square.stack', android: 'album' },
  artist: { ios: 'music.mic', android: 'artist' },
  back: { ios: 'chevron.left', android: 'arrow_back' },
  check: { ios: 'checkmark', android: 'check' },
  checkCircle: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  chevronDown: { ios: 'chevron.down', android: 'expand_more' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right' },
  clock: { ios: 'clock', android: 'schedule' },
  close: { ios: 'xmark', android: 'close' },
  copy: { ios: 'doc.on.doc', android: 'content_copy' },
  delete: { ios: 'trash', android: 'delete' },
  dragHandle: { ios: 'line.3.horizontal', android: 'drag_handle' },
  download: { ios: 'arrow.down.circle', android: 'download' },
  edit: { ios: 'pencil', android: 'edit' },
  equalizer: { ios: 'waveform', android: 'equalizer' },
  error: { ios: 'exclamationmark.triangle', android: 'error' },
  filter: { ios: 'line.3.horizontal.decrease', android: 'filter_list' },
  heart: { ios: 'heart', android: 'favorite_border' },
  heartFilled: { ios: 'heart.fill', android: 'favorite' },
  history: { ios: 'clock.arrow.circlepath', android: 'history' },
  home: { ios: 'house.fill', android: 'home' },
  inbox: { ios: 'tray', android: 'inbox' },
  info: { ios: 'info.circle', android: 'info' },
  lock: { ios: 'lock.fill', android: 'lock' },
  lockOpen: { ios: 'lock.open.fill', android: 'lock_open' },
  lyrics: { ios: 'quote.bubble', android: 'lyrics' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
  moreVert: { ios: 'ellipsis', android: 'more_vert' },
  music: { ios: 'music.note', android: 'music_note' },
  moon: { ios: 'moon.fill', android: 'dark_mode' },
  next: { ios: 'forward.end.fill', android: 'skip_next' },
  palette: { ios: 'paintpalette.fill', android: 'palette' },
  pause: { ios: 'pause.fill', android: 'pause' },
  play: { ios: 'play.fill', android: 'play_arrow' },
  playlistAdd: { ios: 'text.badge.plus', android: 'playlist_add' },
  plus: { ios: 'plus', android: 'add' },
  previous: { ios: 'backward.end.fill', android: 'skip_previous' },
  queue: { ios: 'list.bullet', android: 'queue_music' },
  queuePlayNext: { ios: 'text.append', android: 'queue_play_next' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh' },
  repeat: { ios: 'repeat', android: 'repeat' },
  search: { ios: 'magnifyingglass', android: 'search' },
  settings: { ios: 'gearshape.fill', android: 'settings' },
  share: { ios: 'square.and.arrow.up', android: 'share' },
  shuffle: { ios: 'shuffle', android: 'shuffle' },
  sort: { ios: 'arrow.up.arrow.down', android: 'sort' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome' },
  star: { ios: 'star', android: 'star_border' },
  starFilled: { ios: 'star.fill', android: 'star' },
  sun: { ios: 'sun.max.fill', android: 'light_mode' },
  timer: { ios: 'timer', android: 'timer' },
  tune: { ios: 'slider.horizontal.3', android: 'tune' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
};
