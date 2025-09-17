import React, { useState, useEffect } from "react";
import axios from "axios";
import "./table.css";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import "./animista.css";
import { getHost } from "../config/host";

function ViewPage() {
  const [dataList, setDataList] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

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

  // Filter the data based on the search query
  const filteredData = dataList.filter((item) =>
    Object.values(item)
      .join(" ")
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  const exportToExcel = () => {
    let exportData = [];

    if (!fromDate || !toDate) {
      // Si aucune date n'est définie, exporter tous les articles
      exportData = dataList;
    } else {
      const from = new Date(fromDate);
      const to = new Date(toDate);

      exportData = dataList.filter((item) => {
        const itemDate = new Date(item.date_rcp);
        return itemDate >= from && itemDate <= to;
      });

      if (exportData.length === 0) {
        alert("Aucun article trouvé dans cette plage de dates.");
        return;
      }
    }

    // Convertir les données en format Excel
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Articles");

    // Générer et télécharger le fichier Excel
    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const excelBlob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });

    saveAs(excelBlob, `Liste_Articles_${fromDate || "complet"}_to_${toDate || "complet"}.xlsx`);
  };

  function formatQuantite(value, unite) {
    if (value == null) return "";
    if (unite === 'UN') {
      return Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 0 });
    }
    return Number(value).toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  }

  return (
    <div className="container">
      <h1 className="tracking-in-expand">📋 Tous les articles</h1>

      {/* Search bar */}
      <input
        type="text"
        placeholder="Search..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="search-bar"
      />

      {/* Date filter form */}
      <form>
        <div className="export-section">
          <label>From :</label>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          &nbsp; &nbsp; &nbsp;
          <label>To :</label>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          &nbsp; &nbsp;
          <button type="button" className="btn btn-success" onClick={exportToExcel}>
            ⬇️ Exporter en Excel
          </button>
        </div>
      </form>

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
              <tr key={item.id}>
                <td>{item.code}</td>
                <td >{item.designation}</td>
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
  );
}

export default ViewPage;