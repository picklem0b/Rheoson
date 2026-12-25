import { fireEvent, render } from '@testing-library/react-native';

import { AppTabBar } from '@/components/layout/AppTabBar';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

const ROUTES = [
  { key: 'feed-key', name: 'index' },
  { key: 'stats-key', name: 'stats' },
  { key: 'library-key', name: 'library' },
  { key: 'search-key', name: 'search' },
];

function makeProps(overrides?: Partial<BottomTabBarProps>) {
  const emit = jest.fn(() => ({ defaultPrevented: false }));
  const navigateToTab = jest.fn();
  const descriptors = Object.fromEntries(
    ROUTES.map((route) => [
      route.key,
      { options: {}, navigation: {}, render: () => null, route },
    ]),
  );

  return {
    emit,
    navigateToTab,
    props: {
      state: { index: 0, routes: ROUTES },
      descriptors,
      emitter: { emit },
      navigateToTab,
      insets: { top: 0, left: 0, right: 0, bottom: 24 },
      ...overrides,
    } as unknown as BottomTabBarProps,
  };
}

describe('AppTabBar', () => {
  it('renders four tabs, shows the selected label, and marks the focused tab selected', async () => {
    const { props } = makeProps();
    const { getByRole, getByText, queryByText } = await render(
      <ThemeProvider initialTheme="dark">
        <AppTabBar {...props} />
      </ThemeProvider>,
    );

    expect(getByText('Feed')).toBeTruthy();
    expect(queryByText('Stats')).toBeNull();
    expect(queryByText('Library')).toBeNull();
    expect(queryByText('Search')).toBeNull();
    for (const label of ['Feed', 'Stats', 'Library', 'Search']) {
      expect(getByRole('tab', { name: label })).toBeTruthy();
    }
    expect(getByRole('tab', { name: 'Feed' }).props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
    expect(getByRole('tab', { name: 'Stats' }).props.accessibilityState).toEqual({
      selected: false,
      disabled: false,
    });
  });

  it('does not navigate when the focused tab is pressed', async () => {
    const { props, emit, navigateToTab } = makeProps();
    const { getByRole } = await render(
      <ThemeProvider initialTheme="light">
        <AppTabBar {...props} />
      </ThemeProvider>,
    );

    await fireEvent.press(getByRole('tab', { name: 'Feed' }));

    expect(emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'feed-key',
      canPreventDefault: true,
    });
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('navigates to another tab and emits long press', async () => {
    const { props, emit, navigateToTab } = makeProps();
    const { getByRole } = await render(
      <ThemeProvider initialTheme="light">
        <AppTabBar {...props} />
      </ThemeProvider>,
    );

    await fireEvent.press(getByRole('tab', { name: 'Library' }));
    expect(navigateToTab).toHaveBeenCalledWith('library-key');

    await fireEvent(getByRole('tab', { name: 'Search' }), 'longPress');
    expect(emit).toHaveBeenCalledWith({
      type: 'tabLongPress',
      target: 'search-key',
    });
  });
});
