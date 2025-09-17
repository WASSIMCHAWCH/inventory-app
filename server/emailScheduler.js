const mysql = require("mysql2");
const nodemailer = require("nodemailer");
const cron = require("node-cron");

// 📌 Connexion à la base de données MySQL
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "gestion_articles",
});

db.connect((err) => {
  if (err) {
    console.error("❌ Erreur de connexion à MySQL:", err);
    return;
  }
  console.log("✅ Connecté à la base de données MySQL");
});

console.log("⏳ Tâche de vérification des articles programmée.");


// 📌 Configuration du transporteur pour le serveur Exchange
const transporter = nodemailer.createTransport({
  host: "10.196.0.253", // Adresse du serveur Exchange local
  port: 25, // 587 (STARTTLS) ou 465 (SSL)
  secure: false, // false pour STARTTLS, true pour SSL
  tls: { rejectUnauthorized: false }, // Accepter les certificats auto-signés
});

// 📌 Fonction pour envoyer un e-mail avec tous les articles dans un tableau
const sendEmail = (articles) => {
    // Création du tableau HTML pour les articles
    let tableRows = articles.map(article => {
      // Formatage des dates pour éviter le problème de fuseau horaire
      const formattedDateControle = article.date_controle ? new Date(article.date_controle).toLocaleDateString('fr-FR') : "Non défini";
      const formattedDatePresemption = article.date_presemption ? new Date(article.date_presemption).toLocaleDateString('fr-FR') : "Non défini";
  
      return `
        <tr>
          <td>${article.code}</td>
          <td>${article.designation}</td>
          <td>${article.lot}</td>
          <td>${article.quantite_restant}</td>
          <td>${formattedDatePresemption}</td>
          <td>${formattedDateControle}</td>
          <td>${article.status}</td>
        </tr>
      `;
    }).join("");
  
    const mailOptions = {
      from: "m.yahia@cytopharma.tn",
      to: "w.chawch@cytopharma.tn", // Remplace par l'email du destinataire
      subject: "⚠️ Alerte : Articles avec Date Limite de Contrôle Proche",
      html: `
        <h3>Articles Proches de Date Limite de Contrôle - (30 jours)</h3>
        <table border="1" cellpadding="5" cellspacing="0">
          <thead>
            <tr>
              <th>Code</th>
              <th>Désignation</th>
              <th>Lot</th>
              <th>Quantité Restante</th>
              <th>Date Péremption</th>
              <th>Date de Contrôle</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
        <p><strong>Note:</strong> Ces articles sont proches de leur date limite de contrôle.</p>
      `,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.error("❌ Erreur lors de l'envoi de l'e-mail:", error);
      } else {
        console.log(`✅ E-mail envoyé :`, info.response);
      }
    });
};



// 📌 Fonction pour vérifier les articles expirant dans 30 jours et envoyer un e-mail
const checkExpiringArticles = () => {
  console.log("🔍 Vérification des articles expirant dans 30 jours...");
  
  const query = `
    SELECT *, 
    DATE_FORMAT(date_presemption, '%d/%m/20%y') AS formatted_date_presemption,
    DATE_FORMAT(date_controle, '%d/%m/20%y') AS formatted_date_controle
    FROM articles 
    WHERE status <> 'refuse'
    AND (
      (date_controle IS NOT NULL AND date_controle < DATE_ADD(CURDATE(), INTERVAL 30 DAY))
      OR
      (date_presemption IS NOT NULL AND date_presemption < DATE_ADD(CURDATE(), INTERVAL 30 DAY))
    );
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error("❌ Erreur lors de la récupération des données:", err);
      return;
    }

    if (results.length === 0) {
      console.log("✅ Aucun article expirant dans 30 jours.");
      return;
    }

    // Envoi d'un seul e-mail avec tous les articles
    sendEmail(results);
  });
};


// 📌 Programmer l'envoi automatique chaque jour à 8h du matin
//cron.schedule("*/30 * * * *", checkExpiringArticles);
cron.schedule("0 8 * * *", checkExpiringArticles);



