
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// Ambil sertifikat CA Aiven dari environment variable
const sslCa = process.env.DB_SSL_CA?.replace(/\\n/g, "\n");

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 3306,

  // SSL untuk koneksi database Aiven
  ssl: {
    ca: sslCa,
    rejectUnauthorized: true,
  },

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export default db;
