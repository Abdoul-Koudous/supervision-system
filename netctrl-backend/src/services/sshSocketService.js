const { Client } = require("ssh2");

function sshSocketService(io) {
  io.on("connection", (socket) => {
    console.log("🔵 SSH client connecté:", socket.id);
    let conn = null;
    let stream = null;

    socket.on("ssh-connect", (data) => {
      console.log("📥 SSH-CONNECT DATA:", data);
      const { host, username, password, port, cols, rows } = data || {};

      if (!host || !username) {
        socket.emit("ssh-output", "❌ Missing host or username\r\n");
        return;
      }
      if (!password) {
        socket.emit("ssh-output", "❌ Missing password\r\n");
        return;
      }

      if (stream) { try { stream.end(); } catch (e) {} stream = null; }
      if (conn)   { try { conn.end();   } catch (e) {} conn   = null; }

      socket.emit("ssh-output", `\r\n⏳ Connexion vers ${host}:${port || 22}...\r\n`);

      conn = new Client();

      conn.on("ready", () => {
        console.log(`✅ SSH connecté à ${host} (${username})`);
        socket.emit("ssh-output", `\r\n✅ Connecté à ${host}\r\n`);

        conn.shell(
          { term: "xterm-256color", cols: cols || 220, rows: rows || 50 },
          (err, s) => {
            if (err) {
              console.error("❌ Shell error:", err.message);
              socket.emit("ssh-output", "❌ Shell error: " + err.message + "\r\n");
              return;
            }

            stream = s;

            stream.write("export TERM=xterm-256color\n");
            stream.write("export COLORTERM=truecolor\n");
            stream.write("[ -f ~/.bashrc ] && source ~/.bashrc\n");

            stream.on("data", (chunk) => {
              socket.emit("ssh-output", chunk.toString());
            });

            stream.stderr.on("data", (chunk) => {
              socket.emit("ssh-output", chunk.toString());
            });

            stream.on("close", () => {
              console.log(`🔌 SSH stream fermé pour ${host}`);
              socket.emit("ssh-output", "\r\n🔌 Session fermée\r\n");
              if (conn) { try { conn.end(); } catch (e) {} }
            });
          }
        );
      });

      conn.on("error", (err) => {
        console.error(`❌ SSH ERROR [${host}]:`, err.message, "| level:", err.level);
        socket.emit("ssh-output", `\r\n❌ SSH error: ${err.message}\r\n`);
        socket.emit("ssh-output", `   host: ${host} | port: ${port || 22} | user: ${username}\r\n`);
      });

      conn.on("end", () => {
        console.log(`🔌 Connexion SSH terminée: ${host}`);
      });

      conn.connect({
        host,
        port:              port || 22,
        username,
        password,
        readyTimeout:      20000,
        keepaliveInterval: 10000,
        keepaliveCountMax: 3,
        algorithms: {
          kex: [
            "curve25519-sha256",
            "curve25519-sha256@libssh.org",
            "ecdh-sha2-nistp256",
            "diffie-hellman-group14-sha256",
            "diffie-hellman-group14-sha1",
            "diffie-hellman-group1-sha1",      // vieux Cisco IOS
          ],
          cipher: [
            "aes128-ctr",
            "aes192-ctr",
            "aes256-ctr",
            "aes128-gcm",
            "aes128-gcm@openssh.com",
            "aes256-gcm",
            "aes256-gcm@openssh.com",
            "3des-cbc",                        // vieux Cisco IOS
          ],
          serverHostKey: [
            "rsa-sha2-256",
            "rsa-sha2-512",
            "ssh-rsa",
            "ecdsa-sha2-nistp256",
            "ssh-ed25519",
          ],
          hmac: [
            "hmac-sha2-256",
            "hmac-sha2-512",
            "hmac-sha1",
            "hmac-sha1-96",                    // vieux Cisco IOS
          ],
        },
      });
    });

    socket.on("ssh-input", (data) => {
      if (stream) stream.write(data);
    });

    socket.on("ssh-resize", ({ cols, rows }) => {
      if (stream) {
        try {
          stream.setWindow(rows, cols, 0, 0);
          console.log(`📐 Resize: ${cols}x${rows}`);
        } catch (e) {}
      }
    });

    socket.on("disconnect", () => {
      if (stream) { try { stream.end(); } catch (e) {} stream = null; }
      if (conn)   { try { conn.end();   } catch (e) {} conn   = null; }
      console.log("🔴 SSH client déconnecté:", socket.id);
    });
  });
}

module.exports = sshSocketService;