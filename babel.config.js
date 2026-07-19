module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './src',
            '@components': './src/components',
            '@screens': './src/screens',
            '@hooks': './src/hooks',
            '@services': './src/services',
            '@firebase': './src/firebase',
            '@utils': './src/utils',
            '@constants': './src/constants',
            '@theme': './src/theme',
            '@assets': './src/assets',
            '@types': './src/types',
            '@store': './src/store',
            '@context': './src/context',
            '@api': './src/api',
            '@animations': './src/animations',
          },
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};
