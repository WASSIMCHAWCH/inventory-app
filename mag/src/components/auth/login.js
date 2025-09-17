import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { getHost } from "../../config/host";

function Login() {
  const [username, setusername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await axios.post(`${getHost()}/login`, { username, password });
      

      if (response.data.success) {
        localStorage.setItem("token", response.data.token);
        navigate("/");
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError("Erreur de connexion !");
    }
  };

  return (
    <section className="vh-100 d-flex justify-content-center align-items-center" style={{ backgroundColor: "rgba(238, 38, 131, 0.84)" }}>
        <div className="row justify-content-center">
          <div className="col-md-12">
            <div className="card shadow-lg" style={{ borderRadius: "1rem" }}>
              <div className="row g-0">
                
                {/* Image à gauche (cachée sur mobile) */}
                <div className="col-md-6 d-none d-md-block">
                  <img src="login.jpg" alt="login form" className="img-fluid h-100" style={{ borderRadius: "1rem 0 0 1rem", objectFit: "cover" }} />
                </div>

                {/* Formulaire à droite */}
                <div className="col-md-6 d-flex align-items-center">
                  <div className="card-body p-4">
                    {/* Logo */}
                    <div className="text-center mb-3">
                      <img src="cytologo.png" alt="Logo" style={{ width: "150px", height: "auto" }} />
                    </div>

                    {/* Formulaire */}
                    <form onSubmit={handleLogin}>
                      <h5 className="fw-normal mb-2 text-center" style={{ letterSpacing: "1px" }}>
                        Connectez-vous à votre compte
                      </h5>

                      <div className="form-outline mb-1">
                        <input type="text" className="form-control form-control-lg" required value={username} onChange={(e) => setusername(e.target.value)} />
                        <label className="form-label">Nom d'utilisateur</label>
                      </div>

                      <div className="form-outline mb-2">
                        <input type="password" className="form-control form-control-lg" required value={password} onChange={(e) => setPassword(e.target.value)} />
                        <label className="form-label">Mot de passe</label>
                      </div>

                      {error && <div className="alert alert-danger">{error}</div>}

                      <div className="pt-1 mb-4">
                        <button className="btn btn-dark btn-lg w-100" type="submit">Se connecter</button>
                      </div>

                      <p className="text-center">
                        Pas encore de compte ? <a href="/" style={{ color: "#393f81" }}>page view</a>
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

export default Login;





