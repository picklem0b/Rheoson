/** Logical icon names mapped to iOS SF Symbols and Android symbols. */
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';

export type IconName =
  | 'album'
  | 'artist'
  | 'back'
  | 'check'
  | 'chevronDown'
  | 'chevronRight'
  | 'clock'
  | 'close'
  | 'delete'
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
  | 'lyrics'
  | 'more'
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
  chevronDown: { ios: 'chevron.down', android: 'expand_more' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right' },
  clock: { ios: 'clock', android: 'schedule' },
  close: { ios: 'xmark', android: 'close' },
  delete: { ios: 'trash', android: 'delete' },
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
  lyrics: { ios: 'quote.bubble', android: 'lyrics' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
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
  tune: { ios: 'slider.horizontal.3', android: 'tune' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
};
