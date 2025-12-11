module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Required for Reanimated to work
      'react-native-reanimated/plugin',
    ],
  };
};