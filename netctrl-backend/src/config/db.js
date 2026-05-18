const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
  host:     process.env.DB_HOST     || "localhost",
  port:     process.env.DB_PORT     || 3306,
  database: process.env.DB_NAME     || "netctrl",
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  waitForConnections: true,
  connectionLimit:    10,
});

pool.getConnection()
  .then(conn => {
    console.log("✅ MySQL connecté");
    conn.release();
  })
  .catch(err => {
    console.error("❌ MySQL erreur :", err.message);
  });

module.exports = pool;