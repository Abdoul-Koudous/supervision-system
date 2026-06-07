import { useEffect, useRef } from "react";
import { Terminal } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import { io } from "socket.io-client";
import "xterm/css/xterm.css";

export default function SSHTerminal({ device }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!device) return;

    // ✅ Terminal avec support couleurs complet
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
      convertEol: true,
      copyOnSelection: true,
      theme: {
        background:    "#0d1117",
        foreground:    "#c9d1d9",
        cursor:        "#58a6ff",
        black:         "#484f58",
        red:           "#ff7b72",
        green:         "#3fb950",
        yellow:        "#d29922",
        blue:          "#58a6ff",
        magenta:       "#bc8cff",
        cyan:          "#39c5cf",
        white:         "#b1bac4",
        brightBlack:   "#6e7681",
        brightRed:     "#ffa198",
        brightGreen:   "#56d364",
        brightYellow:  "#e3b341",
        brightBlue:    "#79c0ff",
        brightMagenta: "#d2a8ff",
        brightCyan:    "#56d4dd",
        brightWhite:   "#f0f6fc",
      },
    });

    // ✅ FitAddon pour adapter la taille au conteneur
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(ref.current);

    // Attend que le DOM soit prêt avant de fit
    setTimeout(() => {
      fitAddon.fit();
      term.focus();
    }, 50);

    const socket = io("http://localhost:5000");

    socket.on("connect", () => {
      console.log("🔵 SOCKET CONNECTED");

      if (!device?.ip || !device?.ssh) {
        term.write("\r\n❌ Missing SSH config\r\n");
        return;
      }

      socket.emit("ssh-connect", {
        host:     device.ip,
        username: device.ssh.username,
        password: device.ssh.password,
        port:     device.ssh.port || 22,
        cols:     term.cols,
        rows:     term.rows,
      });
    });

    // ✅ Sortie SSH → terminal
    socket.on("ssh-output", (data) => {
      term.write(data);
    });

    // ✅ Input clavier → serveur
    term.onData((data) => {
      socket.emit("ssh-input", data);
    });

    // ✅ Resize terminal → serveur
    term.onResize(({ cols, rows }) => {
      socket.emit("ssh-resize", { cols, rows });
    });

    // ✅ Resize fenêtre → refit
    const handleResize = () => fitAddon.fit();
    window.addEventListener("resize", handleResize);

    // ✅ Coller avec Ctrl+V / Cmd+V
    term.attachCustomKeyEventHandler(async (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "v") {
        try {
          const text = await navigator.clipboard.readText();
          socket.emit("ssh-input", text);
        } catch (e) {
          console.warn("Clipboard read failed:", e);
        }
        return false;
      }
      return true;
    });

    return () => {
      window.removeEventListener("resize", handleResize);
      socket.disconnect();
      term.dispose();
    };
  }, [device?.id]); // ✅ Re-mount seulement si le device change

  return <div ref={ref} style={{ height: "100%", width: "100%", padding: "4px" }} />;
}