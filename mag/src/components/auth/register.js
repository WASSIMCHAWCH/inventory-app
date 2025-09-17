import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./register.css"; // Assurez-vous d'ajouter un fichier CSS pour le style
import { getHost } from "../../config/host";

function Register() {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirm_password: "",
    role: "",
  });

  const [error, setError] = useState("");
  const navigate = useNavigate(); // Pour la redirection après inscription

  // Gestion du changement des champs du formulaire
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Soumission du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Vérifier si les mots de passe correspondent
    if (formData.password !== formData.confirm_password) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    // Vérifier si tous les champs sont remplis
    if (!formData.username || !formData.email || !formData.password || !formData.role) {
      setError("❌ Tous les champs doivent être remplis.");
      return;
    }

    try {
        const response = await axios.post(`${getHost()}/register`, formData);
          if (response.data.success) {
            alert("✅ Inscription réussie !");
            navigate("/login"); // Redirection vers la page de connexion
          } else {
            setError(response.data.message || "Erreur lors de l'inscription.");
          }
        } catch (error) {
          console.error("Erreur:", error);
          setError("Une erreur est survenue. Veuillez réessayer.");
        }
    };

  return (
    <section className="d-flex justify-content-center align-items-center" style={{ backgroundColor: "rgba(238, 38, 131, 0.84)" }}>
        <div className="row justify-content-center">
          <div className="col-md-14">
            <div className="card shadow-lg" style={{ borderRadius: "1rem" }}>
              <div className="row g-10">

                {/* Image à gauche (cachée sur mobile) */}
                <div className="col-md-5 d-none d-md-block">
                  <img src="r.jpg" alt="login form" className="img-fluid h-100" style={{ borderRadius: "1rem 0 0 1rem", objectFit: "cover" }} />
                </div>
                {/* Formulaire à droite */}
                <div className="col-md-6 col-lg-7 d-flex align-items-center">
                  <div className="card-body p-1 p-lg-3 text-black">
                    <div className="text-center mb-1">
                      <img src="cytologo.png" alt="Logo" style={{ width: "150px", height: "auto" }} />
                    </div>
                    <form onSubmit={handleSubmit}>
                      <h5 className="fw-normal mb-1 pb-1" style={{ letterSpacing: "1px" }}>
                        Créer un nouveau compte
                      </h5>
                      {/* Nom d'utilisateur */}
                      <div className="form-outline mb-1">
                        <input
                          type="text"
                          name="username"
                          className="form-control form-control-lg"
                          value={formData.username}
                          onChange={handleChange}
                          required
                        />
                        <label className="form-label">Nom d'utilisateur</label>
                      </div>
                      {/* Email */}
                      <div className="form-outline mb-1">
                        <input
                          type="email"
                          name="email"
                          className="form-control form-control-lg"
                          value={formData.email}
                          onChange={handleChange}
                          required
                        />
                        <label className="form-label">Adresse Email</label>
                      </div>
                      {/* Mot de passe */}
                      <div className="form-outline mb-1">
                        <input
                          type="password"
                          name="password"
                          className="form-control form-control-lg"
                          value={formData.password}
                          onChange={handleChange}
                          required
                        />
                        <label className="form-label">Mot de passe</label>
                      </div>
                      {/* Confirmation du mot de passe */}
                      <div className="form-outline mb-1">
                        <input
                          type="password"
                          name="confirm_password"
                          className="form-control form-control-lg"
                          value={formData.confirm_password}
                          onChange={handleChange}
                          required
                        />
                        <label className="form-label">Confirmer le mot de passe</label>
                      </div>
                      {/* Sélection du rôle */}
                      <div className="form-outline mb-1">
                        <select
                          name="role"
                          className="form-select form-control-lg"
                          value={formData.role}
                          onChange={handleChange}
                          required
                        >
                          <option value="" disabled>Choisir un rôle</option>
                          <option value="admin">Admin</option>
                          <option value="cq">CQ</option>
                          <option value="mag">MAG</option>
                          <option value="ac">AC</option>
                        </select>
                      </div>
                      {/* Affichage des erreurs */}
                      {error && <div className="alert alert-danger">{error}</div>}
                      {/* Bouton d'inscription */}
                      <div className="pt-1 mb-2">
                        <button className="btn btn-dark btn-lg btn-block" type="submit">
                          S'inscrire
                        </button>
                      </div>
                      <p>
                        Déjà un compte ? <a href="/login" style={{ color: "#393f81" }}>Se connecter</a>
                      </p>
                    </form>
                  </div>
                </div>
              </div>
            </div>
        </div>
      </div>
    </section>
  );
}

export default Register;




