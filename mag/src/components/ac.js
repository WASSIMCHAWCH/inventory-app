import React, { useState, useEffect } from "react";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";
import "./cq.css";
import "./table.css";
import "./animista.css";
import { getHost } from "../config/host";


function AC() {
  const [dataList, setDataList] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [status, setStatus] = useState("");
  const [datecontrole, setdatecontrole] = useState(null);
  const [error, setError] = useState("");  // Pour afficher les erreurs de validation


  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setStatus("");
    try {
      const response = await axios.get(`${getHost()}/data`);
      setDataList(response.data);
    } catch (error) {
      console.error("Erreur de récupération des données:", error);
    }
  };

  const openPopup = (product) => {
    setSelectedProduct(product);
    setStatus(product.status || "");
    setdatecontrole(null);
    setError(""); // Réinitialise les erreurs à chaque ouverture du popup
  };

  const closePopup = () => {
    setSelectedProduct(null);
  };
  

  const formatDate = (date) => {
    if (!date) return null; // If date is empty, return NULL
    
    // Handle the case where date might be invalid
    const d = new Date(date);
    if (isNaN(d.getTime())) return null;
    
    return d.toISOString().split('T')[0]; // Keep only YYYY-MM-DD
  };

  // Helper to format date for display
  const formatDateDisplay = (dateStr) => {
    if (!dateStr || dateStr === "null" || dateStr === "1899-11-29T23:50:39.000Z") return "Défini par CQ";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "Défini par CQ";
    return d.toLocaleDateString("fr-FR");
  };

  function formatQuantite(value, unite) {
    if (value == null) return "";
    if (unite === 'UN') {
      return Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 0 });
    }
    return Number(value).toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  }

  const handleSave = async () => {
    // Validate required fields
    if (!status || !datecontrole) {
      setError("Tous les champs obligatoires doivent être remplis.");
      return;
    }
  
    // Ensure the status is "AD"
    if (status !== "AD") {
      setError("Le statut doit être 'AD'.");
      return;
    }
  
    if (!selectedProduct) return;
  
    try {
      await axios.put(`${getHost()}/AC/AD/${selectedProduct.id}`, {
        status,
        date_controle: formatDate(datecontrole),
      });
      fetchData();
      closePopup();
    } catch (error) {
      console.error("Erreur lors de la mise à jour:", error);
      setError(error.response?.data?.error || "Une erreur s'est produite.");
    }
  };

  const filteredData = dataList.filter((item) =>
    Object.values(item)
      .join(" ")
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );


  return (
    <div>
    <div className="container">
      <h1 className="tracking-in-expand" >☑️ Assurance Qualité</h1>

      {/* Barre de recherche */}
      <input
        type="text"
        placeholder="Rechercher..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="search-bar"
      />
        <h4>Cliquez sur l'article pour changer son statut (AD seulement).</h4>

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
  
              return (
                <tr key={item.id} onClick={() => openPopup(item)} style={{ cursor: "pointer" }}>
                  <td>{item.code}</td>
                  <td>{item.designation}</td>
                  <td>{item.lot}</td>
                  <td>{formatQuantite(item.quantite_recu, item.unite)}</td>
                  <td>{item.unite}</td>
                  <td>{item.condition_stockage}</td>
                  <td>{formatDateDisplay(item.date_rcp)}</td>
                  <td className="quantite-right">{formatQuantite(item.quantite_restant, item.unite)}</td>
                  <td>{formatDateDisplay(item.date_presemption)}</td>
                  <td>{formatDateDisplay(item.date_controle)}</td>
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
            {selectedProduct && selectedProduct.status === 'quarantaine' && (
        <div className="popup-overlay">
          <div className="popup">
            <h2>📜 Détails du Produit</h2>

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
              <label className="form-label"><strong>Statut :</strong></label>
              <div className="form-check">
                <input
                  type="radio"
                  className="form-check-input"
                  id="AD"
                  name="status"
                  value="AD"
                  checked={status === "AD"}
                  onChange={(e) => setStatus(e.target.value)}
                  required
                />
                <label className="form-check-label" htmlFor="AD">AD</label>
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label"><strong>Date Contrôle :</strong></label>
              <input
                type="date"
                className="form-control"
                value={datecontrole}
                onChange={(e) => setdatecontrole(e.target.value)}
                required
              />
            </div>

            {/* Affichage de l'erreur si un champ est vide */}
            {error && <div className="text-danger">{error}</div>}

            <div className="popup-buttons">
              <button className="btn btn-primary" onClick={handleSave}>Enregistrer</button>
              <button className="btn btn-danger" onClick={closePopup}>Fermer</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
export default AC;