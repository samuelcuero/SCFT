const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('node:path');

const workspaceRoot = path.resolve(__dirname, '../..');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  // pnpm symlinks point into the root node_modules/.pnpm directory. Metro must
  // include those targets in its file map even when bundling an offline APK.
  watchFolders: [workspaceRoot],
  resolver: {
    nodeModulesPaths: [
      path.resolve(__dirname, 'node_modules'),
      path.resolve(workspaceRoot, 'node_modules'),
    ],
    // Keep package-local lookup for dependencies inside pnpm's virtual store.
    disableHierarchicalLookup: false,
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
