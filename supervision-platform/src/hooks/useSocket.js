import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

let socketInstance = null;

export default function useSocket() {
  const socket = useRef(null);

  useEffect(() => {
    if (!socketInstance) {
      socketInstance = io("http://localhost:5000", {
        auth: {
          token: localStorage.getItem("netctrl_token"),
        },
      });

      socketInstance.on("connect", () => {
        console.log("✅ Socket connecté :", socketInstance.id);
      });

      socketInstance.on("disconnect", () => {
        console.log("❌ Socket déconnecté");
      });
    }

    socket.current = socketInstance;

    return () => {
      // on ne déconnecte pas à chaque démontage
      // la connexion reste active tant que l'app tourne
    };
  }, []);

  return socket.current;
}