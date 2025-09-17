import React from "react";
import { Link, useNavigate } from "react-router-dom";
import "./navbar.css";

function Navbar() {
  const navigate = useNavigate();
  const username = getUsernameFromToken(); // Récupérer le username depuis le token
  const userRole = getUserRoleFromToken(); // Récupérer le rôle depuis le token

  // Fonction de déconnexion
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const handleLogin = () => {
    handleLogout();
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-light shadow-sm">
      <div className="container-fluid">
        {/* Logo */}
        <Link className="navbar-brand" to="/produit">
          <img src="/cytologo.png" alt="Logo" className="logo" />
        </Link>

        {/* Bouton Toggle pour Mobile */}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        {/* Liens de Navigation */}
        <div className="collapse navbar-collapse justify-content-center" id="navbarNav">
          <ul className="navbar-nav">
            <li className="nav-item">
              <Link className="nav-link active" to="/">
                👀 Voir Produit
              </Link>
            </li>
            {userRole === "admin" && (
              <li className="nav-item dropdown">
                <button 
                  className="nav-link dropdown-toggle active border-0 bg-transparent" 
                  type="button"
                  id="adminDropdown" 
                  data-bs-toggle="dropdown" 
                  aria-expanded="false"
                >
                  🔧 Administration
                </button>
                <ul className="dropdown-menu" aria-labelledby="adminDropdown">
                  <li>
                    <Link className="dropdown-item" to="/produit">
                      📦 Gestion Stock
                    </Link>
                  </li>
                  <li>
                    <Link className="dropdown-item" to="/catalog">
                      📋 Catalogue Produits
                    </Link>
                  </li>
                  <li>
                    <Link className="dropdown-item" to="/users">
                      👥 Gestion Utilisateurs
                    </Link>
                  </li>
                  <li>
                    <Link className="dropdown-item" to="/adminETQ">
                    🏷️ Etiquette
                    </Link>
                  </li> 
                </ul>
              </li>
            )}
            {(userRole === "cq" || userRole === "admin") && (
              <li className="nav-item">
                <Link className="nav-link active" to="/cq">
                  🔍 CQ
                </Link>
              </li>
            )}            
            {(userRole === "ac" || userRole === "admin") && (
              <li className="nav-item">
                <Link className="nav-link active" to="/ac">
                  ☑️ AQ
                </Link>
              </li>
            )}
            {(userRole === "mag" || userRole === "admin") && (
              <li className="nav-item">
                <Link className="nav-link active" to="/mouvement">
                  🛒 Magasin
                </Link>
              </li>
            )}
          </ul>
        </div>

        {/* Nom d'utilisateur et bouton login/logout */}
        <div className="d-flex align-items-center">
          {username && (
            <div className="dropdown me-3">
              <button 
                className="btn btn-sm btn-light dropdown-toggle" 
                type="button" 
                id="userDropdown" 
                data-bs-toggle="dropdown" 
                aria-expanded="false"
              >
                👤 {username}
              </button>
              <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="userDropdown">
                <li>
                  <Link className="dropdown-item" to="/change-password">
                    🔑 Changer le mot de passe
                  </Link>
                </li>
                <li><hr className="dropdown-divider" /></li>
                <li>
                  <button 
                    className="dropdown-item text-danger" 
                    onClick={handleLogout}
                  >
                    🚪 Déconnexion
                  </button>
                </li>
              </ul>
            </div>
          )}
          {!username && (
            <button 
              className="btn btn-sm btn-primary" 
              onClick={handleLogin}
            >
              Login 🔑
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

// Fonction pour décoder le token JWT et récupérer le username
function getUsernameFromToken() {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split(".")[1])); // Décoder la partie payload
    return payload.username || null;
  } catch (error) {
    console.error("Erreur lors du décodage du token :", error);
    return null;
  }
}

// Fonction pour décoder le token JWT et récupérer le rôle
function getUserRoleFromToken() {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split(".")[1])); // Décoder la partie payload
    return payload.role || null;
  } catch (error) {
    console.error("Erreur lors du décodage du token :", error);
    return null;
  }
}

export default Navbar;





/*
<li className="nav-item">
<Link className="nav-link active" to="/produit">
  📦 Produit
</Link>
</li>
*/