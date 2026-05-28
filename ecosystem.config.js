/*
  PM2 Ecosystem Configuration

  All services managed centrally.
  Before restarting: export GIT_HASH BUILD_TIME
  Then: pm2 restart ecosystem.config.js --update-env
  Then: pm2 save

  Backend entry: dist/src/main.js — NOT dist/main.js.
  NestJS outputs to dist/src/ because:
    - nest-cli.json sets sourceRoot: "src"
    - tsconfig.json sets outDir: "./dist" with baseUrl: "./"
    - tsconfig.build.json excludes node_modules, test, dist
  So dist/src/main.js is the correct production entry.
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
        GIT_HASH: process.env.GIT_HASH || 'dev',
        BUILD_TIME: process.env.BUILD_TIME || new Date().toISOString(),
        CORS_ORIGINS: 'http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5177,http://192.168.1.86:5173,http://192.168.1.86:5174,http://192.168.1.86:5175,http://192.168.1.86:5177,http://192.168.1.86:5184',
      },
      env_file: '.env',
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
        GIT_HASH: process.env.GIT_HASH || 'dev',
        BUILD_TIME: process.env.BUILD_TIME || new Date().toISOString(),
      },
      restart_delay: 3000,
      max_restarts: 10,
      watch: false,
      kill_timeout: 5000,
    },
    {
      name: 'driver',
      cwd: '/srv/tiendita/frontend/driver',
      script: 'npx',
      args: 'vite preview --host --port 5174',
      env: {
        NODE_ENV: 'production',
        GIT_HASH: process.env.GIT_HASH || 'dev',
        BUILD_TIME: process.env.BUILD_TIME || new Date().toISOString(),
      },
      restart_delay: 3000,
      max_restarts: 10,
      watch: false,
      kill_timeout: 5000,
    },
    {
      name: 'support',
      cwd: '/srv/tiendita/frontend/support',
      script: 'npx',
      args: 'vite preview --host --port 5176',
      env: {
        NODE_ENV: 'production',
        GIT_HASH: process.env.GIT_HASH || 'dev',
        BUILD_TIME: process.env.BUILD_TIME || new Date().toISOString(),
      },
      restart_delay: 3000,
      max_restarts: 10,
      watch: false,
      kill_timeout: 5000,
    },
    {
      name: 'tracking',
      cwd: '/srv/tiendita/frontend/tracking',
      script: 'npx',
      args: 'vite preview --host --port 5177',
      restart_delay: 3000,
      max_restarts: 10,
      watch: false,
      kill_timeout: 5000,
    },
    {
      name: 'agent',
      cwd: '/srv/tiendita/agent',
      script: 'node',
      args: 'agent.js',
      env: {
        NODE_ENV: 'production',
      },
      restart_delay: 3000,
      max_restarts: 10,
      watch: false,
      kill_timeout: 5000,
    },
  ],
}
