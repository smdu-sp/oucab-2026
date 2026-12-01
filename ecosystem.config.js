module.exports = {
  apps: [
    {
      name: "oucab",
      script: "node_modules/.bin/next",
      args: "start -p 3080",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      // Next.js carrega .env.production automaticamente (cwd + NODE_ENV=production).
      env: {
        NODE_ENV: "production",
      },
      max_memory_restart: "500M",
    },
  ],
};
