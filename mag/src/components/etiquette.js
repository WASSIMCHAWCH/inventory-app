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

function Etiquette() {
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
  const [lots, setLots] = useState([]); // List of lots for selected code
  const [etiquettes, setEtiquettes] = useState([]); // All etiquettes
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  // Tab bar setup
  const tabs = [
    { id: "mouvement", label: "🛒 Réception", path: "/mouvement" },
    { id: "etiquette", label: "🏷️ Etiquette", path: "/etiquette" }
  ];
  const currentTab = "etiquette";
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
      await axios.post(`${getHost()}/etiquette`, {
        ...formData,
        qte_partiels: formData.qte_partiels // already an array
      });
      setSuccessMessage("✅ Etiquette enregistrée !");
      setTimeout(() => setSuccessMessage(""), 3000);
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
        visa: ""
      });
      fetchEtiquettes(); // Refresh table
    } catch (error) {
      setSuccessMessage("❌ Erreur lors de l'enregistrement !");
    }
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
            Enregistrer
          </button>
        </form>
        {successMessage && (
          <div className="alert alert-success mt-2" role="alert">
            {successMessage}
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
                  <button onClick={() => handleDownloadEtiquettes(item.id, item.code, item.lot)}>
                    🖨️ Télécharger PDF  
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

export default Etiquette; 