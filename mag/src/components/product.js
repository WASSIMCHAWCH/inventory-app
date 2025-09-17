import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./product.css";
import "./animista.css";
import "./table.css";
import { getHost } from "../config/host";

function Produit() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    code: "",
    designation: "",
    lot: "",
    quantite_recu: "",
    unite: "",
    quantite_restant: "",
    date_presemption: "",
    date_controle: "",
    date_rcp: "",
    status: "quarantaine",
    condition_stockage: "",
  });
  
  const [dataList, setDataList] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [editId, setEditId] = useState(null);
  const [products, setProducts] = useState([]);

  // Navigation tabs
  const tabs = [
    { id: "product", label: "📦 Gestion Stock", path: "/produit" },
    { id: "catalog", label: "📋 Catalogue Produits", path: "/catalog" },
    { id: "users", label: "👥 Gestion Utilisateurs", path: "/users" },
    { id: "adminETQ", label: "🏷️ Etiquette", path: "/adminETQ" }
  ];
  
  const currentTab = "product";

  const handleTabChange = (path) => {
    navigate(path);
  };

  const fetchData = async () => {
    try {
      const response = await axios.get(`${getHost()}/data`);
      setDataList(response.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${getHost()}/produits`);
      setProducts(response.data);
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
  
    setFormData((prev) => {
      const updatedData = {
        ...prev,
        [name]: ['unite', 'status'].includes(name) ? value : value.toUpperCase(),  // Don't convert unite and status to uppercase
      };
  
      // Mettre à jour quantite_restant lorsque quantite_recu change
      if (name === "quantite_recu") {
        updatedData.quantite_restant = value;
      }
  
      return updatedData;
    });
  
    if (name === "code") {
      const exactMatch = products.find(product => 
        product.code.toLowerCase() === value.toLowerCase()
      );
      
      if (exactMatch) {
        setFormData(prev => ({
          ...prev,
          designation: exactMatch.designation,
        }));
      }
    }
  };

  const formatDateForMySQL = (date) => {
    if (!date) return null; // If date is empty, return NULL
    
    // Handle the case where date might be invalid
    const d = new Date(date);
    if (isNaN(d.getTime())) return null;
    
    return d.toISOString().split('T')[0]; // Keep only YYYY-MM-DD
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Format dates for backend
      const formattedData = {
        ...formData,
        date_presemption: formatDateForMySQL(formData.date_presemption),
        date_controle: formatDateForMySQL(formData.date_controle),
        date_rcp: formatDateForMySQL(formData.date_rcp),
      };

      if (editId) {
        await axios.put(`${getHost()}/data/${editId}`, formattedData);
        setEditId(null);
      } else {
        if (formData.designation.length > 2) {
          await axios.post(`${getHost()}/data/admin`, formattedData);
        } else {
          alert("La désignation doit contenir au moins 2 caractères.");
        }
      }
      fetchData();
      setFormData({
        code: "",
        designation: "",
        lot: "",
        quantite_recu: "",
        quantite_restant: "",
        date_presemption: "",
        date_controle: "",
        date_rcp: "",
        status: "quarantaine",
        condition_stockage: "",
      });
    } catch (error) {
      console.error("Error submitting data:", error);
      alert("Erreur lors de l'enregistrement: " + error.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet article?")) {
      return;
    }
    
    try {
      await axios.delete(`${getHost()}/data/${id}`);
      fetchData();
    } catch (error) {
      console.error("Error deleting data:", error);
      alert("Erreur lors de la suppression: " + error.message);
    }
  };

  const handleEdit = (item) => {
    // Ensure dates are properly formatted for input fields
    const editItem = {
      ...item,
      date_presemption: item.date_presemption ? item.date_presemption.split('T')[0] : "",
      date_controle: item.date_controle ? item.date_controle.split('T')[0] : "",
      date_rcp: item.date_rcp ? item.date_rcp.split('T')[0] : "",
    };
    
    setFormData(editItem);
    setEditId(item.id);
  };

  const filteredData = dataList.filter((item) =>
    Object.values(item)
      .join(" ")
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  function formatQuantite(value, unite) {
    if (value == null) return "";
    if (unite === 'UN') {
      return Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 0 });
    }
    return Number(value).toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  }

  return (
    <div className="container">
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

      <h1 className="tracking-in-expand">Gestion De Stock</h1>
      <form onSubmit={handleSubmit} className="mb-4">
        <div className="row g-2">
          <div className="col-md-2">
            <label className="form-label">Code</label>
            <input type="text" name="code" placeholder="Code" value={formData.code} onChange={handleChange} autoComplete="off" required className="form-control" />
          </div>
          <div className="col-md-2">
            <label className="form-label">Désignation</label>
            <input type="text" name="designation" placeholder="Désignation" value={formData.designation} onChange={handleChange} required className="form-control" />
          </div>
          <div className="col-md-1">
            <label className="form-label">Lot</label>
            <input type="text" name="lot" placeholder="Lot" value={formData.lot} onChange={handleChange} required className="form-control" />
          </div>
          <div className="col-md-1">
            <label className="form-label">Qté Reçue</label>
            <input type="number" name="quantite_recu" placeholder="Quantité Reçue" value={formData.quantite_recu} onChange={handleChange} min="0.001" step="0.001" required className="form-control" />
          </div>
          <div className="col-md-1">
            <label className="form-label">Unité</label>
            <select name="unite" value={formData.unite} onChange={handleChange} required className="form-select">
              <option value="">Unité</option>
              <option value="Gr">Gr</option>
              <option value="Kg">Kg</option>
              <option value="Un">Un</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label">Condition de Stockage</label>
            <select name="condition_stockage" value={formData.condition_stockage || ''} onChange={handleChange} required className="form-select">
              <option value="">Condition de Stockage</option>
              <option value="AMB">AMB</option>
              <option value="CONG">CONG</option>
              <option value="CF">CF</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label">Date Réception</label>
            <input type="date" name="date_rcp" placeholder="Date Réception" value={formData.date_rcp || ""} onChange={handleChange} required className="form-control" />
          </div>
          <div className="col-md-1">
            <label className="form-label">Qté Restante</label>
            <input type="number" name="quantite_restant" placeholder="Quantité Restante" value={formData.quantite_restant} onChange={handleChange} min="0.001" step="0.001" required className="form-control" />
          </div>
          <div className="col-md-2">
            <label className="form-label">Date Péremption</label>
            <input type="date" name="date_presemption" placeholder="Date péremption" value={formData.date_presemption || ""} onChange={handleChange} className="form-control" />
          </div>
          <div className="col-md-2">
            <label className="form-label">Date Contrôle</label>
            <input type="date" name="date_controle" placeholder="Date Contrôle" value={formData.date_controle || ""} onChange={handleChange} className="form-control" />
          </div>
          <div className="col-md-2">
            <label className="form-label">Status</label>
            <select name="status" value={formData.status} onChange={handleChange} required className="form-select">
              <option value="quarantaine">quarantaine</option>
              <option value="accepte">accepte</option>
              <option value="ad">AD</option>
              <option value="refuse">refuse</option>
            </select>
          </div>
          <div className="col-md-1 d-flex align-items-end">
            <button className="btn btn-success w-100" type="submit">{editId ? "Modifier" : "Ajouter"}</button>
          </div>
        </div>
      </form>

      <h2 className="tracking-in-expand">Liste des articles</h2>
      <input type="text" placeholder="Rechercher..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="search-bar" />

      {/* Data table */}
      <table className="modern-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Designation</th>
            <th>Lot</th>
            <th>Quantité Reçue</th>
            <th>Unité</th>
            <th>Condition de Stockage</th>
            <th>Date Réception</th>
            <th>Quantité Restante</th>
            <th>Date péremption</th>
            <th>Date Contrôle</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {filteredData.map((item) => {
            // Determine the status class based on the status field
            let statusClass = "";
            switch (item.status?.toLowerCase()) {
              case "accepte":
                statusClass = "accepted";
                break;
              case "ad":
                statusClass = "ad";
                break;
              case "quarantaine":
                statusClass = "quarantaine";
                break;
              case "refuse":
                statusClass = "refused";
                break;
              default:
                statusClass = "";
                break;
            }
  
            // Helper to format date as dd/mm/yyyy
            const formatDate = (dateStr) => {
              if (!dateStr || dateStr === "null" || dateStr === "1899-11-29T23:50:39.000Z") return "A Définir";
              const d = new Date(dateStr);
              if (isNaN(d.getTime())) return "A Définir";
              return d.toLocaleDateString("fr-FR");
            };

            return (
              <tr key={item.id}>
                <td>{item.code}</td>
                <td>{item.designation}</td>
                <td>{item.lot}</td>
                <td>{formatQuantite(item.quantite_recu, item.unite)}</td>
                <td>{item.unite}</td>
                <td>{item.condition_stockage}</td>
                <td>{formatDate(item.date_rcp)}</td>
                <td>{formatQuantite(item.quantite_restant, item.unite)}</td>
                <td>{formatDate(item.date_presemption)}</td>
                <td>{formatDate(item.date_controle)}</td>
                <td className={statusClass}>{
                  item.status?.toLowerCase() === 'accepte' ? 'A' :
                  item.status?.toLowerCase() === 'refuse' ? 'R' :
                  item.status?.toLowerCase() === 'quarantaine' ? 'Q' :
                  item.status?.toLowerCase() === 'ad' ? 'AD' :
                  item.status
                }</td>
                <td>
                  <button className="btn btn-info" onClick={() => handleEdit(item)}>Modifier</button>
                  <button className="btn btn-danger" onClick={() => handleDelete(item.id)}>Supprimer</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default Produit;


