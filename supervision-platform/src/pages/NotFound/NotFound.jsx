import { useNavigate } from "react-router-dom";
import { FiHome, FiArrowLeft } from "react-icons/fi";
import "./NotFound.scss";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="notfound-page">
      <div className="nf-code">404</div>
      <div className="nf-icon">🔌</div>
      <h1 className="nf-title">Page introuvable</h1>
      <p className="nf-sub">
        La page que vous recherchez n'existe pas ou a été déplacée.
        Vérifiez l'URL ou retournez au tableau de bord.
      </p>
      <div className="nf-btns">
        <button className="nf-btn-primary" onClick={() => navigate("/")}>
          <FiHome /> Tableau de bord
        </button>
        <button className="nf-btn-outline" onClick={() => navigate(-1)}>
          <FiArrowLeft /> Retour
        </button>
      </div>
      <div className="nf-hint">NET-CTRL · Supervision réseau</div>
    </div>
  );
}