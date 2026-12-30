/**
 * Defensive readers and walkers for untrusted InnerTube JSON.
 * YouTube response shapes change often, so parsers use these helpers to read
 * nested fields, text runs, renderers, and page types without unsafe casts.
 */
export type JsonObject = Record<string, unknown>;

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function asJsonObject(value: unknown): JsonObject | null {
  return isJsonObject(value) ? value : null;
}

export function objField(node: unknown, key: string): JsonObject | null {
  if (!isJsonObject(node)) {
    return null;
  }
  return asJsonObject(node[key]);
}

export function arrayField(node: unknown, key: string): unknown[] | null {
  if (!isJsonObject(node)) {
    return null;
  }
  const value = node[key];
  return Array.isArray(value) ? value : null;
}

export function stringField(node: unknown, key: string): string | null {
  if (!isJsonObject(node)) {
    return null;
  }
  const value = node[key];
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return null;
}

export function integerField(node: unknown, key: string): number | null {
  const raw = stringField(node, key);
  if (raw == null) {
    return null;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function objectArray(value: unknown): JsonObject[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const out: JsonObject[] = [];
  for (const item of value) {
    const object = asJsonObject(item);
    if (object) {
      out.push(object);
    }
  }
  return out;
}

/** Collects every object stored under key in depth-first order. */
export function collectObjects(root: unknown, key: string): JsonObject[] {
  const output: JsonObject[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) {
        walk(item);
      }
      return;
    }
    if (!isJsonObject(node)) {
      return;
    }
    for (const [name, child] of Object.entries(node)) {
      if (name === key && isJsonObject(child)) {
        output.push(child);
      }
      walk(child);
    }
  };
  walk(root);
  return output;
}

/** Collects nested objects for several keys, grouped in the order the keys are given. */
export function collectObjectsForKeys(root: unknown, keys: string[]): JsonObject[] {
  const found = new Map<string, JsonObject[]>();
  for (const key of keys) {
    found.set(key, []);
  }
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) {
        walk(item);
      }
      return;
    }
    if (!isJsonObject(node)) {
      return;
    }
    for (const [name, child] of Object.entries(node)) {
      if (isJsonObject(child)) {
        found.get(name)?.push(child);
      }
      walk(child);
    }
  };
  walk(root);
  return keys.flatMap((key) => found.get(key) ?? []);
}

/** Returns the first string value stored under key anywhere in the tree. */
export function findStringDeep(element: unknown, key: string): string | null {
  if (Array.isArray(element)) {
    for (const item of element) {
      const found = findStringDeep(item, key);
      if (found != null) {
        return found;
      }
    }
    return null;
  }
  if (!isJsonObject(element)) {
    return null;
  }
  const direct = stringField(element, key);
  if (direct != null) {
    return direct;
  }
  for (const child of Object.values(element)) {
    const found = findStringDeep(child, key);
    if (found != null) {
      return found;
    }
  }
  return null;
}

/** Joins text runs with no separator, then falls back to simpleText. */
export function runsText(node: unknown): string | null {
  const object = asJsonObject(node);
  if (!object) {
    return null;
  }
  const runs = objectArray(object.runs);
  if (runs.length > 0) {
    const joined = runs
      .map((run) => stringField(run, 'text') ?? '')
      .join('')
      .trim();
    if (joined) {
      return joined;
    }
  }
  const simple = stringField(object, 'simpleText')?.trim();
  return simple || null;
}

/** Reads the supported page type from a browse navigation endpoint. */
export function parsePageType(navEndpoint: JsonObject | null): string | null {
  const browse = objField(navEndpoint, 'browseEndpoint');
  if (!browse) {
    return null;
  }
  const pageType = stringField(
    objField(
      objField(browse, 'browseEndpointContextSupportedConfigs'),
      'browseEndpointContextMusicConfig',
    ),
    'pageType',
  )?.trim();
  return pageType || null;
}

export function pageTypeToItemType(pageType: string | null): string | null {
  if (!pageType) {
    return null;
  }
  if (pageType.includes('PLAYLIST')) {
    return 'playlist';
  }
  if (pageType.includes('ALBUM') || pageType.includes('AUDIOBOOK')) {
    return 'album';
  }
  if (pageType.includes('ARTIST')) {
    return 'artist';
  }
  if (pageType.includes('PODCAST_SHOW')) {
    return 'podcast';
  }
  if (pageType.includes('NON_MUSIC_AUDIO_TRACK')) {
    return 'episode';
  }
  return null;
}

export function isPlaylistBrowseEndpoint(browseEndpoint: JsonObject | null): boolean {
  if (!browseEndpoint) {
    return false;
  }
  const pageType = stringField(
    objField(
      objField(browseEndpoint, 'browseEndpointContextSupportedConfigs'),
      'browseEndpointContextMusicConfig',
    ),
    'pageType',
  );
  if (pageType != null) {
    return pageType === 'MUSIC_PAGE_TYPE_PLAYLIST';
  }
  return stringField(browseEndpoint, 'browseId')?.startsWith('VL') ?? false;
}

function actionTexts(renderer: JsonObject): string[] {
  const out: string[] = [];
  for (const endpoint of collectObjects(renderer, 'playlistEditEndpoint')) {
    for (const action of objectArray(endpoint.actions)) {
      const actionName = stringField(action, 'action') ?? '';
      out.push(actionName);
    }
  }
  return out;
}

export function isSuggestionItem(renderer: JsonObject): boolean {
  const actions = actionTexts(renderer);
  if (actions.length === 0) {
    return false;
  }
  let hasAdd = false;
  let hasRemove = false;
  for (const action of actions) {
    const upper = action.toUpperCase();
    if (upper.includes('ACTION_ADD') || upper.includes('ADD_VIDEO')) {
      hasAdd = true;
    }
    if (upper.includes('ACTION_REMOVE') || upper.includes('REMOVE_VIDEO')) {
      hasRemove = true;
    }
  }
  return hasAdd && !hasRemove;
}

const SUGGESTION_WORDS = [
  'suggestion',
  'suggested',
  'recommend',
  'vorschl',
  'empfehl',
  'sugeren',
  'sugest',
  'recommand',
  'sugger',
  'aanbevel',
  'förslag',
  'forslag',
  'suosituk',
  'рекомендац',
  'öneri',
  'सुझाव',
  '建议',
  '추천',
  'おすすめ',
  'اقتراح',
];

export function isSuggestionShelf(shelf: JsonObject): boolean {
  const targetId = stringField(shelf, 'targetId') ?? '';
  if (targetId.toLowerCase().includes('suggestion')) {
    return true;
  }

  const titleText =
    runsText(objField(shelf, 'title')) ??
    runsText(objField(objField(objField(shelf, 'header'), 'musicShelfHeaderRenderer'), 'title')) ??
    runsText(objField(objField(objField(shelf, 'header'), 'musicHeaderRenderer'), 'title'));
  if (titleText) {
    const lower = titleText.trim().toLowerCase();
    if (SUGGESTION_WORDS.some((word) => lower.includes(word))) {
      return true;
    }
  }

  const bottomEndpoint = objField(shelf, 'bottomEndpoint');
  if (bottomEndpoint) {
    const endpoint = JSON.stringify(bottomEndpoint).toLowerCase();
    if (endpoint.includes('suggestion') || endpoint.includes('suggested')) {
      return true;
    }
  }

  const contents = arrayField(shelf, 'contents') ?? arrayField(shelf, 'items');
  if (contents && contents.length > 0) {
    const songItems = contents
      .map((item) => {
        const record = asJsonObject(item);
        return record ? (objField(record, 'musicResponsiveListItemRenderer') ?? record) : null;
      })
      .filter((item): item is JsonObject => item != null)
      .filter(
        (item) =>
          objField(item, 'playlistItemData') != null ||
          arrayField(item, 'flexColumns') != null ||
          objField(item, 'playlistEditEndpoint') != null,
      );
    if (songItems.length > 0 && songItems.every(isSuggestionItem)) {
      return true;
    }
  }
  return false;
}
