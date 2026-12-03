module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...config.plugins,
    [
      'expo-build-properties',
      {
        ios: {
          deploymentTarget: '16.4',
        },
      },
    ],
  ],
});
