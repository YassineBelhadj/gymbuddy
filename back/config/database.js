const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'gymbuddy_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

pool.getConnection()
    .then(() => {
        console.log('✅ MySQL connecté avec succès !');
    })
    .catch((err) => {
        console.error('❌ Erreur MySQL:', err.message);
    });

module.exports = pool;