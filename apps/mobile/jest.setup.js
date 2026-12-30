jest.mock('react-native-worklets', () => ({
  ...require('react-native-worklets/lib/module/mock'),
  isUIRuntime: () => false,
}));
