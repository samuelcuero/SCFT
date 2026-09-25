module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^@sctf/database$': '<rootDir>/../../../packages/database/src/index.ts',
    '^@sctf/shared-types$': '<rootDir>/../../../packages/shared-types/src/index.ts',
  },
};
