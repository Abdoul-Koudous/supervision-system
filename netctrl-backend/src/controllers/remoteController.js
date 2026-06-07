const sshSessions = {
  "SRV-PRINCIPAL": [
    { type: "ok",  text: "Connected to 192.168.1.10 via SSH" },
    { type: "out", text: "Welcome to Ubuntu 22.04.3 LTS" },
    { type: "gap" },
    { type: "cmd", prompt: "admin@SRV-PRINCIPAL:~$", cmd: "top -bn1 | grep \"Cpu(s)\"" },
    { type: "out", text: "%Cpu(s): 87.3 us,  2.1 sy,  0.0 ni,  9.8 id" },
    { type: "cmd", prompt: "admin@SRV-PRINCIPAL:~$", cmd: "free -h" },
    { type: "out", text: "Mem:  15Gi  13Gi  1.2Gi  0.0B  0.7Gi  1.3Gi" },
  ],
  "SRV-BACKUP": [
    { type: "ok",  text: "Connected to 192.168.1.11 via SSH" },
    { type: "out", text: "Welcome to Ubuntu 22.04.3 LTS" },
    { type: "gap" },
    { type: "cmd", prompt: "admin@SRV-BACKUP:~$", cmd: "df -h /" },
    { type: "out", text: "Filesystem  Size  Used  Avail Use% Mounted" },
    { type: "out", text: "/dev/sda1   500G  465G   35G  93% /" },
    { type: "cmd", prompt: "admin@SRV-BACKUP:~$", cmd: "uptime" },
    { type: "out", text: " 14:22:01 up 12 days, 3:41, 1 user, load average: 0.42" },
  ],
  "RTR-CORE": [
    { type: "ok",  text: "Connected to 192.168.1.1 via SSH" },
    { type: "gap" },
    { type: "cmd", prompt: "admin@RTR-CORE:~$", cmd: "show interfaces status" },
    { type: "out", text: "Gi0/0  connected   100  a-full a-100 RJ45" },
    { type: "out", text: "Gi0/1  connected   100  a-full a-100 RJ45" },
    { type: "cmd", prompt: "admin@RTR-CORE:~$", cmd: "show version | grep uptime" },
    { type: "out", text: "Router uptime is 5 days, 14 hours, 22 minutes" },
  ],
  "PC-ADMIN": [
    { type: "ok",  text: "Connected to 192.168.1.50 via SSH" },
    { type: "gap" },
    { type: "cmd", prompt: "admin@PC-ADMIN:~$", cmd: "ps aux --sort=-%cpu | head -5" },
    { type: "out", text: "USER   PID %CPU %MEM    VSZ   RSS COMMAND" },
    { type: "out", text: "admin 1234 72.3  8.1 524288 81920 chrome" },
    { type: "out", text: "admin 1235  1.2  2.3 131072 23040 node" },
  ],
};

// GET /api/remote/session/:hostname — Récupère la session SSH d'un host
exports.getSession = async (req, res) => {
  try {
    const { hostname } = req.params;
    const session = sshSessions[hostname] || [];

    res.json({ success: true, data: session });

  } catch (err) {
    console.error("Erreur getSession:", err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};