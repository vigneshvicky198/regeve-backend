module.exports = ({ env }) => ({
  // Default host and port configuration
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1355),

  // 1. Full public URL, pulled from the PUBLIC_URL variable in .env
  url: env( 'http://localhost:1355'),

  // 2. CRITICAL: Proxy configuration to trust Nginx headers (X-Forwarded-Proto/Host)
  // This requires IS_PROXIED=true in your .env file.
  proxy: {
    koa: env.bool('IS_PROXIED', false),
  },

  app: {
    keys: env.array('APP_KEYS'),
  },
});


