const axios = require("axios");
const si = require("systeminformation");
const { exec } = require("child_process");

const STORE_ID = "obrera-01";

const API_URL =
  "http://192.168.1.86:3000/heartbeat";

const SERVICES = [
  "backend",
  "admin",
  "driver",
];

async function getPm2Status() {

  return new Promise((resolve) => {

    exec(
      "pm2 jlist",

      (error, stdout) => {

        if (error) {
          return resolve([]);
        }

        try {

          const parsed =
            JSON.parse(stdout);

          const apps =
            parsed.map((app) => ({

              name:
                app.name,

              status:
                app.pm2_env?.status
                || "unknown",

              restartCount:
                app.pm2_env?.restart_time
                || 0,

              memory:
                app.monit?.memory
                || 0,

              cpu:
                app.monit?.cpu
                || 0,
            }));

          resolve(apps);

        } catch {

          resolve([]);
        }
      }
    );
  });
}

async function autoHeal(pm2) {

  for (const service of SERVICES) {

    const app =
      pm2.find(
        (p) => p.name === service
      );

    if (!app) {

      console.log(
        `⚠️ Missing service: ${service}`
      );

      continue;
    }

    if (app.status !== "online") {

      console.log(
        `🚨 AUTOHEAL: restarting ${service}`
      );

      exec(
        `pm2 restart ${service}`
      );
    }
  }
}

async function buildPayload() {

  const [

    system,
    mem,
    currentLoad,
    time,
    network,
    pm2,

  ] = await Promise.all([

    si.system(),
    si.mem(),
    si.currentLoad(),
    si.time(),
    si.networkInterfaces(),
    getPm2Status(),
  ]);

  await autoHeal(pm2);

  const activeNet =
    network.find(
      (n) =>
        !n.internal
        && n.ip4
    );

  return {

    storeId:
      STORE_ID,

    hostname:
      system.hostname,

    platform:
      system.platform,

    uptime:
      time.uptime,

    memory: {

      total:
        mem.total,

      used:
        mem.used,

      free:
        mem.free,
    },

    cpu: {

      usage:
        currentLoad.currentLoad,
    },

    network: {

      ip:
        activeNet?.ip4
        || null,

      iface:
        activeNet?.iface
        || null,
    },

    pm2,

    timestamp:
      new Date().toISOString(),
  };
}

async function sendHeartbeat() {

  try {

    const payload =
      await buildPayload();

    console.log(
      "Sending heartbeat..."
    );

    const response =
      await axios.post(
        API_URL,
        payload
      );

    console.log(
      "Heartbeat sent:",
      response.status
    );

  } catch (err) {

    console.error(
      "Heartbeat failed:"
    );

    console.error(
      err.message
    );
  }
}

sendHeartbeat();

setInterval(
  sendHeartbeat,
  60000
);
