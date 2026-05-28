/*
  PM2 Ecosystem Configuration
*/

module.exports = {
  apps: [

    {
      name: 'backend',

      cwd: '/srv/tiendita/backend',

      script: 'node',

      args: 'dist/src/main.js',

      env: {

        NODE_ENV: 'production',

        GIT_HASH:
          process.env.GIT_HASH || 'dev',

        BUILD_TIME:
          process.env.BUILD_TIME || new Date().toISOString(),

        CORS_ORIGINS:
          'http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5177,http://192.168.1.86:5173,http://192.168.1.86:5174,http://192.168.1.86:5175,http://192.168.1.86:5177,http://192.168.1.86:5184',

        SEED_ADMIN_EMAIL:
          'admin@tiendita.com',

        SEED_ADMIN_PASSWORD:
          'Geografia161321_',
      },

      restart_delay: 3000,
      max_restarts: 10,
      watch: false,
      kill_timeout: 5000,
    },

    {
      name: 'admin',

      cwd: '/srv/tiendita/frontend/admin',

      script: 'npx',

      args: 'vite preview --host --port 5173',

      env: {
        NODE_ENV: 'production',
      },
    },

    {
      name: 'driver',

      cwd: '/srv/tiendita/frontend/driver',

      script: 'npx',

      args: 'vite preview --host --port 5174',

      env: {
        NODE_ENV: 'production',
      },
    },

    {
      name: 'support',

      cwd: '/srv/tiendita/frontend/support',

      script: 'npx',

      args: 'vite preview --host --port 5176',

      env: {
        NODE_ENV: 'production',
      },
    },

    {
      name: 'tracking',

      cwd: '/srv/tiendita/frontend/tracking',

      script: 'npx',

      args: 'vite preview --host --port 5177',
    },

    {
      name: 'agent',

      cwd: '/srv/tiendita/agent',

      script: 'node',

      args: 'agent.js',

      env: {
        NODE_ENV: 'production',
      },
    },
  ],
}
