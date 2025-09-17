import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { getHost } from "../config/host";
import { useNavigate } from "react-router-dom";
import "./table.css";
import "./animista.css";

function UsersManagement() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [emailRecipients, setEmailRecipients] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    id: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "mag"
  });
  const [emailFormData, setEmailFormData] = useState({
    id: "",
    email: "",
    active: true
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [activeTab, setActiveTab] = useState("users"); // 'users' or 'emails'

  // Navigation tabs
  const mainTabs = [
    { id: "product", label: "📦 Gestion Stock", path: "/produit" },
    { id: "catalog", label: "📋 Catalogue Produits", path: "/catalog" },
    { id: "users", label: "👥 Gestion Utilisateurs", path: "/users" },
    { id: "adminETQ", label: "🏷️ Etiquette", path: "/adminETQ" }
  ];
  const currentMainTab = "users";

  // Sub-tabs for users management
  const subTabs = [
    { id: "users", label: "Utilisateurs" },
    { id: "emails", label: "Destinataires Email" }
  ];

  const handleMainTabChange = (path) => {
    navigate(path);
  };

  const handleSubTabChange = (tabId) => {
    setActiveTab(tabId);
    // Reset forms when changing tabs
    setShowForm(false);
    setShowEmailForm(false);
  };

  // Fetch users from the server - wrapped in useCallback to prevent infinite loop
  const fetchUsers = useCallback(async () => {
    try {
      // Get token from localStorage
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      const response = await axios.get(`${getHost()}/users`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setUsers(response.data);
    } catch (error) {
      console.error("Error fetching users:", error);
      if (error.response && error.response.status === 401) {
        // Unauthorized, redirect to login
        navigate("/login");
      } else {
        setError(error.response?.data?.message || "Erreur lors de la récupération des utilisateurs.");
      }
    }
  }, [navigate, setError]);

  // Fetch email recipients
  const fetchEmailRecipients = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      const response = await axios.get(`${getHost()}/email-recipients`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setEmailRecipients(response.data);
    } catch (error) {
      console.error("Error fetching email recipients:", error);
      if (error.response && error.response.status === 401) {
        navigate("/login");
      } else {
        setError(error.response?.data?.message || "Erreur lors de la récupération des destinataires email.");
      }
    }
  }, [navigate, setError]);

  useEffect(() => {
    fetchUsers();
    fetchEmailRecipients();
  }, [fetchUsers, fetchEmailRecipients]);

  // Clear messages after 5 seconds
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError(null);
        setSuccess(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, success]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleEmailChange = (e) => {
    const { name, value } = e.target;
    setEmailFormData({
      ...emailFormData,
      [name]: name === "active" ? e.target.checked : value
    });
  };

  const validateUserForm = () => {
    // Clear previous errors
    setError(null);

    // Check if required fields are filled
    if (!formData.username || !formData.email || !formData.role) {
      setError("Le nom d'utilisateur, l'email et le rôle sont obligatoires.");
      return false;
    }

    // Check if email is valid
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("L'email n'est pas valide.");
      return false;
    }

    // If adding a new user, check password
    if (!isEditing) {
      if (!formData.password) {
        setError("Le mot de passe est obligatoire pour un nouvel utilisateur.");
        return false;
      }
      
      if (formData.password.length < 6) {
        setError("Le mot de passe doit contenir au moins 6 caractères.");
        return false;
      }
      
      if (formData.password !== formData.confirmPassword) {
        setError("Les mots de passe ne correspondent pas.");
        return false;
      }
    } else if (formData.password && formData.password !== formData.confirmPassword) {
      // If editing and password provided, check if passwords match
      setError("Les mots de passe ne correspondent pas.");
      return false;
    }

    return true;
  };

  const validateEmailForm = () => {
    // Clear previous errors
    setError(null);

    // Check if email is filled
    if (!emailFormData.email) {
      setError("L'adresse email est obligatoire.");
      return false;
    }

    // Check if email is valid
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailFormData.email)) {
      setError("L'adresse email n'est pas valide.");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateUserForm()) {
      return;
    }
    
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`
      };

      if (isEditing) {
        // Prepare data (only include password if it's not empty)
        const userData = {
          username: formData.username,
          email: formData.email,
          role: formData.role
        };
        
        if (formData.password) {
          userData.password = formData.password;
        }

        // Update existing user
        await axios.put(`${getHost()}/users/${formData.id}`, userData, { headers });
        setSuccess("Utilisateur mis à jour avec succès!");
      } else {
        // Add new user
        await axios.post(`${getHost()}/users`, {
          username: formData.username,
          email: formData.email,
          password: formData.password,
          role: formData.role
        }, { headers });
        setSuccess("Utilisateur ajouté avec succès!");
      }
      
      // Reset form and refresh data
      resetUserForm();
      fetchUsers();
    } catch (error) {
      console.error("Error submitting data:", error);
      setError(error.response?.data?.message || "Erreur lors de l'enregistrement de l'utilisateur.");
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateEmailForm()) {
      return;
    }
    
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`
      };

      if (isEditingEmail) {
        // Update existing email recipient
        await axios.put(
          `${getHost()}/email-recipients/${emailFormData.id}`,
          {
            email: emailFormData.email,
            active: emailFormData.active
          },
          { headers }
        );
        setSuccess("Destinataire mis à jour avec succès!");
      } else {
        // Add new email recipient
        await axios.post(
          `${getHost()}/email-recipients`,
          { email: emailFormData.email },
          { headers }
        );
        setSuccess("Destinataire ajouté avec succès!");
      }
      
      // Reset form and refresh data
      resetEmailForm();
      fetchEmailRecipients();
    } catch (error) {
      console.error("Error submitting email data:", error);
      setError(error.response?.data?.message || "Erreur lors de l'enregistrement du destinataire.");
    }
  };

  const handleEdit = (user) => {
    setFormData({
      id: user.id,
      username: user.username,
      email: user.email,
      password: "",
      confirmPassword: "",
      role: user.role
    });
    setIsEditing(true);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEmailEdit = (recipient) => {
    setEmailFormData({
      id: recipient.id,
      email: recipient.email,
      active: recipient.active === 1 || recipient.active === true
    });
    setIsEditingEmail(true);
    setShowEmailForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet utilisateur?")) {
      return;
    }
    
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      // Delete user
      await axios.delete(`${getHost()}/users/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      fetchUsers();
      setSuccess("Utilisateur supprimé avec succès!");
    } catch (error) {
      console.error("Error deleting user:", error);
      setError(error.response?.data?.message || "Erreur lors de la suppression de l'utilisateur.");
    }
  };

  const handleEmailDelete = async (id) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce destinataire?")) {
      return;
    }
    
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      // Delete email recipient
      await axios.delete(`${getHost()}/email-recipients/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      fetchEmailRecipients();
      setSuccess("Destinataire supprimé avec succès!");
    } catch (error) {
      console.error("Error deleting email recipient:", error);
      setError(error.response?.data?.message || "Erreur lors de la suppression du destinataire.");
    }
  };

  const handleToggleEmailActive = async (id, currentActive) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      // Toggle active status
      await axios.put(
        `${getHost()}/email-recipients/${id}`,
        {
          email: emailRecipients.find(r => r.id === id).email,
          active: !currentActive
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      fetchEmailRecipients();
    } catch (error) {
      console.error("Error toggling email active status:", error);
      setError(error.response?.data?.message || "Erreur lors de la modification du statut du destinataire.");
    }
  };

  const resetUserForm = () => {
    setFormData({
      id: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "mag"
    });
    setIsEditing(false);
    setShowForm(false);
  };

  const resetEmailForm = () => {
    setEmailFormData({
      id: "",
      email: "",
      active: true
    });
    setIsEditingEmail(false);
    setShowEmailForm(false);
  };

  const filteredUsers = users.filter((user) =>
    Object.values(user)
      .join(" ")
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  const filteredEmailRecipients = emailRecipients.filter((recipient) =>
    recipient.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Function to get role badge color
  const getRoleBadgeClass = (role) => {
    switch (role) {
      case "admin":
        return "bg-danger";
      case "mag":
        return "bg-primary";
      case "cq":
        return "bg-success";
      case "ac":
        return "bg-warning";
      default:
        return "bg-secondary";
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    const options = { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    };
    return new Date(dateString).toLocaleDateString('fr-FR', options);
  };

  return (
    <div className="container">
      {/* Main Navigation Tabs */}
      <div className="d-flex justify-content-center mb-4 mt-3">
        <div className="p-2 bg-light rounded-pill shadow-sm">
          <div className="btn-group" role="group" aria-label="Navigation">
            {mainTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`btn ${tab.id === currentMainTab 
                  ? 'btn-primary text-white' 
                  : 'btn-light'} rounded-pill px-4 py-2 fw-bold`}
                onClick={() => handleMainTabChange(tab.path)}
              >
                <span className="d-flex align-items-center gap-2">
                  <span className="tab-icon">{tab.label.split(' ')[0]}</span>
                  <span className="d-none d-md-inline">{tab.label.split(' ').slice(1).join(' ')}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <h1 className="tracking-in-expand mb-4">Gestion des Utilisateurs</h1>

      {/* Sub Navigation Tabs */}
      <ul className="nav nav-tabs mb-4">
        {subTabs.map((tab) => (
          <li className="nav-item" key={tab.id}>
            <button
              className={`nav-link ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => handleSubTabChange(tab.id)}
            >
              {tab.id === "users" ? "👥 " : "📧 "}
              {tab.label}
            </button>
          </li>
        ))}
      </ul>

      {/* Alert Messages */}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          {error}
          <button type="button" className="btn-close" onClick={() => setError(null)}></button>
        </div>
      )}

      {success && (
        <div className="alert alert-success alert-dismissible fade show" role="alert">
          {success}
          <button type="button" className="btn-close" onClick={() => setSuccess(null)}></button>
        </div>
      )}

      {/* Users Management Tab */}
      {activeTab === "users" && (
        <>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h2>Liste des Utilisateurs</h2>
            <button 
              className="btn btn-primary" 
              onClick={() => setShowForm(!showForm)}
            >
              {showForm ? "Masquer le formulaire" : "Ajouter un utilisateur"}
            </button>
          </div>

          {/* User Form */}
          {showForm && (
            <div className="card mb-4 shadow-sm">
              <div className="card-header bg-primary text-white">
                <h5 className="mb-0">{isEditing ? "Modifier un utilisateur" : "Ajouter un utilisateur"}</h5>
              </div>
              <div className="card-body">
                <form onSubmit={handleSubmit}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Nom d'utilisateur</label>
                      <input
                        type="text"
                        className="form-control"
                        name="username"
                        value={formData.username}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Email</label>
                      <input
                        type="email"
                        className="form-control"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">
                        {isEditing ? "Nouveau mot de passe (laisser vide pour conserver)" : "Mot de passe"}
                      </label>
                      <input
                        type="password"
                        className="form-control"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        required={!isEditing}
                      />
                      {isEditing && (
                        <small className="text-muted">
                          Laissez vide pour conserver le mot de passe actuel
                        </small>
                      )}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Confirmer le mot de passe</label>
                      <input
                        type="password"
                        className="form-control"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required={!isEditing || formData.password !== ""}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Rôle</label>
                      <select
                        className="form-select"
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                        required
                      >
                        <option value="mag">Magasinier</option>
                        <option value="admin">Administrateur</option>
                        <option value="cq">Contrôle Qualité</option>
                        <option value="ac">Assurance Qualité</option>
                      </select>
                    </div>
                    <div className="col-12 mt-3">
                      <div className="d-flex gap-2">
                        <button 
                          type="submit" 
                          className="btn btn-success"
                        >
                          {isEditing ? "Mettre à jour" : "Ajouter"}
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-secondary" 
                          onClick={resetUserForm}
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Users Table */}
          <div className="card shadow-sm">
            <div className="card-header bg-light">
              <div className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Utilisateurs</h5>
                <input
                  type="text"
                  className="form-control w-auto"
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="modern-table table table-hover mb-0">
                  <thead className="bg-light">
                    <tr>
                      <th>ID</th>
                      <th>Nom d'utilisateur</th>
                      <th>Email</th>
                      <th>Rôle</th>
                      <th>Créé le</th>
                      <th style={{ width: "200px" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center py-4">
                          Aucun utilisateur trouvé
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((user) => (
                        <tr key={user.id}>
                          <td>{user.id}</td>
                          <td>{user.username}</td>
                          <td>{user.email}</td>
                          <td>
                            <span className={`badge ${getRoleBadgeClass(user.role)} rounded-pill`}>
                              {user.role === "mag" && "Magasinier"}
                              {user.role === "admin" && "Administrateur"}
                              {user.role === "cq" && "Contrôle Qualité"}
                              {user.role === "ac" && "Assurance Qualité"}
                            </span>
                          </td>
                          <td>{formatDate(user.created_at)}</td>
                          <td>
                            <div className="d-flex gap-2">
                              <button
                                className="btn btn-sm btn-info"
                                onClick={() => handleEdit(user)}
                              >
                                Modifier
                              </button>
                              <button
                                className="btn btn-sm btn-danger"
                                onClick={() => handleDelete(user.id)}
                              >
                                Supprimer
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card-footer">
              <small className="text-muted">
                Total: {filteredUsers.length} utilisateurs
              </small>
            </div>
          </div>
        </>
      )}

      {/* Email Recipients Management Tab */}
      {activeTab === "emails" && (
        <>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h2>Gestion des Destinataires Email</h2>
            <button 
              className="btn btn-primary" 
              onClick={() => setShowEmailForm(!showEmailForm)}
            >
              {showEmailForm ? "Masquer le formulaire" : "Ajouter un destinataire"}
            </button>
          </div>

          <div className="alert alert-info mb-4">
            <i className="bi bi-info-circle-fill me-2"></i>
            Les destinataires actifs recevront des alertes par email pour les articles proches de leur date limite de contrôle (30 jours).
          </div>

          {/* Email Form */}
          {showEmailForm && (
            <div className="card mb-4 shadow-sm">
              <div className="card-header bg-primary text-white">
                <h5 className="mb-0">{isEditingEmail ? "Modifier un destinataire" : "Ajouter un destinataire"}</h5>
              </div>
              <div className="card-body">
                <form onSubmit={handleEmailSubmit}>
                  <div className="row g-3">
                    <div className="col-md-8">
                      <label className="form-label">Adresse Email</label>
                      <input
                        type="email"
                        className="form-control"
                        name="email"
                        value={emailFormData.email}
                        onChange={handleEmailChange}
                        required
                      />
                    </div>
                    {isEditingEmail && (
                      <div className="col-md-4">
                        <label className="form-label">Statut</label>
                        <div className="form-check form-switch mt-2">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            name="active"
                            checked={emailFormData.active}
                            onChange={handleEmailChange}
                            id="activeSwitch"
                          />
                          <label className="form-check-label" htmlFor="activeSwitch">
                            {emailFormData.active ? "Actif" : "Inactif"}
                          </label>
                        </div>
                      </div>
                    )}
                    <div className="col-12 mt-3">
                      <div className="d-flex gap-2">
                        <button 
                          type="submit" 
                          className="btn btn-success"
                        >
                          {isEditingEmail ? "Mettre à jour" : "Ajouter"}
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-secondary" 
                          onClick={resetEmailForm}
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Email Recipients Table */}
          <div className="card shadow-sm">
            <div className="card-header bg-light">
              <div className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Destinataires Email</h5>
                <input
                  type="text"
                  className="form-control w-auto"
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="modern-table table table-hover mb-0">
                  <thead className="bg-light">
                    <tr>
                      <th>ID</th>
                      <th>Email</th>
                      <th>Statut</th>
                      <th>Créé le</th>
                      <th style={{ width: "240px" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEmailRecipients.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-4">
                          Aucun destinataire trouvé
                        </td>
                      </tr>
                    ) : (
                      filteredEmailRecipients.map((recipient) => (
                        <tr key={recipient.id}>
                          <td>{recipient.id}</td>
                          <td>{recipient.email}</td>
                          <td>
                            <span className={`badge ${recipient.active === 1 || recipient.active === true ? 'bg-success' : 'bg-secondary'} rounded-pill`}>
                              {recipient.active === 1 || recipient.active === true ? 'Actif' : 'Inactif'}
                            </span>
                          </td>
                          <td>{formatDate(recipient.created_at)}</td>
                          <td>
                            <div className="d-flex gap-2">
                              <button
                                className="btn btn-sm btn-secondary"
                                onClick={() => handleToggleEmailActive(recipient.id, recipient.active === 1 || recipient.active === true)}
                              >
                                {recipient.active === 1 || recipient.active === true ? 'Désactiver' : 'Activer'}
                              </button>
                              <button
                                className="btn btn-sm btn-info"
                                onClick={() => handleEmailEdit(recipient)}
                              >
                                Modifier
                              </button>
                              <button
                                className="btn btn-sm btn-danger"
                                onClick={() => handleEmailDelete(recipient.id)}
                              >
                                Supprimer
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card-footer">
              <small className="text-muted">
                Total: {filteredEmailRecipients.length} destinataires
              </small>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default UsersManagement; 