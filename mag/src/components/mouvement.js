import React, { useState, useEffect } from "react";
import axios from "axios";
import "./product.css";
import "./table.css";
import "./animista.css";
import { getHost } from "../config/host";
import { useNavigate } from "react-router-dom";



function Mouvement() {
  const [formData, setFormData] = useState({
    code: "",
    designation: "",
    lot: "",
    quantite_recu: "",
    unite: "",
    quantite_restant: "",
    date_presemption: null,
    date_rcp: null,
    status: "quarantaine",
    condition_stockage: "",
  });

  

  const [dataList, setDataList] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [editId, setEditId] = useState(null);
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [action, setAction] = useState("");
  const [to, setTo] = useState("");
  const [qte, setQte] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setsuccessMessage] = useState("");
  const [historique, setHistorique] = useState([]);

  const navigate = useNavigate();
  const tabs = [
    { id: "mouvement", label: "🛒 Réception", path: "/mouvement" },
    { id: "etiquette", label: "🏷️ Etiquette", path: "/etiquette" }
  ];
  const currentTab = "mouvement";
  const handleTabChange = (path) => {
    navigate(path);
  };

  // Fetch data from the server
  const fetchData = async () => {
    try {
      const response = await axios.get(`${getHost()}/data`);
      setDataList(response.data);
    } catch (error) {
      console.error("Erreur de récupération des données:", error);
    }
  };

  // Fetch products from the server
  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${getHost()}/produits`);
      setProducts(response.data);
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

    const fetchHistorique = async (code_article, lot) => {
      try {
        const response = await axios.get(`${getHost()}/historique`, {
          params: { code_article, lot }
        });
        
        setHistorique(response.data); // Store the fetched historical data
      } catch (error) {
        console.error('Error fetching historique:', error);
      }
    };

  useEffect(() => {
    fetchData();
    fetchProducts();
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "lot" && value.length > 7) return; // Empêche plus de 7 caractères

    setFormData((prev) => {
      const updatedData = {
        ...prev,
        [name]: name === "unite" ? value : value.toUpperCase(),
      };

      if (name === "quantite_recu") {
        updatedData.quantite_restant = value;
      }

      return updatedData;
    });

    if (name === "code") {
      const suggestions = products.filter((product) =>
        product.code.toLowerCase().startsWith(value.toLowerCase())
      );

      const exactMatch = suggestions.find((product) => product.code === value);
      setFormData((prev) => ({
        ...prev,
        designation: exactMatch ? exactMatch.designation : "",
      }));
    }
  };

  // Format date for MySQL
  const formatDateForMySQL = (date) => {
    if (!date) return null; // If date is empty, return NULL
    
    // Handle the case where date might be invalid
    const d = new Date(date);
    if (isNaN(d.getTime())) return null;
    
    return d.toISOString().split('T')[0]; // Keep only YYYY-MM-DD
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Vérification si le code existe dans la liste des produits
    const codeExists = products.some(product => product.code === formData.code);
    if (!codeExists) {
      setError("Le code n'existe pas");
      setTimeout(() => setError(''), 4000);
      return;
    }

    try {
      // Vérification si le lot existe déjà
      const lotExists = dataList.some(item => item.lot === formData.lot);
      if (!editId && lotExists) {
        setError('Le numéro de lot est déjà utilisé');
        setTimeout(() => setError(''), 4000);
        return;
      }

      // Définir la date de réception automatiquement
      const today = new Date();
      const dateReception = today.toISOString().split('T')[0];
      const datePresemption = formData.date_presemption;
      if (datePresemption && dateReception >= datePresemption) {
        setError('La date de péremption doit être supérieure à la date de réception.');
        setTimeout(() => setError(''), 4000);
        return;
      }

      if (editId) {
        // Format dates pour backend
        const formattedData = {
          ...formData,
          date_presemption: formatDateForMySQL(formData.date_presemption),
          date_rcp: dateReception,
        };
        await axios.put(`${getHost()}/data/${editId}`, formattedData);
        setEditId(null);
      } else {
        if (formData.designation.length > 2) {
          // Format dates pour backend
          const formattedData = {
            ...formData,
            date_presemption: formatDateForMySQL(formData.date_presemption),
            date_rcp: dateReception,
          };
          await axios.post(`${getHost()}/data`, formattedData);
          setsuccessMessage("✅ Article ajouté avec succès");
          setTimeout(() => setsuccessMessage(""), 3000);
          console.log("formattedData : ", formattedData);
          setFormData({
            code: "",
            designation: "",
            lot: "",
            quantite_recu: "",
            quantite_restant: "",
            date_presemption: null,
            date_rcp: null,
            status: "quarantaine",
            unite: "",
            condition_stockage: "",
          });
        } else {
          alert("La désignation doit contenir au moins 2 caractères.");
        }
      }
      fetchData();
    } catch (error) {
      console.error("Error submitting data:", error);
    }
  };


  // Open popup for selected product
  const openPopup = (product) => {
    setSelectedProduct(product);
    setAction("");
    setTo("");
    setQte("");
    setError("");
    setsuccessMessage("")
    fetchHistorique(product.code, product.lot); // Fetch historique data when popup opens
  };

  // Close popup
  const closePopup = () => {
    setSelectedProduct(null);
    setAction("");
    setTo("");
    setQte("");
    setError("");
    setsuccessMessage("")
    setHistorique([]); // Clear historique data when popup closes
  };

  // Handle save action (Livraison or Retour with the zone are selected (PROD or CQ))
  const handleSave = async () => {
    if (!to ) {
      setError("❗Veuillez sélectionner la destination (PROD OU CQ) ");
      return;
    }
    setError("");

    if (!action || qte <= 0) {
      setError("❗Veuillez sélectionner une action et entrer une quantité positive.");
      return;
    }
    setError("");
  
    try {
      // Conversion précise en nombres avec 3 décimales
      const qteNumber = parseFloat(qte).toFixed(3);
      const currentRestant = parseFloat(selectedProduct.quantite_restant).toFixed(3);
      const quantiteRecu = parseFloat(selectedProduct.quantite_recu).toFixed(3);
  
      // Calculs des totaux avec reduce pour plus de précision
      const totalLivraisons = historique
        .filter(entry => entry.action === "Livraison")
        .reduce((sum, entry) => sum + parseFloat(entry.quantite), 0)
        .toFixed(3);
  
      const totalRetours = historique
        .filter(entry => entry.action === "Retour")
        .reduce((sum, entry) => sum + parseFloat(entry.quantite), 0)
        .toFixed(3);
  
      const difference = (totalLivraisons - totalRetours).toFixed(3);
      let newQte = currentRestant;
  
      if (action === "Livraison") {
        // Validation stricte avec comparaison de nombres fixes
        if (parseFloat(currentRestant) < parseFloat(qteNumber)) {
          setError(`❗Quantité insuffisante (reste: ${currentRestant})`);
          return;
        }
        newQte = (parseFloat(currentRestant) - parseFloat(qteNumber)).toFixed(3);
      } 
      else if (action === "Retour") {
        // Double validation : différence ET stock initial
        const maxRetourPossible = Math.min(
          parseFloat(difference),
          parseFloat(quantiteRecu) - parseFloat(currentRestant)
        ).toFixed(3);
  
        if (parseFloat(qteNumber) > parseFloat(maxRetourPossible)) {
          setError(`❗Retour maximum: ${maxRetourPossible}`);
          return;
        }
        newQte = (parseFloat(currentRestant) + parseFloat(qteNumber)).toFixed(3);
      }


      // Validation finale globale
      if (newQte < 0){
          setError("❗Valeur incohérente après calcul : newQte < 0");
          return;
      }
  
      // Mise à jour de l'historique
      const historiqueData = {
        code_article: selectedProduct.code,
        lot: selectedProduct.lot,
        destination: to,
        action: action,
        quantite: parseFloat(qteNumber), // Stocker en nombre
        quantite_restante: parseFloat(newQte),
      };
  
      // Mise à jour du produit
      const updatedProduct = { 
        ...selectedProduct,
        quantite_restant: parseFloat(newQte) 
      };


      await axios.put(`${getHost()}/data/${selectedProduct.id}`, updatedProduct);
      await axios.post(`${getHost()}/historique`, historiqueData);


  
      fetchData();
      closePopup();
  
    } catch (error) {
      console.error("Erreur:", error);
      setError("❗Erreur lors de la mise à jour");
    }
    setsuccessMessage("✅ Mise à jour réussie");
  };

  // Filter data based on search query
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
        <h1 className="tracking-in-expand" >📦 réception </h1>
        <form onSubmit={handleSubmit}>
          <div className="form-row-inline">
            <input
              type="text"
              name="code"
              placeholder="Code interne"
              value={formData.code}
              onChange={handleChange}
              autoComplete="off"
              required
              className="input-small"
            />
            <input type="text" name="designation" placeholder="Désignation" value={formData.designation} readOnly className="input-medium" />
            <input type="text" name="lot" placeholder="Lot" value={formData.lot} onChange={handleChange} required minLength={7} maxLength={7} className="input-small" />
          <input 
             type="number" 
             name="quantite_recu" 
             placeholder="Quantité Reçue" 
             value={formData.quantite_recu} 
             onChange={handleChange} 
             min="0.001" 
             step="0.001" 
             required
              className="input-small"
          />
            <select name="unite" value={formData.unite} onChange={handleChange} required className="input-small">
            <option value="" >Sélectionner l'unité</option>
            <option value="g">Gr</option>
              <option value="UN">Un</option>
          </select>
            <select
              name="condition_stockage"
              value={formData.condition_stockage}
            onChange={handleChange}
            required
              style={{ marginBottom: 8 }}
              className="input-small"
            >
              <option value="">Condition de Stockage</option>
              <option value="AMB">AMB</option>
              <option value="CONG">CONG</option>
              <option value="CF">CF</option>
            </select>
            <label style={{margin: 0}}>Date PP :</label>
          <input
            type="date"
            name="date_presemption"
            placeholder="Date Presemption"
            value={formData.date_presemption}
            onBlur={(e) => (e.target.value === "" ? (e.target.type = "text") : null)}
            onChange={handleChange}
              className="input-small"
          />
            <button className="btn btn-success input-small" type="submit">
            {editId ? "Modifier" : "Ajouter"}
          </button>
          </div>
        </form>

        {error && (
          <div className="alert alert-danger mt-2" role="alert">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="alert alert-success mt-2" role="alert">
            {successMessage}
          </div>
        )}

        <h2 className="tracking-in-expand" > </h2>
        <input
          type="text"
          placeholder="Rechercher..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-bar"
        />

        <h4>Cliquer sur un article pour effectuer une livraison ou un retour entre le magasin et la production.</h4>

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
    
                // Helper to format date
                const formatDate = (dateStr) => {
                  if (!dateStr || dateStr === "null" || dateStr === "1899-11-29T23:50:39.000Z") return "A Définir";
                  const d = new Date(dateStr);
                  if (isNaN(d.getTime())) return "A Définir";
                  return d.toLocaleDateString("fr-FR");
                };
                
                return (
                  <tr key={item.id} onClick={() => openPopup(item)} style={{ cursor: "pointer" }}>
                    <td>{item.code}</td>
                    <td>{item.designation}</td>
                    <td>{item.lot}</td>
                    <td>{formatQuantite(item.quantite_recu, item.unite)}</td>
                    <td>{item.unite}</td>
                    <td>{item.condition_stockage}</td>
                    <td>{formatDate(item.date_rcp)}</td>
                    <td className="quantite-right">{formatQuantite(item.quantite_restant, item.unite)}</td>
                    <td>{formatDate(item.date_presemption)}</td>
                    <td>{formatDate(item.date_controle)}</td>
                    <td className={statusClass}>{
                      item.status?.toLowerCase() === 'accepte' ? 'A' :
                      item.status?.toLowerCase() === 'refuse' ? 'R' :
                      item.status?.toLowerCase() === 'quarantaine' ? 'Q' :
                      item.status?.toLowerCase() === 'ad' ? 'AD' :
                      item.status
                    }</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

      </div>
            {/* Popup */}
            {selectedProduct && ( selectedProduct.status === 'accepte' || selectedProduct.status === 'AD') &&  (
          <div className="popup-overlay">
            <div className="popup">
              

              <div className="mb-3">
                <label className="form-label"><strong>Code :</strong></label>
                <input type="text" className="form-control" value={selectedProduct.code} disabled />
              </div>

              <div className="mb-3">
                <label className="form-label"><strong>Désignation :</strong></label>
                <input type="text" className="form-control" value={selectedProduct.designation} disabled />
              </div>

              <div className="mb-3">
                <label className="form-label"><strong>Lot :</strong></label>
                <input type="text" className="form-control" value={selectedProduct.lot} disabled />
              </div>

              <div className="mb-3">
                <label className="form-label"><strong>Quantité Restante :</strong></label>
                <input type="text" className="form-control" value={selectedProduct.quantite_restant} disabled />
              </div>


              {/* to selection */}
              <div className="mb-3">
                <label className="form-label"><strong>To :</strong></label>
                <div className="action-checkboxes">
                  <label>
                    <input
                      type="radio"
                      name="to"
                      value="PROD"
                      checked={to === "PROD"}
                      onChange={(e) => setTo(e.target.value)}
                    />
                   📦 PROD 
                  </label><br></br>
                  <label>
                    <input
                      type="radio"
                      name="to"
                      value="CQ"
                      checked={to === "CQ"}
                      onChange={(e) => setTo(e.target.value)}
                    />
                   🔍 CQ
                  </label>
                </div>
              </div>

              {/* Action selection */}
              <div className="mb-3">
                <label className="form-label"><strong>Action :</strong></label>
                <div className="action-checkboxes">
                  <label>
                    <input
                      type="radio"
                      name="action"
                      value="Livraison"
                      checked={action === "Livraison"}
                      onChange={(e) => setAction(e.target.value)}
                    />
                   🚛 Livraison (-) 
                  </label><br></br>
                  <label>
                    <input
                      type="radio"
                      name="action"
                      value="Retour"
                      checked={action === "Retour"}
                      onChange={(e) => setAction(e.target.value)}
                    />
                   🔄 Retour (+)
                  </label>
                </div>
              </div>

              {/* Quantity input */}
              <div className="mb-3">
                <input
                  type="number"
                  className="form-control"
                  placeholder="Quantité" 
                  value={qte}
                  onChange={(e) => setQte(e.target.value)}
                  min="0.001" 
                  step="0.001" 
                  required
                />
              </div>



              {/* Popup buttons */}
              <div className="popup-buttons">
                <button className="btn btn-primary" onClick={handleSave}>
                  Enregistrer
                </button>
                <button className="btn btn-danger" onClick={closePopup}>
                  Fermer
                </button>
              </div>
              <br></br>
              {/* Error message */}
              {error && <div className="text-danger">{error}</div>}
              {successMessage && <div className="text-success">{successMessage}</div>}

              {/* Historique Table */}
              <h3>🛒Historique des Mouvements</h3>
              <table >
                <thead>
                  <tr>
                    <th>code</th>
                    <th>lot</th>
                    <th>To</th>
                    <th>action</th>
                    <th>quantite L&R</th>
                    <th>quantite restant</th>
                    <th>date L&R</th>
                  </tr>
                </thead>
                <tbody>
                  {historique.map((entry, index) => (
                    <tr key={index}>
                      <td>{entry.code_article}</td>
                      <td>{entry.lot}</td>
                      <td>{entry.destination}</td>
                      <td>{entry.action}</td>
                      <td>{entry.quantite}</td>
                      <td>{entry.quantite_restante}</td>
                      <td>{new Date(entry.date).toLocaleDateString("fr-FR")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
            </div>
            
          </div>
        )}
      </div>
  );
}

export default Mouvement;



























