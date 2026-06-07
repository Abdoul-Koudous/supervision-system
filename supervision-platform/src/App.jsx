import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard    from "./pages/Dashboard/Dashboard";
import Devices      from "./pages/Devices/Devices";
import Reports      from "./pages/Reports/Reports";
import Remote       from "./pages/Remote/Remote";
import Alerts       from "./pages/Alerts/Alerts";
import DeviceDetail from "./pages/DeviceDetail/DeviceDetail";
import Profile      from "./pages/Profile/Profile";
import Login        from "./pages/Login/Login";
import NotFound     from "./pages/NotFound/NotFound";
import Settings     from "./pages/Settings/Settings";
import PrivateRoute from "./utils/PrivateRoute";
import { getPreferencesService } from "./api/services/authService";
import Logs from "./pages/Logs/Logs";

export default function App() {

  // ── Appliquer le thème au démarrage ─────────────────────────────
  useEffect(() => {
    const stored = localStorage.getItem("netctrl_user");
    if (!stored) return;

    getPreferencesService()
      .then(({ data }) => {
        if (!data.dark_mode) {
          document.body.classList.add("light-mode");
        } else {
          document.body.classList.remove("light-mode");
        }
      })
      .catch(() => {});
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login"  element={<Login />}    />
        <Route path="*"       element={<NotFound />} />

        <Route path="/"        element={<PrivateRoute><Dashboard />   </PrivateRoute>} />
        <Route path="/alerts"  element={<PrivateRoute><Alerts />      </PrivateRoute>} />
        <Route path="/devices" element={<PrivateRoute><Devices />     </PrivateRoute>} />
        <Route path="/devices/:id" element={<PrivateRoute><DeviceDetail /></PrivateRoute>} />
        <Route path="/reports" element={<PrivateRoute><Reports />     </PrivateRoute>} />
        <Route path="/remote"  element={<PrivateRoute><Remote />      </PrivateRoute>} />
        <Route path="/profile" element={<PrivateRoute><Profile />     </PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute><Settings />   </PrivateRoute>} />
        <Route path="/logs" element={<PrivateRoute><Logs /></PrivateRoute>} />
      </Routes>
    </BrowserRouter>
  );
}