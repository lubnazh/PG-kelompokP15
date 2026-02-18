const express = require('express');
const bodyParser = require('body-parser');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(bodyParser.json());

// KONEKSI DATABASE
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'db_ojeksiber'
});

// CEK KONEKSI DATABASE
db.connect(err => {
  if (err) {
    console.log("Database gagal terkoneksi:", err);
  } else {
    console.log("Database berhasil terkoneksi");
  }
});

// ===============================
// MIDDLEWARE FORENSIK
// ===============================
app.use((req, res, next) => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];
  const timestamp = new Date().toISOString();

  console.log(
    `[FORENSIC LOG] TIME: ${timestamp} | IP: ${ip} | DEVICE: ${userAgent} | PATH: ${req.path}`
  );

  next();
});

// ===============================
// MIDDLEWARE API KEY SECURITY
// ===============================
app.use((req,res,next)=>{
  const apiKey = req.headers['x-api-key'];

  if(apiKey !== "OJEGSIBER123"){
    return res.status(403).json({
      message: "Unauthorized - API KEY SALAH"
    });
  }

  next();
});



// ===============================
// 1. LOGIN TIDAK AMAN
// ===============================
app.post('/api/login-vulnerable', (req, res) => {
  const { username, password } = req.body;

  console.log("BODY:", req.body);

  const query = `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`;

  console.log("QUERY:", query);

  db.query(query, (err, results) => {
    if (err) return res.status(500).json(err);

    if (results.length > 0) {
      res.json({
        message: "LOGIN BERHASIL (Vulnerable)",
        user: results[0]
      });
    } else {
      res.status(401).json({ message: "Login Gagal" });
    }
  });
});


// ===============================
// 2. LOGIN AMAN
// ===============================
app.post('/api/login-secure', (req, res) => {
  const { username, password } = req.body;

  // AMAN: PREPARED STATEMENT
  const query = 'SELECT * FROM users WHERE username = ? AND password = ?';

  db.query(query, [username, password], (err, results) => {
    if (err) return res.status(500).json(err);

    if (results.length > 0) {
      res.json({
        message: "LOGIN BERHASIL (Secure)",
        user: results[0]
      });
    } else {
      res.status(401).json({ message: "Login Gagal" });
    }
  });
});

// ===============================
// 3. DETEKSI FAKE GPS
// ===============================
app.post('/api/absen-lokasi', (req, res) => {
  const { lat, lng, isMock } = req.body;
  const ip = req.socket.remoteAddress;

  if (isMock === true) {
    console.log(`[ALERT] FAKE GPS DETECTED from IP: ${ip}`);
    return res.status(403).json({
      message: "DILARANG MENGGUNAKAN TUYUL (Fake GPS)!"
    });
  }

  res.json({
    message: "Absen Lokasi Berhasil Diterima",
    lokasi: { lat, lng }
  });
});

// ===============================
// JALANKAN SERVER
// ===============================
app.listen(3000, () => {
  console.log('Server OjekSiber berjalan di port 3000');
});
