export default async function Monitoring() {

  let stores = []

  try {

    const response =
      await fetch(
        'http://192.168.1.86:3000/stores'
      )

    stores =
      await response.json()

  } catch (err) {

    console.error(err)
  }

  function isOffline(lastSeen) {

    const last =
      new Date(lastSeen).getTime()

    const now =
      Date.now()

    const diffSeconds =
      (now - last) / 1000

    return diffSeconds > 90
  }

  return `

    <div
      style="
        padding:20px;
      "
    >

      <h2
        style="
          color:#60A5FA;
          margin-bottom:20px;
        "
      >
        📡 Monitoring
      </h2>

      <div
        style="
          display:grid;
          gap:20px;
        "
      >

        ${stores.map(store => {

          const offline =
            isOffline(
              store.lastSeen
            )

          return `

            <div

              style="
                background:
                  ${offline
                    ? '#3A0B0B'
                    : '#111827'
                  };

                border:2px solid
                  ${offline
                    ? '#EF4444'
                    : '#374151'
                  };

                border-radius:16px;

                padding:20px;

                color:white;
              "
            >

              <div style="
                display:flex;
                justify-content:space-between;
                align-items:center;
                margin-bottom:20px;
              ">

                <div style="
                  font-size:24px;
                  font-weight:bold;
                ">
                  🏪 ${store.storeId}
                </div>

                <div style="
                  font-weight:bold;
                  color:
                    ${offline
                      ? '#EF4444'
                      : '#10B981'
                    };
                ">
                  ${offline
                    ? '🔴 OFFLINE'
                    : '🟢 ONLINE'
                  }
                </div>

              </div>

              <div>🌐 IP: ${store.ip || 'N/A'}</div>
              <div>⚙️ Backend: ${store.backendStatus}</div>
              <div>🖥️ Admin: ${store.adminStatus}</div>
              <div>🛵 Driver: ${store.driverStatus}</div>

              <div>
                🧠 CPU:
                ${Number(
                  store.cpuUsage || 0
                ).toFixed(2)}%
              </div>

              <div>
                💾 RAM:
                ${(
                  Number(
                    store.memoryUsed || 0
                  ) / 1024 / 1024
                ).toFixed(0)}
                MB
              </div>

              <div>
                ⏱️ Uptime:
                ${Math.floor(
                  (store.uptime || 0) / 60
                )}
                min
              </div>

              <div style="
                margin-top:10px;
                opacity:0.7;
                font-size:12px;
              ">
                Last Seen:
                ${store.lastSeen}
              </div>

              <div style="
                margin-top:20px;
                display:flex;
                gap:10px;
                flex-wrap:wrap;
              ">

                <button
                  onclick="
                    showLogs(
                      'backend'
                    )
                  "

                  style="
                    background:#374151;
                    color:white;
                    border:none;
                    padding:10px 14px;
                    border-radius:10px;
                    cursor:pointer;
                  "
                >
                  📜 Backend Logs
                </button>

                <button
                  onclick="
                    showLogs(
                      'admin'
                    )
                  "

                  style="
                    background:#4B5563;
                    color:white;
                    border:none;
                    padding:10px 14px;
                    border-radius:10px;
                    cursor:pointer;
                  "
                >
                  📜 Admin Logs
                </button>

                <button
                  onclick="
                    showLogs(
                      'driver'
                    )
                  "

                  style="
                    background:#6B7280;
                    color:white;
                    border:none;
                    padding:10px 14px;
                    border-radius:10px;
                    cursor:pointer;
                  "
                >
                  📜 Driver Logs
                </button>

              </div>

            </div>

          `
        }).join('')}

      </div>

    </div>

  `
}
