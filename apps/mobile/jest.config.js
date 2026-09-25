module.exports = {
  testEnvironment: 'node',
  globals: { __DEV__: true },
  transform: { '^.+\\.(js|ts|tsx)$': 'babel-jest' },
  moduleNameMapper: {
    '^react-native-config$': '<rootDir>/test-mocks/react-native-config.js',
  },
};
