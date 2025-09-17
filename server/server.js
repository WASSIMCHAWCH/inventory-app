const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const bodyParser = require("body-parser");
const jwt = require("jsonwebtoken");
const cron = require("node-cron");
const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");
const { PDFDocument, StandardFonts } = require("pdf-lib");
require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://10.196.0.239:3000', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json());
app.use(bodyParser.json());

// Database Connection
const dbConfig = {
  host: process.env.NODE_ENV === 'production' ? 'db' : 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'gestion_articles',
  port: process.env.DB_PORT || 3306,
  // Add connection retry logic
  connectTimeout: 10000,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

console.log('Database configuration:', {
  ...dbConfig,
  password: '***' // Hide password in logs
});

const db = mysql.createConnection(dbConfig);

db.connect((err) => {
  if (err) {
    console.error("Erreur de connexion à la base de données:", err);
  } else {
    console.log(`✅ Connecté à la base de données MySQL sur ${dbConfig.host}:${dbConfig.port}`);
  }
});

// Login a user
const verifyToken = (req, res, next) => {
  const token = req.headers["authorization"]; // Récupérer le token depuis le header

  if (!token) {
    return res.status(403).json({ success: false, message: "Token requis !" });
  }

  try {
    const decoded = jwt.verify(token.split(" ")[1], "secret_key"); // Vérification du token
    req.user = decoded; // Stocker les données utilisateur pour les prochaines requêtes
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Token invalide !" });
  }
};

app.get("/protected", verifyToken, (req, res) => {
  res.json({ success: true, message: "Accès autorisé !", user: req.user });
});

// Route d'inscription
app.post("/register", async (req, res) => {
  const { username, email, password, role } = req.body;

  if (!username || !email || !password || !role) {
    return res.status(400).json({ success: false, message: "Tous les champs sont obligatoires." });
  }

  try {
    // Vérifier si l'email existe déjà
    const [existingUser] = await db.promise().query("SELECT * FROM users WHERE email = ?", [email]);
    if (existingUser.length > 0) {
      return res.status(400).json({ success: false, message: "Cet email est déjà utilisé." });
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insérer l'utilisateur
    await db.promise().query(
      "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)",
      [username, email, hashedPassword, role]
    );

    res.json({ success: true, message: "Inscription réussie 🎉" });
  } catch (error) {
    console.error("Erreur lors de l'inscription:", error);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
});

////////////////////// login

// Route de connexion
app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: "Tous les champs sont requis !" });
  }

  try {
    const [user] = await db.promise().query("SELECT * FROM users WHERE username = ?", [username]);
    if (user.length === 0) {
      return res.status(401).json({ success: false, message: "Email ou mot de passe incorrect !" });
    }

    const validPassword = await bcrypt.compare(password, user[0].password);
    if (!validPassword) {
      return res.status(401).json({ success: false, message: "Email ou mot de passe incorrect !" });
    }

    // Générer un Token JWT
    const token = jwt.sign(
      { id: user[0].id, username: user[0].username, role: user[0].role },
      "secret_key",
      { expiresIn: "1h" }
    );

    res.json({ success: true, message: "Connexion réussie !", token });
  } catch (error) {
    console.error("Erreur lors de la connexion:", error);
    res.status(500).json({ success: false, message: "Erreur serveur !" });
  }
});

// Route pour changer de mot de passe
app.put("/change-password", verifyToken, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: "Les mots de passe actuels et nouveaux sont requis." });
  }

  try {
    // Récupérer l'utilisateur
    const [user] = await db.promise().query("SELECT * FROM users WHERE id = ?", [userId]);
    
    if (user.length === 0) {
      return res.status(404).json({ success: false, message: "Utilisateur non trouvé." });
    }

    // Vérifier le mot de passe actuel
    const validPassword = await bcrypt.compare(currentPassword, user[0].password);
    if (!validPassword) {
      return res.status(401).json({ success: false, message: "Mot de passe actuel incorrect." });
    }

    // Hasher le nouveau mot de passe
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Mettre à jour le mot de passe
    await db.promise().query(
      "UPDATE users SET password = ? WHERE id = ?",
      [hashedPassword, userId]
    );

    res.json({ success: true, message: "Mot de passe mis à jour avec succès." });
  } catch (error) {
    console.error("Erreur lors de la mise à jour du mot de passe:", error);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la mise à jour du mot de passe." });
  }
});

// API Routes for Users Management
app.get("/users", verifyToken, async (req, res) => {
  try {
    // Only return users without their passwords
    const [users] = await db.promise().query("SELECT id, username, email, role, created_at FROM users ORDER BY id DESC");
    res.json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la récupération des utilisateurs." });
  }
});

app.get("/users/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  
  try {
    // Only return user without password
    const [user] = await db.promise().query(
      "SELECT id, username, email, role, created_at FROM users WHERE id = ?", 
      [id]
    );
    
    if (user.length === 0) {
      return res.status(404).json({ success: false, message: "Utilisateur non trouvé." });
    }
    
    res.json(user[0]);
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la récupération de l'utilisateur." });
  }
});

app.post("/users", verifyToken, async (req, res) => {
  const { username, email, password, role } = req.body;
  
  // Check if user has admin role
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: "Accès non autorisé. Seuls les administrateurs peuvent créer des utilisateurs." });
  }

  if (!username || !email || !password || !role) {
    return res.status(400).json({ success: false, message: "Tous les champs sont obligatoires." });
  }

  try {
    // Check if username already exists
    const [existingUsername] = await db.promise().query("SELECT * FROM users WHERE username = ?", [username]);
    if (existingUsername.length > 0) {
      return res.status(400).json({ success: false, message: "Ce nom d'utilisateur est déjà utilisé." });
    }

    // Check if email already exists
    const [existingEmail] = await db.promise().query("SELECT * FROM users WHERE email = ?", [email]);
    if (existingEmail.length > 0) {
      return res.status(400).json({ success: false, message: "Cet email est déjà utilisé." });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    await db.promise().query(
      "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)",
      [username, email, hashedPassword, role]
    );

    res.status(201).json({ success: true, message: "Utilisateur créé avec succès." });
  } catch (error) {
    console.error("Error creating user:", error);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la création de l'utilisateur." });
  }
});

app.put("/users/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  const { username, email, password, role } = req.body;
  
  // Check if user has admin role
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: "Accès non autorisé. Seuls les administrateurs peuvent modifier des utilisateurs." });
  }
  
  if (!username || !email || !role) {
    return res.status(400).json({ success: false, message: "Le nom d'utilisateur, l'email et le rôle sont obligatoires." });
  }
  
  try {
    // Check if user exists
    const [existingUser] = await db.promise().query("SELECT * FROM users WHERE id = ?", [id]);
    if (existingUser.length === 0) {
      return res.status(404).json({ success: false, message: "Utilisateur non trouvé." });
    }
    
    // Check if username is taken by another user
    const [usernameExists] = await db.promise().query(
      "SELECT * FROM users WHERE username = ? AND id != ?", 
      [username, id]
    );
    if (usernameExists.length > 0) {
      return res.status(400).json({ success: false, message: "Ce nom d'utilisateur est déjà utilisé." });
    }
    
    // Check if email is taken by another user
    const [emailExists] = await db.promise().query(
      "SELECT * FROM users WHERE email = ? AND id != ?", 
      [email, id]
    );
    if (emailExists.length > 0) {
      return res.status(400).json({ success: false, message: "Cet email est déjà utilisé." });
    }
    
    // If password provided, update it
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await db.promise().query(
        "UPDATE users SET username = ?, email = ?, password = ?, role = ? WHERE id = ?",
        [username, email, hashedPassword, role, id]
      );
    } else {
      // Otherwise just update other fields
      await db.promise().query(
        "UPDATE users SET username = ?, email = ?, role = ? WHERE id = ?",
        [username, email, role, id]
      );
    }
    
    res.json({ success: true, message: "Utilisateur mis à jour avec succès." });
  } catch (error) {
    console.error("Error updating user:", error);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la mise à jour de l'utilisateur." });
  }
});

app.delete("/users/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  
  // Check if user has admin role
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: "Accès non autorisé. Seuls les administrateurs peuvent supprimer des utilisateurs." });
  }
  
  try {
    // Prevent deleting your own account
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ success: false, message: "Vous ne pouvez pas supprimer votre propre compte." });
    }
    
    const result = await db.promise().query("DELETE FROM users WHERE id = ?", [id]);
    
    if (result[0].affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Utilisateur non trouvé." });
    }
    
    res.json({ success: true, message: "Utilisateur supprimé avec succès." });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la suppression de l'utilisateur." });
  }
});

// Routes
app.get("/produits", (req, res) => {
  db.query("SELECT * FROM produits ORDER BY code ASC", (err, results) => {
    if (err) {
      console.error("Error fetching produits:", err);
      res.status(500).json({ error: "Error fetching produits" });
      return;
    }
    res.json(results);
  });
});

app.get("/data", (req, res) => {
  db.query("SELECT * FROM articles", (err, results) => {
    if (err) {
      console.error("Error fetching articles:", err);
      res.status(500).json({ error: "Internal Server Error" });
      return;
    }
    res.json(results);
  });
});

const formatDateForMySQL = (date) => {
  if (!date) return null; // Si la date est vide, on retourne NULL
  return new Date(date).toISOString().split('T')[0]; // Garde uniquement YYYY-MM-DD
};

app.post("/data", (req, res) => {
  const { code, condition_stockage, designation, lot, quantite_recu, quantite_restant, unite, date_presemption, date_rcp, status } = req.body;
 
  const query = "INSERT INTO articles (code, condition_stockage, designation, lot, quantite_recu, quantite_restant, unite, date_presemption, date_rcp, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
  
  db.query(query, [code, condition_stockage, designation, lot, quantite_recu, quantite_restant, unite, formatDateForMySQL(date_presemption), date_rcp, status], (err, results) => {
    if (err) {
      console.error("Error inserting data:", err);
      res.status(500).json({ error: "Internal Server Error" });
      return;
    }
    res.send("Data added successfully");
  });
});

app.post("/data/admin", (req, res) => {
  let { code, condition_stockage, designation, lot, quantite_recu, quantite_restant, unite, date_presemption, date_controle, date_rcp, status } = req.body;

  // Ensure status is always provided
  if (!status) {
    status = "quarantaine"; // or any default value you want
  }

  const query = "INSERT INTO articles (code, condition_stockage, designation, lot, quantite_recu, quantite_restant, unite, date_presemption, date_controle, date_rcp, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
  
  db.query(query, [code, condition_stockage, designation, lot, quantite_recu, quantite_restant, unite, formatDateForMySQL(date_presemption), formatDateForMySQL(date_controle), formatDateForMySQL(date_rcp), status], (err, results) => {
    if (err) {
      console.error("Error inserting data:", err);
      res.status(500).json({ error: "Internal Server Error" });
      return;
    }
    res.send("Data added successfully");
  });
});


app.put("/data/:id", (req, res) => {
  const { id } = req.params;
  const { code, designation, lot, quantite_recu, quantite_restant, unite, date_presemption, date_controle, date_rcp, status, condition_stockage } = req.body;

  const query = `UPDATE articles SET 
    code = ?, designation = ?, lot = ?, quantite_recu = ?, quantite_restant = ?, 
    unite = ?, date_presemption = ?, date_controle = ?, date_rcp = ?, status = ?, condition_stockage = ? 
    WHERE id = ?`;

  db.query(
    query,
    [
      code,
      designation,
      lot,
      quantite_recu,
      quantite_restant,
      unite,
      formatDateForMySQL(date_presemption), // Convertit en YYYY-MM-DD
      formatDateForMySQL(date_controle),    // Convertit en YYYY-MM-DD
      formatDateForMySQL(date_rcp),         // Convertit en YYYY-MM-DD
      status,
      condition_stockage,
      id
    ],
    (err, results) => {
      if (err) {
        console.error("Error updating data:", err);
        return res.status(500).json({ error: "Internal Server Error", details: err.sqlMessage });
      }

      if (results.affectedRows === 0) {
        return res.status(404).json({ error: "No record found with the given ID" });
      }

      res.json({ message: "Data updated successfully" });
    }
  );
});

app.delete("/data/:id", (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM articles WHERE id = ?";
  
  db.query(query, [id], (err, results) => {
    if (err) {
      console.error("Error deleting data:", err);
      res.status(500).json({ error: "Internal Server Error" });
      return;
    }
    res.send("Data deleted successfully");
  });
});

app.put("/CQ/:id", (req, res) => {
  const { id } = req.params;
  const { status, date_controle, date_presemption } = req.body;

  if (!status || !date_controle || !date_presemption) {
    return res.status(400).json({ error: "Les champs status, date_controle et date_presemption sont obligatoires." });
  }

  const query = "UPDATE articles SET status = ?, date_controle = ?, date_presemption = ? WHERE id = ?";
  
  db.query(query, [status, date_controle, formatDateForMySQL(date_presemption), id], (err, results) => {
    if (err) {
      console.error("Erreur lors de la mise à jour:", err);
      res.status(500).json({ error: "Erreur interne du serveur" });
      return;
    }

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "Article non trouvé" });
    }

    res.json({ message: "Article mis à jour avec succès" });
  });
});

//////////////////////////////////////////////

app.put("/AC/AD/:id", (req, res) => {
  const { id } = req.params;
  const { status, date_controle } = req.body;

  // Validate required fields
  if (!status || !date_controle) {
    return res.status(400).json({ error: "Les champs status et date_controle sont obligatoires." });
  }

  // Ensure the status is "AD"
  if (status !== "AD") {
    return res.status(400).json({ error: "Le statut doit être 'AD'." });
  }

  const query = "UPDATE articles SET status = ?, date_controle = ? WHERE id = ?";

  db.query(
    query,
    [status, formatDateForMySQL(date_controle), id],
    (err, results) => {
      if (err) {
        console.error("Erreur lors de la mise à jour:", err);
        res.status(500).json({ error: "Erreur interne du serveur" });
        return;
      }

      if (results.affectedRows === 0) {
        return res.status(404).json({ error: "Article non trouvé" });
      }

      res.json({ message: "Article mis à jour avec succès" });
    }
  );
});

// API endpoint to fetch historical data based on code_article and lot
app.get('/historique', (req, res) => {
  const { code_article, lot } = req.query; // Get query parameters

  if (!code_article || !lot) {
    return res.status(400).json({ error: 'code_article and lot are required' });
  }

  const query = 'SELECT * FROM historique WHERE code_article = ? AND lot = ?';
  db.query(query, [code_article, lot], (err, results) => {
    if (err) {
      console.error('Error fetching historique:', err);
      return res.status(500).json({ error: 'Error fetching historique' });
    }
    res.json(results); // Return the fetched historique records
  });
});

app.post('/historique', (req, res) => {
  const { code_article, lot, destination, action, quantite, quantite_restante } = req.body;
  
  if (!code_article || !lot || !destination || !action || !quantite || !quantite_restante  ) {
      return res.status(400).json({ error: 'All fields are required' });
  }

  const query =
      'INSERT INTO historique (code_article, lot, destination, action, quantite, quantite_restante) VALUES (?, ?, ?, ?, ?, ?)';
  db.query(
      query,
      [code_article, lot, destination, action, quantite, quantite_restante],
      (err, result) => {
          if (err) {
              console.error('Error saving historique:', err);
              return res.status(500).json({ error: 'Error saving historique' });
          }
          res.status(201).json({ message: 'Historique saved successfully', id: result.insertId });
      }
  );
});

///////////////////////////////////////////////////////////////////////////////////////////////////

console.log("⏳ Tâche de vérification des articles programmée.");

// 📌 Configuration du transporteur pour le serveur Exchange
const transporter = nodemailer.createTransport({
  host: "10.196.0.253", // Adresse du serveur Exchange local
  port: 25, // 587 (STARTTLS) ou 465 (SSL)
  secure: false, // false pour STARTTLS, true pour SSL
  tls: { rejectUnauthorized: false }, // Accepter les certificats auto-signés
});

// 📌 Fonction pour envoyer un e-mail avec tous les articles dans un tableau
const sendEmail = async (articles) => {
  try {
    // Récupérer les destinataires actifs
    const [recipients] = await db.promise().query(
      "SELECT email FROM email_recipients WHERE active = true"
    );
    
    if (recipients.length === 0) {
      console.log("⚠️ Aucun destinataire actif trouvé. Email non envoyé.");
      return;
    }
    
    // Créer la liste des emails destinataires
    const emailList = recipients.map(r => r.email).join(',');
    
    // Création du tableau HTML pour les articles
    let tableRows = articles.map(article => {
      // Formatage des dates pour éviter le problème de fuseau horaire
      const formattedDateControle = article.date_controle
        ? new Date(article.date_controle).toLocaleDateString('fr-FR')
        : "—";
      const formattedDatePresemption = article.date_presemption
        ? new Date(article.date_presemption).toLocaleDateString('fr-FR')
        : "—";

      return `
        <tr>
          <td>${article.code}</td>
          <td>${article.designation}</td>
          <td>${article.lot}</td>
          <td>${article.quantite_restant}</td>
          <td>${formattedDatePresemption}</td>
          <td>${formattedDateControle}</td> <!-- Date de contrôle formatée -->
          <td>${article.status}</td>
        </tr>
      `;
    }).join("");
  
    const mailOptions = {
      from: "CytoMag@cytopharma.tn",
      to: emailList,
      subject: "⚠️ Alerte : Articles avec Date Limite de Contrôle Proche",
      html: `
        <h3>Articles Proches de Date de Contrôle - (30 jours)</h3>
        <table border="1" cellpadding="5" cellspacing="0">
          <thead>
            <tr>
              <th>Code</th>
              <th>Désignation</th>
              <th>Lot</th>
              <th>Quantité Restante</th>
              <th>Date péremption</th>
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
  } catch (error) {
    console.error("Erreur lors de la récupération des destinataires:", error);
  }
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
    AND quantite_restant <> 0
    AND quantite_recu <> 0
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
checkExpiringArticles();
// 📌 Exécuter immédiatement l'envoi d'email lors du lancement du script

// 📌 Programmer l'envoi automatique chaque jour à 8h du matin
//cron.schedule("*/30 * * * *", checkExpiringArticles);
cron.schedule("0 7 * * *", checkExpiringArticles);

// Tâche cron exécutée chaque jour à 04:00 PM
cron.schedule("0 16 * * *", () => {
  console.log("🔄 Exécution de la tâche cron à 04:00 PM...");

  const today = new Date().toISOString().split("T")[0]; // Format YYYY-MM-DD

  const query = `
    UPDATE articles 
    SET status = 'refuse' 
    WHERE date_controle <= ?;
  `;

  db.query(query, [today], (err, result) => {
    if (err) {
      console.error("Eerreur lors de la mis à jour des articles :", err);
    } else {
      console.log(`✅ Mise à jour réussie : ${result.affectedRows} articles refusés.`);
    }
  });
});

// Tâche cron exécutée chaque jour à 04:00 PM 
cron.schedule("0 16 * * *", () => {
  console.log("🔄 Exécution de la tâche cron à 04:00 PM...");

  const today = new Date().toISOString().split("T")[0]; // Format YYYY-MM-DD

    const quarantineQuery = `
      UPDATE articles 
      SET status = 'quarantaine' 
      WHERE date_controle <= ?;
    `;

    const refuseQuery = `
      UPDATE articles 
      SET status = 'refuse' 
      WHERE date_presemption <= ?;
    `;

  // Execute the quarantine update
  db.query(quarantineQuery, [today], (err, result) => {
    if (err) {
      console.error("Erreur lors de la mise à jour des articles en quarantaine :", err);
    } else {
      console.log(`✅ Mise à jour réussie : ${result.affectedRows} articles mis en quarantaine.`);
    }
  });

  // Execute the refuse update
  db.query(refuseQuery, [today], (err, result) => {
    if (err) {
      console.error("Erreur lors de la mise à jour des articles refusés :", err);
    } else {
      console.log(`✅ Mise à jour réussie : ${result.affectedRows} articles refusés.`);
    }
  });
});


// Add a new etiquette entry
app.post("/etiquette", (req, res) => {
  const {
    code, designation, lot, qte_box, unite, num_contenant,
    condition_stockage, date, visa, qte_partiels
  } = req.body;

  const query = `
    INSERT INTO etiquette
    (code, designation, lot, qte_box, unite, num_contenant, condition_stockage, date, visa, qte_partiels)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(
    query,
    [
      code, designation, lot, qte_box, unite, num_contenant,
      condition_stockage, date, visa, JSON.stringify(qte_partiels)
    ],
    (err, result) => {
      if (err) {
        console.error("Error saving etiquette:", err);
        return res.status(500).json({ error: "Error saving etiquette" });
      }
      res.status(201).json({ message: "Etiquette saved successfully", id: result.insertId });
    }
  );
});

// Update an etiquette entry
app.put("/etiquette/:id", (req, res) => {
  const { id } = req.params;
  const { code, designation, lot, qte_box, unite, num_contenant, condition_stockage, date, visa, qte_partiels } = req.body;

  // Convert qte_partiels to a JSON string before saving
  let stringifiedQtePartiels = null;
  if (qte_partiels && Array.isArray(qte_partiels)) {
    try {
      stringifiedQtePartiels = JSON.stringify(qte_partiels);
    } catch (e) {
      console.error("Error stringifying qte_partiels:", e);
      return res.status(400).json({ error: "Invalid qte_partiels format." });
    }
  }

  const query = `
    UPDATE etiquette
    SET code = ?, designation = ?, lot = ?, qte_box = ?, unite = ?, num_contenant = ?,
        condition_stockage = ?, date = ?, visa = ?, qte_partiels = ?
    WHERE id = ?
  `;

  db.query(
    query,
    [
      code, designation, lot, qte_box, unite, num_contenant,
      condition_stockage, date, visa, stringifiedQtePartiels, id
    ],
    (err, result) => {
      if (err) {
        console.error("Error updating etiquette:", err);
        return res.status(500).json({ error: "Error updating etiquette", details: err.sqlMessage });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Etiquette not found." });
      }
      res.json({ message: "Etiquette updated successfully" });
    }
  );
});

// Delete an etiquette entry
app.delete("/etiquette/:id", (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM etiquette WHERE id = ?";

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Error deleting etiquette:", err);
      return res.status(500).json({ error: "Error deleting etiquette", details: err.sqlMessage });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Etiquette not found." });
    }
    res.json({ message: "Etiquette deleted successfully" });
  });
});


// Fetch all etiquette records
app.get('/etiquette', (req, res) => {
  db.query('SELECT * FROM etiquette ORDER BY id DESC', (err, results) => {
    if (err) {
      console.error('Error fetching etiquette:', err);
      return res.status(500).json({ error: 'Error fetching etiquette' });
    }
    // Parse qte_partiels JSON for each record if needed
    const etiquettes = results.map(row => {
      let qte_partiels = row.qte_partiels;
      if (typeof qte_partiels === 'string') {
        try {
          qte_partiels = JSON.parse(qte_partiels);
        } catch {
          qte_partiels = [];
        }
      }
      return { ...row, qte_partiels };
    });
    res.json(etiquettes);
  });
});


app.post("/produits", (req, res) => {
  const { id, code, designation } = req.body;
  
  if (!id || !code || !designation) {
    return res.status(400).json({ error: "ID, Code, and designation are required" });
  }
  
  // Validate ID (only uppercase letters)
  if (!id.match(/^[A-Z]+$/)) {
    return res.status(400).json({ error: "ID must contain only uppercase letters" });
  }
  
  const query = "INSERT INTO produits (id, code, designation) VALUES (?, ?, ?)";
  db.query(query, [id, code, designation], (err, result) => {
    if (err) {
      console.error("Error creating product:", err);
      res.status(500).json({ error: "Error creating product" });
      return;
    }
    
    res.status(201).json({ 
      message: "Product created successfully", 
      id,
      code,
      designation
    });
  });
});

app.put("/produits/:code", (req, res) => {
  const { code } = req.params;
  const { designation } = req.body;
  
  if (!designation) {
    return res.status(400).json({ error: "Designation is required" });
  }
  
  const query = "UPDATE produits SET designation = ? WHERE code = ?";
  db.query(query, [designation, code], (err, result) => {
    if (err) {
      console.error("Error updating product:", err);
      res.status(500).json({ error: "Error updating product" });
      return;
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found" });
    }
    
    res.json({ message: "Product updated successfully" });
  });
});

app.delete("/produits/:code", (req, res) => {
  const { code } = req.params;
  
  const query = "DELETE FROM produits WHERE code = ?";
  db.query(query, [code], (err, result) => {
    if (err) {
      console.error("Error deleting product:", err);
      res.status(500).json({ error: "Error deleting product" });
      return;
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found" });
    }
    
    res.json({ message: "Product deleted successfully" });
  });
});

// Créer la table email_recipients si elle n'existe pas
db.query(`
  CREATE TABLE IF NOT EXISTS email_recipients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) {
    console.error("Erreur lors de la création de la table email_recipients:", err);
  } else {
    console.log("✅ Table email_recipients vérifiée/créée avec succès");
  }
});

// Routes pour la gestion des destinataires email
app.get("/email-recipients", verifyToken, async (req, res) => {
  try {
    const [recipients] = await db.promise().query("SELECT * FROM email_recipients ORDER BY id DESC");
    res.json(recipients);
  } catch (error) {
    console.error("Error fetching email recipients:", error);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la récupération des destinataires." });
  }
});

app.post("/email-recipients", verifyToken, async (req, res) => {
  const { email } = req.body;
  
  // Vérifier si l'utilisateur a le rôle admin
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: "Accès non autorisé. Seuls les administrateurs peuvent gérer les destinataires." });
  }

  if (!email) {
    return res.status(400).json({ success: false, message: "L'adresse email est obligatoire." });
  }

  // Valider le format de l'email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: "Format d'email invalide." });
  }

  try {
    // Vérifier si l'email existe déjà
    const [existingEmail] = await db.promise().query("SELECT * FROM email_recipients WHERE email = ?", [email]);
    if (existingEmail.length > 0) {
      return res.status(400).json({ success: false, message: "Cette adresse email est déjà enregistrée." });
    }

    // Ajouter le destinataire
    await db.promise().query(
      "INSERT INTO email_recipients (email) VALUES (?)",
      [email]
    );

    res.status(201).json({ success: true, message: "Destinataire ajouté avec succès." });
  } catch (error) {
    console.error("Error adding email recipient:", error);
    res.status(500).json({ success: false, message: "Erreur serveur lors de l'ajout du destinataire." });
  }
});

app.put("/email-recipients/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  const { email, active } = req.body;
  
  // Vérifier si l'utilisateur a le rôle admin
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: "Accès non autorisé. Seuls les administrateurs peuvent modifier les destinataires." });
  }
  
  if (!email) {
    return res.status(400).json({ success: false, message: "L'adresse email est obligatoire." });
  }
  
  // Valider le format de l'email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: "Format d'email invalide." });
  }
  
  try {
    // Vérifier si l'email existe déjà pour un autre ID
    const [emailExists] = await db.promise().query(
      "SELECT * FROM email_recipients WHERE email = ? AND id != ?", 
      [email, id]
    );
    if (emailExists.length > 0) {
      return res.status(400).json({ success: false, message: "Cette adresse email est déjà utilisée." });
    }
    
    // Mettre à jour le destinataire
    const updateFields = [];
    const updateValues = [];

    updateFields.push("email = ?");
    updateValues.push(email);

    if (active !== undefined) {
      updateFields.push("active = ?");
      updateValues.push(active);
    }

    updateValues.push(id);
    
    await db.promise().query(
      `UPDATE email_recipients SET ${updateFields.join(", ")} WHERE id = ?`,
      updateValues
    );
    
    res.json({ success: true, message: "Destinataire mis à jour avec succès." });
  } catch (error) {
    console.error("Error updating email recipient:", error);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la mise à jour du destinataire." });
  }
});

app.delete("/email-recipients/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  
  // Vérifier si l'utilisateur a le rôle admin
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: "Accès non autorisé. Seuls les administrateurs peuvent supprimer des destinataires." });
  }
  
  try {
    const result = await db.promise().query("DELETE FROM email_recipients WHERE id = ?", [id]);
    
    if (result[0].affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Destinataire non trouvé." });
    }
    
    res.json({ success: true, message: "Destinataire supprimé avec succès." });
  } catch (error) {
    console.error("Error deleting email recipient:", error);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la suppression du destinataire." });
  }
});

app.get("/generate-etiquette/:id", async (req, res) => {
  try {
    const [rows] = await db.promise().query("SELECT * FROM etiquette WHERE id = ?", [
      req.params.id,
    ]);
    const data = rows[0];

    // Gérer qte_partiels
    let qtePartiels = [];
    if (typeof data.qte_partiels === 'string') {
      try {
        qtePartiels = JSON.parse(data.qte_partiels);
      } catch {
        qtePartiels = [];
      }
    } else if (Array.isArray(data.qte_partiels)) {
      qtePartiels = data.qte_partiels;
    }

    const nbEtiquettes = (parseInt(data.num_contenant) || 0) + qtePartiels.length;
    const templateBytes = fs.readFileSync(path.join(__dirname, "template.pdf"));

    const outputDocs = [];

    for (let i = 0; i < nbEtiquettes; i++) {
      const pdfDoc = await PDFDocument.load(templateBytes);
      const form = pdfDoc.getForm();

      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      // Debug : liste des champs
      if (i === 0) {
        const fieldNames = form.getFields().map(f => f.getName());
      }

      // ✅ Format date : dd/mm/yyyy
      let formattedDate = '';
      if (data.date) {
        const d = new Date(data.date);
        if (!isNaN(d.getTime())) {
          const day = String(d.getDate()).padStart(2, '0');
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const year = String(d.getFullYear());
          formattedDate = `${day}/${month}/${year}`;
        }
      }

      // ✅ Format qté par box : 20 190,00
      let qteValue;
      if (i < (parseInt(data.num_contenant) || 0)) {
        qteValue = data.qte_box || 0;
      } else {
        qteValue = qtePartiels[i - (parseInt(data.num_contenant) || 0)] || 0;
      }
      const formattedQte = new Intl.NumberFormat('fr-FR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(qteValue);

      // ✅ Format contenant : 001 / X
      const total = nbEtiquettes;
      const currentContenant = String(i + 1).padStart(3, '0');
      const formattedContenant = `${currentContenant} / ${total}`;

      // ✅ Fonction helper pour remplir proprement les champs
      const setCleanField = (name, text, size = 12) => {
        const field = form.getTextField(name);
        field.setText(text || "");
        field.setFontSize(size);
        field.updateAppearances(font);
      };

      // ✅ Remplir les champs
      setCleanField("Text1", data.code);
      setCleanField("Text2", data.lot);
      setCleanField("Text3", data.designation, 10); // plus grand
      if (i < (parseInt(data.num_contenant) || 0)) {
        setCleanField("Text4", formattedQte);
      } else {
        // On est sur une étiquette partielle
        const partiel = qtePartiels[i - (parseInt(data.num_contenant) || 0)];
        const formattedPartielQte = partiel && partiel.qte
          ? new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(partiel.qte)
          : "0,00";
        setCleanField("Text4", formattedPartielQte);
      }
      setCleanField("Text5", formattedContenant);
      setCleanField("Text6", data.condition_stockage);
      setCleanField("Text7", formattedDate);
      setCleanField("Text8", data.visa);

      form.flatten(); // ✅ cache les zones visuelles et désactive l'édition

      const pdfBytes = await pdfDoc.save();
      outputDocs.push(pdfBytes);
    }


    // ✅ Fusionner toutes les pages
    const finalDoc = await PDFDocument.create();
    for (const pdfBytes of outputDocs) {
      const tempDoc = await PDFDocument.load(pdfBytes);
      const copiedPages = await finalDoc.copyPages(tempDoc, tempDoc.getPageIndices());
      copiedPages.forEach(page => finalDoc.addPage(page));
    }

    const finalPdf = await finalDoc.save();

    // ✅ Définir nom du fichier
    let filename = "etiquettes.pdf";
    if (data.code && data.lot) {
      filename = `${data.code}-${data.lot}.pdf`;
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.end(Buffer.from(finalPdf));
  } catch (error) {
    console.error(error);
    res.status(500).send("Erreur de génération PDF");
  }
});

app.listen(port, () => {
  console.log(`Server running on http://10.196.0.239:${port}`);
});
