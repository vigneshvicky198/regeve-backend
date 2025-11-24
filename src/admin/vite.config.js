const { mergeConfig } = require('vite');

module.exports = (config) => {
  // Important: always return the modified config
  return mergeConfig(config, {
    server: {
      // CRITICAL: This allows your external domain in development mode
      allowedHosts: [
        'api.regeve.in', 
        // You can use `true` instead of an array to allow all hosts (less secure but works)
        // allowedHosts: true 
      ],
    },
    resolve: {
      alias: {
        '@': '/src',
      },
    },
  });
};