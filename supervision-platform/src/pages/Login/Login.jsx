import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiEye,
  FiEyeOff,
  FiMonitor,
  FiCheckCircle,
  FiZap,
  FiFileText,
  FiAlertCircle,
} from "react-icons/fi";
import { loginService } from "../../api/services/authService";
import useToast from "../../hooks/useToast";
import Toast from "../../components/Toast/Toast";
import "./Login.scss";

const features = [
  {
    icon: <FiMonitor />,
    color: "blue",
    title: "Supervision temps réel",
    sub: "CPU, RAM, réseau — toutes vos métriques en direct",
  },
  {
    icon: <FiCheckCircle />,
    color: "green",
    title: "Détection intelligente",
    sub: "Alertes automatiques selon des seuils définis",
  },
  {
    icon: <FiZap />,
    color: "amber",
    title: "Actions correctives",
    sub: "Redémarrage et intervention à distance",
  },
  {
    icon: <FiFileText />,
    color: "purple",
    title: "Rapports automatiques",
    sub: "PDF hebdomadaires envoyés par email",
  },
];

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast, showToast } = useToast();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email || !password)
      return setError("Veuillez remplir tous les champs.");
    setLoading(true);
    try {
      const result = await loginService(email, password);
      showToast(result.message, "success");
      setTimeout(() => navigate("/"), 600);
    } catch (err) {
      setError(err.message);
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* GAUCHE */}
      <div className="login-left">
        <div className="ll-logo">NET-CTRL</div>
        <h1 className="ll-title">
          Supervision réseau
          <br />
          intelligente
        </h1>
        <p className="ll-sub">
          Plateforme complète de monitoring et de gestion des infrastructures
          réseau en entreprise.
        </p>
        <div className="features">
          {features.map((f, i) => (
            <div key={i} className="feature">
              <div className={`feature-icon fi-${f.color}`}>{f.icon}</div>
              <div className="feature-text">
                <strong>{f.title}</strong>
                <span>{f.sub}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* DROITE */}
      <div className="login-right">
        <div className="login-box">
          <h2 className="lb-title">Connexion</h2>
          <p className="lb-sub">Accédez à votre espace d'administration</p>

          {error && (
            <div className="error-box">
              <FiAlertCircle />
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} autoComplete="off">
            <div className="form-group">
              <label className="form-label">Adresse email</label>
              <input
                className="form-input"
                type="text"
                placeholder="admin@netctrl.bj"
                value={email}
                autoComplete="off"
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mot de passe</label>
              <div className="input-wrap">
                <input
                  className="form-input"
                  type={showPwd ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  autoComplete="new-password"
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPwd((s) => !s)}
                >
                  {showPwd ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </div>

            <div className="forgot">Mot de passe oublié ?</div>

            <button
              type="submit"
              className={`btn-login ${loading ? "btn-loading" : ""}`}
              disabled={loading}
            >
              {loading ? "Connexion..." : "Se connecter"}
            </button>
          </form>
          <div className="login-hint">
            <span>Démo : </span>
            <code>ak@netctrl.bj</code> / <code>admin123</code>
          </div>

          <div className="login-footer">
            IFRI-UAC · Projet de mémoire 2025-2026
          </div>
          <div className="login-version">NET-CTRL v1.0.0</div>
        </div>
      </div>

      <Toast toast={toast} />
    </div>
  );
}
