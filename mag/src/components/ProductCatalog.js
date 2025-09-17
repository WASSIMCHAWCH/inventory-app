import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./table.css";
import "./animista.css";
import { getHost } from "../config/host";

function ProductCatalog() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    id: "",
    code: "",
    designation: ""
  });

  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Navigation tabs
  const tabs = [
    { id: "product", label: "📦 Gestion Stock", path: "/produit" },
    { id: "catalog", label: "📋 Catalogue Produits", path: "/catalog" },
    { id: "users", label: "👥 Gestion Utilisateurs", path: "/users" },
    { id: "adminETQ", label: "🏷️ Etiquette", path: "/adminETQ" }
  ];
  const currentTab = "catalog";

  const handleTabChange = (path) => {
    navigate(path);
  };

  // Fetch products from the server
  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${getHost()}/produits`);
      setProducts(response.data);
    } catch (error) {
      console.error("Error fetching products:", error);
      alert("Erreur lors de la récupération des produits: " + error.message);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name === "id") {
      // For ID field: convert to uppercase and only allow letters
      const cleanValue = value.replace(/[^A-Za-z]/g, '').toUpperCase();
      setFormData({
        ...formData,
        [name]: cleanValue
      });
    } else {
      setFormData({
        ...formData,
        [name]: name === "designation" ? value : value.toUpperCase()
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (isEditing) {
        // Update existing product using code as parameter
        await axios.put(`${getHost()}/produits/${formData.code}`, {
          designation: formData.designation
        });
        alert("Produit mis à jour avec succès!");
      } else {
        // Add new product with manually entered ID
        await axios.post(`${getHost()}/produits`, {
          id: formData.id,
          code: formData.code,
          designation: formData.designation
        });
        alert("Produit ajouté avec succès!");
      }
      
      // Reset form and refresh data
      resetForm();
      fetchProducts();
    } catch (error) {
      console.error("Error submitting data:", error);
      alert("Erreur lors de l'enregistrement: " + error.message);
    }
  };

  const handleEdit = (product) => {
    setFormData({
      id: product.id,
      code: product.code,
      designation: product.designation
    });
    setIsEditing(true);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (code) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce produit?")) {
      return;
    }
    
    try {
      // Delete using code as parameter
      await axios.delete(`${getHost()}/produits/${code}`);
      fetchProducts();
      alert("Produit supprimé avec succès!");
    } catch (error) {
      console.error("Error deleting product:", error);
      alert("Erreur lors de la suppression: " + error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      id: "",
      code: "",
      designation: ""
    });
    setIsEditing(false);
    setShowForm(false);
  };

  const filteredProducts = products.filter((product) =>
    Object.values(product)
      .join(" ")
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  // Check if a code already exists (for validation)
  const isCodeUnique = (code) => {
    const existingProduct = products.find(p => p.code === code);
    return !existingProduct || (isEditing && existingProduct.code === formData.code);
  };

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

      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="tracking-in-expand">Catalogue des Produits</h1>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? "Masquer le formulaire" : "Ajouter un produit"}
        </button>
      </div>

      {showForm && (
        <div className="card mb-4 shadow-sm">
          <div className="card-header bg-primary text-white">
            <h5 className="mb-0">{isEditing ? "Modifier un produit" : "Ajouter un produit"}</h5>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label">ID</label>
                  <input
                    type="text"
                    className="form-control"
                    name="id"
                    value={formData.id}
                    onChange={handleChange}
                    readOnly={isEditing}
                    required
                    pattern="[A-Z]+"
                    maxLength={10}
                    placeholder="Ex: AC, PDR, CO"
                  />
                  <small className="form-text text-muted">
                    {isEditing ? 
                      "ID non modifiable" : 
                      "Saisir un ID en lettres majuscules (ex: AC, PDR, CO)"}
                  </small>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Code</label>
                  <input
                    type="text"
                    className="form-control"
                    name="code"
                    value={formData.code}
                    onChange={handleChange}
                    required
                    readOnly={isEditing}
                  />
                  {!isEditing && formData.code && !isCodeUnique(formData.code) && (
                    <div className="text-danger mt-1">Ce code existe déjà</div>
                  )}
                </div>
                <div className="col-md-8">
                  <label className="form-label">Désignation</label>
                  <input
                    type="text"
                    className="form-control"
                    name="designation"
                    value={formData.designation}
                    onChange={handleChange}
                    required
                    maxLength={38}
                  />
                  <div className="form-text">{formData.designation.length}/38 caractères</div>
                </div>
                <div className="col-12 mt-3">
                  <div className="d-flex gap-2">
                    <button 
                      type="submit" 
                      className="btn btn-success"
                      disabled={!isEditing && formData.code && !isCodeUnique(formData.code)}
                    >
                      {isEditing ? "Mettre à jour" : "Ajouter"}
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={resetForm}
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

      <div className="card shadow-sm">
        <div className="card-header bg-light">
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Liste des produits</h5>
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
                  <th>Code</th>
                  <th>Désignation</th>
                  <th style={{ width: "200px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center py-4">
                      Aucun produit trouvé
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr key={product.code}>
                      <td>{product.id}</td>
                      <td>{product.code}</td>
                      <td>{product.designation}</td>
                      <td>
                        <div className="d-flex gap-2">
                          <button
                            className="btn btn-sm btn-info"
                            onClick={() => handleEdit(product)}
                          >
                            Modifier
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDelete(product.code)}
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
            Total: {filteredProducts.length} produits
          </small>
        </div>
      </div>
    </div>
  );
}

export default ProductCatalog; 