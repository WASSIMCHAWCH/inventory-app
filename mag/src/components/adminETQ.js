import React, { useState, useEffect } from "react";
import axios from "axios";
import "./product.css";
import "./table.css";
import { getHost } from "../config/host";
import { useNavigate } from "react-router-dom";

// Fonction pour décoder le token JWT et récupérer le username (copiée depuis navbar.js)
function getUsernameFromToken() {
  const token = localStorage.getItem("token");
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.username || null;
  } catch (error) {
    console.error("Erreur lors du décodage du token :", error);
    return null;
  }
}

function AdminETQ() {
  const [formData, setFormData] = useState({
    code: "",
    designation: "",
    lot: "",
    qte_box: "",
    unite: "UN",
    qte_partiels: [], // Array of {qte: '', unite: 'UN'}
    num_contenant: "",
    condition_stockage: "",
    date: "",
    visa: ""
  });
  const [products, setProducts] = useState([]);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState(""); // New error state
  const [lots, setLots] = useState([]); // List of lots for selected code
  const [etiquettes, setEtiquettes] = useState([]); // All etiquettes
  const [searchQuery, setSearchQuery] = useState("");
  const [isEditing, setIsEditing] = useState(false); // New state for edit mode
  const [currentEtiquetteId, setCurrentEtiquetteId] = useState(null); // New state for current edit ID
  const navigate = useNavigate();

  const tabs = [
    { id: "product", label: "📦 Gestion Stock", path: "/produit" },
    { id: "catalog", label: "📋 Catalogue Produits", path: "/catalog" },
    { id: "users", label: "👥 Gestion Utilisateurs", path: "/users" },
    { id: "adminETQ", label: "🏷️ Etiquette", path: "/adminETQ" }
  ];
  
  const currentTab = "adminETQ";

  const handleTabChange = (path) => {
    navigate(path);
  };

  // Fetch products for auto-complete
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await axios.get(`${getHost()}/produits`);
        setProducts(response.data);
      } catch (error) {
        console.error("Error fetching products:", error);
      }
    };
    fetchProducts();
  }, []);

  // Fetch lots for selected code interne
  useEffect(() => {
    const fetchLots = async () => {
      if (formData.code) {
        try {
          const response = await axios.get(`${getHost()}/data`);
          // Filter articles with the selected code
          const filtered = response.data.filter(article => article.code === formData.code);
          const uniqueLots = Array.from(new Set(filtered.map(article => article.lot)));
          setLots(uniqueLots);
          // If only one lot, auto-select it
          if (uniqueLots.length === 1) {
            setFormData(prev => ({ ...prev, lot: uniqueLots[0] }));
          }
        } catch (error) {
          setLots([]);
        }
      } else {
        setLots([]);
      }
    };
    fetchLots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.code]);

  // Fetch all etiquettes
  const fetchEtiquettes = async () => {
    try {
      const response = await axios.get(`${getHost()}/etiquette`);
      setEtiquettes(response.data);
    } catch (error) {
      setEtiquettes([]);
    }
  };

  useEffect(() => {
    fetchEtiquettes();
  }, []);

  // Auto-fill visa with username from token
  useEffect(() => {
    const username = getUsernameFromToken();
    if (username) {
      setFormData((prev) => ({ ...prev, visa: username }));
    }
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      let updated = { ...prev, [name]: value };
      if (name === "code") {
        // Filter suggestions for code autocomplete
        const suggestions = products.filter((product) =>
          product.code.toLowerCase().startsWith(value.toLowerCase())
        );
        setFilteredSuggestions(suggestions);
        // Auto-fill designation if exact match
        const exactMatch = suggestions.find((product) => product.code === value);
        updated.designation = exactMatch ? exactMatch.designation : "";
        // Reset lot if code changes
        updated.lot = "";
      }
      if (name === "lot") {
        updated.lot = value;
      }
      if (name === "unite") {
        updated.unite = value;
      }
      return updated;
    });
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion) => {
    setFormData((prev) => ({
      ...prev,
      code: suggestion.code,
      designation: suggestion.designation
    }));
    setFilteredSuggestions([]);
  };

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        // Update existing 
        await axios.put(`${getHost()}/etiquette/${currentEtiquetteId}`, {
          ...formData,
          qte_partiels: formData.qte_partiels // already an array
        });
        setSuccessMessage("✅ Etiquette mise à jour !");
      } else {
        // Add new etiquette
        await axios.post(`${getHost()}/etiquette`, {
          ...formData,
          qte_partiels: formData.qte_partiels // already an array
        });
        setSuccessMessage("✅ Etiquette enregistrée !");
      }
      setTimeout(() => setSuccessMessage(""), 3000);
      resetForm(); // Reset form after successful submission
      fetchEtiquettes(); // Refresh table
    } catch (error) {
      console.error("Error submitting data:", error);
      setErrorMessage("❌ Erreur lors de l'enregistrement/mise à jour : " + (error.response?.data?.error || error.response?.data?.details || ""));
      setTimeout(() => setErrorMessage(""), 5000);
    }
  };

  // Function to reset the form
  const resetForm = () => {
    setFormData({
      code: "",
      designation: "",
      lot: "",
      qte_box: "",
      unite: "UN",
      qte_partiels: [],
      num_contenant: "",
      condition_stockage: "",
      date: "",
      visa: getUsernameFromToken() || "" // Reset visa to current user or empty
    });
    setIsEditing(false);
    setCurrentEtiquetteId(null);
    setErrorMessage(""); // Clear errors on reset
  };

  // Add a new partial quantity field
  const handleAddQtePartiel = () => {
    setFormData((prev) => ({
      ...prev,
      qte_partiels: [...prev.qte_partiels, { qte: '', unite: 'UN' }]
    }));
  };

  // Remove a partial quantity field
  const handleRemoveQtePartiel = (idx) => {
    setFormData((prev) => ({
      ...prev,
      qte_partiels: prev.qte_partiels.filter((_, i) => i !== idx)
    }));
  };

  // Handle change for partial quantity fields
  const handleQtePartielChange = (idx, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.qte_partiels];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, qte_partiels: updated };
    });
  };

  // Handle edit etiquette
  const handleEditEtiquette = (etiquette) => {
    // Parse qte_partiels if it's a string
    let parsedQtePartiels = [];
    if (typeof etiquette.qte_partiels === 'string') {
      try {
        parsedQtePartiels = JSON.parse(etiquette.qte_partiels);
      } catch (e) {
        console.error("Error parsing qte_partiels:", e);
        parsedQtePartiels = [];
      }
    } else if (Array.isArray(etiquette.qte_partiels)) {
      parsedQtePartiels = etiquette.qte_partiels;
    }

    setFormData({
      code: etiquette.code || "",
      designation: etiquette.designation || "",
      lot: etiquette.lot || "",
      qte_box: etiquette.qte_box || "",
      unite: etiquette.unite || "UN",
      qte_partiels: parsedQtePartiels,
      num_contenant: etiquette.num_contenant || "",
      condition_stockage: etiquette.condition_stockage || "",
      date: etiquette.date ? new Date(etiquette.date).toISOString().split('T')[0] : "",
      visa: etiquette.visa || ""
    });
    setIsEditing(true);
    setCurrentEtiquetteId(etiquette.id);
    window.scrollTo({ top: 0, behavior: 'smooth' }); // Scroll to top of form
  };

  // Handle delete etiquette
  const handleDeleteEtiquette = async (id) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer cette étiquette ?")) {
      try {
        await axios.delete(`${getHost()}/etiquette/${id}`);
        setSuccessMessage("✅ Etiquette supprimée !");
        setTimeout(() => setSuccessMessage(""), 3000);
        fetchEtiquettes(); // Refresh table
      } catch (error) {
        console.error("Error deleting etiquette:", error);
        setErrorMessage("❌ Erreur lors de la suppression : " + (error.response?.data?.error || error.response?.data?.details || ""));
        setTimeout(() => setErrorMessage(""), 5000);
      }
    }
  };

  // Filter etiquettes by search query
  const filteredEtiquettes = etiquettes.filter((item) =>
    Object.values(item)
      .join(" ")
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );


  const handleDownloadEtiquettes = async (id, code, lot) => {
    const res = await fetch(`${getHost()}/generate-etiquette/${id}`);
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
  
    const safeCode = code ? code.replace(/[^a-zA-Z0-9-_]/g, "_") : "etiquette";
    const safeLot = lot ? lot.replace(/[^a-zA-Z0-9-_]/g, "_") : "lot";
  
    a.href = url;
    a.download = `${safeCode}-${safeLot}.pdf`;
    a.click();
  
    window.URL.revokeObjectURL(url);
  };
  

  return (
    <div>
      {/* Modern Navigation Tabs */}
      <div className="d-flex justify-content-center mb-4 mt-3">
        <div className="p-2 bg-light rounded-pill shadow-sm">
          <div className="btn-group" role="group" aria-label="Navigation">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`btn ${tab.id === currentTab 
                  ? 'btn-primary text-white' 
                  : 'btn-light'} rounded-pill px-4 py-2 fw-bold`}
                onClick={() => handleTabChange(tab.path)}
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
      <div className="container">
        <h1 className="tracking-in-expand">🏷️ Etiquette</h1>
        <form onSubmit={handleSubmit}>
          {/* Code Interne with autocomplete */}
          <div style={{ position: "relative" }}>
            <input
              type="text"
              name="code"
              placeholder="Code Interne"
              value={formData.code}
              onChange={handleChange}
              autoComplete="off"
              required
            />
            {filteredSuggestions.length > 0 && (
              <ul className="suggestions-list">
                {filteredSuggestions.map((suggestion) => (
                  <li key={suggestion.code} onClick={() => handleSuggestionClick(suggestion)}>
                    {suggestion.code}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {/* Designation (auto) */}
          <input
            type="text"
            name="designation"
            placeholder="Désignation (auto)"
            value={formData.designation}
            readOnly
          />
          {/* Num Lot: dropdown if lots available, else input */}
          {lots.length > 0 ? (
            <select
              name="lot"
              value={formData.lot}
              onChange={handleChange}
              required
            >
              <option value="">Sélectionner un lot</option>
              {lots.map((lot) => (
                <option key={lot} value={lot}>{lot}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              name="lot"
              placeholder="Num Lot"
              value={formData.lot}
              onChange={handleChange}
              required
            />
          )}
          {/* Qté par Box with unit select */}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: 8 }}>
            <input
              type="number"
              name="qte_box"
              placeholder="Qté par Box"
              value={formData.qte_box}
              onChange={handleChange}
              min="1"
              required
              style={{ flex: 1 }}
            />
            <select
              name="unite"
              value={formData.unite}
              onChange={handleChange}
              style={{ width: '70px' }}
            >
              <option value="UN">UN</option>
              <option value="G">G</option>
            </select>
          </div>
          
          {/* N° de contenant */}
          <input
            type="text"
            name="num_contenant"
            placeholder="N° de Box"
            value={formData.num_contenant}
            onChange={handleChange}
            required
          />
          {/* (+) button below Qté par Box or Qté partiel field */}
          {formData.qte_partiels.length === 0 && (
            <div style={{ marginBottom: 8 }}>
              <button
                type="button"
                className="btn btn-outline-success"
                style={{ fontWeight: 'bold', fontSize: '1.2em', padding: '0 12px' }}
                onClick={handleAddQtePartiel}
                title="Ajouter Qté partiel"
              >
                +
              </button>
            </div>
          )}
          {/* Qté partiel field (only one allowed) */}
          {formData.qte_partiels.length === 1 && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: 8 }}>
              <input
                type="number"
                placeholder="Qté partiel"
                value={formData.qte_partiels[0].qte}
                min="1"
                required
                onChange={e => handleQtePartielChange(0, 'qte', e.target.value)}
                style={{ flex: 1, height: '38px', borderRadius: '5px', border: '1px solid #ddd', padding: '10px', fontSize: '1rem' }}
                className="form-control"
              />
              <select
                value={formData.qte_partiels[0].unite}
                onChange={e => handleQtePartielChange(0, 'unite', e.target.value)}
                style={{ width: '70px', height: '38px', borderRadius: '5px', border: '1px solid #ddd', fontSize: '1rem' }}
                className="form-select"
              >
                <option value="UN">UN</option>
                <option value="G">G</option>
              </select>
              <button
                type="button"
                className="btn btn-outline-danger"
                style={{ fontWeight: 'bold', fontSize: '1.2em', padding: '0 12px', height: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onClick={() => handleRemoveQtePartiel(0)}
                title="Supprimer Qté partiel"
              >
                ×
              </button>
            </div>
          )}
          {/* Condition de Stockage */}
          <select
            name="condition_stockage"
            value={formData.condition_stockage}
            onChange={handleChange}
            required
            style={{ marginBottom: 8 }}
          >
            <option value="">Condition de Stockage</option>
            <option value="AMB">AMB</option>
            <option value="CONG">CONG</option>
            <option value="CF">CF</option>
          </select>
          {/* Date */}
          <input
            type="date"
            name="date"
            placeholder="Date"
            value={formData.date}
            onChange={handleChange}
            required
          />
          {/* Visa (signature) */}
          <input
            type="text"
            name="visa"
            placeholder="Visa (signature)"
            value={formData.visa}
            onChange={handleChange}
            required
            readOnly // Make the field read-only
          />
          <button className="btn btn-success" type="submit">
            {isEditing ? "Modifier" : "Enregistrer"}
          </button>
          {isEditing && (
            <button 
              type="button" 
              className="btn btn-secondary ms-2" 
              onClick={resetForm}
            >
              Annuler
            </button>
          )}
        </form>
        {successMessage && (
          <div className="alert alert-success mt-2" role="alert">
            {successMessage}
          </div>
        )}
        {errorMessage && (
          <div className="alert alert-danger mt-2" role="alert">
            {errorMessage}
          </div>
        )}
      </div>
      <div className="container mt-5">
        <h2 className="tracking-in-expand">Liste des Etiquettes</h2>
        <input
          type="text"
          placeholder="Rechercher..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="search-bar"
        />
        <table className="modern-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Désignation</th>
              <th>Lot</th>
              <th>Nombre des Box</th>
              <th>Qté par Box complet</th>
              <th>Qté partiel(s)</th>
              <th>Unité</th>
              <th>Condition de Stockage</th>
              <th>Date</th>
              <th>Visa</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredEtiquettes.map((item) => (
              <tr key={item.id}>
                <td>{item.code}</td>
                <td>{item.designation}</td>
                <td>{item.lot}</td>
                <td>{item.num_contenant}</td>
                <td>{item.qte_box}</td> 
                <td>
                  {Array.isArray(item.qte_partiels)
                    ? item.qte_partiels.map((q, i) => (
                        <span key={i}>{q.qte} {q.unite}{i < item.qte_partiels.length - 1 ? ", " : ""}</span>
                      ))
                    : (() => {
                        try {
                          const arr = JSON.parse(item.qte_partiels || "[]");
                          return arr.map((q, i) => (
                            <span key={i}>{q.qte} {q.unite}{i < arr.length - 1 ? ", " : ""}</span>
                          ));
                        } catch {
                          return null;
                        }
                      })()}
                </td>
                <td>{item.unite}</td>
                <td>{item.condition_stockage}</td>
                <td>{item.date ? new Date(item.date).toLocaleDateString("fr-FR") : ""}</td>
                <td>{item.visa}</td>
                <td>
                  <button onClick={() => handleDownloadEtiquettes(item.id, item.code, item.lot)} className="btn btn-info btn-sm me-1">
                    🖨️ Télécharger  
                  </button>
                  <button onClick={() => handleEditEtiquette(item)} className="btn btn-warning btn-sm me-1">
                    ✏️ Modifier
                  </button>
                  <button onClick={() => handleDeleteEtiquette(item.id)} className="btn btn-danger btn-sm">
                    🗑️ Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>  
  );
} 

export default AdminETQ; 