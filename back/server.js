const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 5001;

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Créer les dossiers
const dirs = ['uploads/certificats', 'uploads/posts', 'uploads/qrcodes'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Route de test
app.get('/', (req, res) => res.json({ message: 'API GymBuddy OK' }));

// Chargement des routes - avec vérification explicite
console.log('🔍 Chargement de authRoutes...');
try {
    const authRoutes = require('./routes/authRoutes');
    app.use('/api/auth', authRoutes);
    console.log('✅ authRoutes monté sur /api/auth');
} catch (err) {
    console.error('❌ ÉCHEC authRoutes :', err.message);
    console.error('❌ Stack :', err.stack);
}

console.log('🔍 Chargement de postsRoutes...');
try {
    const postsRoutes = require('./routes/postsRoutes');
    app.use('/api/posts', postsRoutes);
    console.log('✅ postsRoutes monté sur /api/posts');
} catch (err) {
    console.error('❌ ÉCHEC postsRoutes :', err.message);
}

app.use((err, req, res, next) => {
    console.error('❌ ERREUR GLOBALE:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
});

app.listen(PORT, () => {
    console.log(`🚀 Serveur sur http://localhost:${PORT}`);
});