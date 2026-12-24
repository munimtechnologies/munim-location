const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');
const root = path.resolve(__dirname, '..');

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  watchFolders: [root],
  resolver: {
    // The example runs the library's TypeScript source, not the lib/ build.
    resolveRequest: (context, moduleName, platform) =>
      context.resolveRequest(
        context,
        moduleName === 'munim-location'
          ? path.join(root, 'src/index')
          : moduleName,
        platform,
      ),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
