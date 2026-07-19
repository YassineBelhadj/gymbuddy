const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ========================================
// CONFIGURATION MULTER (pour coach)
// ========================================
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/certificats/');
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueName + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Format non autorisé. Utilisez PDF, JPG ou PNG.'));
        }
    }
});

if (!fs.existsSync('uploads/certificats/')) {
    fs.mkdirSync('uploads/certificats/', { recursive: true });
}

// ========================================
// ROUTE DE TEST
// ========================================
router.get('/test', (req, res) => {
    res.json({ success: true, message: 'Auth routes fonctionnent !' });
});

// ========================================
// INSCRIPTION SPORTIF (avec insertion réelle)
// ========================================
router.post('/register/normal', async (req, res) => {
    let connection;
    try {
        console.log('📥 [NORMAL] Données reçues:', req.body);
        const { email, password, nom, prenom, date_naissance } = req.body;

        // Vérifier si l'email existe déjà
        const [existing] = await db.execute('SELECT id FROM utilisateurs WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(409).json({ success: false, message: 'Cet email est déjà utilisé' });
        }

        const hash = await bcrypt.hash(password, 10);

        connection = await db.getConnection();
        await connection.beginTransaction();

        // 1️⃣ Insérer dans `utilisateurs`
        const [userResult] = await connection.execute(
            `INSERT INTO utilisateurs 
             (email, password_hash, nom, prenom, date_naissance, type, score_fiabilite) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [email, hash, nom, prenom, date_naissance, 'NORMAL', 50]
        );
        const userId = userResult.insertId;

        // 2️⃣ Insérer dans `utilisateurs_normal` (⚠️ ADAPTEZ LE NOM SI BESOIN)
        await connection.execute(
            `INSERT INTO utilisateurs_normal 
             (utilisateur_id, nom, prenom, email, bio, photo_profil, photo_couverture) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [userId, nom, prenom, email, null, null, null]
        );

        await connection.commit();

        console.log('✅ [NORMAL] Utilisateur créé, ID:', userId);
        res.status(201).json({
            success: true,
            message: 'Inscription réussie !',
            userId: userId
        });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error('❌ [NORMAL] ERREUR:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur: ' + error.message
        });
    } finally {
        if (connection) connection.release();
    }
});

// ========================================
// INSCRIPTION COACH (complète)
// ========================================
router.post('/register/coach', upload.single('certificat'), async (req, res) => {
    let connection;
    try {
        console.log('📥 [COACH] Données reçues:', req.body);
        const { email, password, nom, prenom, date_naissance, specialites, biographie, tarif_horaire, annees_experience } = req.body;

        const [existing] = await db.execute('SELECT id FROM utilisateurs WHERE email = ?', [email]);
        if (existing.length > 0) {
            if (req.file) fs.unlinkSync(req.file.path);
            return res.status(409).json({ success: false, message: 'Cet email est déjà utilisé' });
        }

        const hash = await bcrypt.hash(password, 10);
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [userResult] = await connection.execute(
            `INSERT INTO utilisateurs 
             (email, password_hash, nom, prenom, date_naissance, type, score_fiabilite) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [email, hash, nom, prenom, date_naissance, 'COACH', 50]
        );
        const userId = userResult.insertId;

        if (!req.file) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: 'Le certificat est obligatoire' });
        }

        await connection.execute(
            `INSERT INTO coach 
             (utilisateur_id, specialites, biographie, tarif_horaire, annees_experience, certificat_path, statut, score_fiabilite) 
             VALUES (?, ?, ?, ?, ?, ?, 'PENDING', 50)`,
            [userId, specialites, biographie, tarif_horaire, annees_experience, req.file.filename]
        );

        await connection.commit();
        console.log('✅ [COACH] Coach créé, ID:', userId);
        res.status(201).json({ success: true, message: 'Inscription réussie ! En attente de validation.', userId });
    } catch (error) {
        if (connection) await connection.rollback();
        if (req.file) fs.unlinkSync(req.file.path);
        console.error('❌ [COACH] ERREUR:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur: ' + error.message });
    } finally {
        if (connection) connection.release();
    }
});

// ========================================
// CONNEXION (complète)
// ========================================
router.post('/login', async (req, res) => {
    try {
        const { email, password, role } = req.body;
        const roleMap = {
            sportif: 'NORMAL',
            coach: 'COACH',
            admin: 'ADMIN'
        };
        const expectedType = roleMap[role];
        if (!expectedType) {
            return res.status(400).json({ success: false, message: 'Rôle invalide' });
        }

        if (role === 'admin') {
            const [admins] = await db.execute('SELECT * FROM admins WHERE email = ?', [email]);
            if (admins.length > 0) {
                const admin = admins[0];
                const isMatch = await bcrypt.compare(password, admin.password_hash);
                if (!isMatch) {
                    return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
                }
                return res.json({
                    success: true,
                    message: 'Connexion réussie !',
                    user: {
                        id: admin.id,
                        email: admin.email,
                        nom: admin.nom,
                        prenom: admin.prenom,
                        type: 'ADMIN',
                        score_fiabilite: null
                    }
                });
            }
        }

        const [users] = await db.execute(
            `SELECT u.*, c.id as coach_id, c.statut as coach_statut, c.score_fiabilite as coach_score 
             FROM utilisateurs u 
             LEFT JOIN coach c ON u.id = c.utilisateur_id 
             WHERE u.email = ?`,
            [email]
        );
        if (users.length === 0) {
            return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
        }
        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
        }

        if (user.type !== expectedType) {
            return res.status(403).json({
                success: false,
                message: `Ce compte n'est pas un compte ${role}. Veuillez choisir le bon onglet.`
            });
        }

        if (user.type === 'COACH' && user.coach_statut === 'PENDING') {
            return res.status(403).json({
                success: false,
                message: 'Votre compte coach est en attente de validation.'
            });
        }

        const userResponse = {
            id: user.id,
            email: user.email,
            nom: user.nom,
            prenom: user.prenom,
            type: user.type,
            score_fiabilite: user.type === 'COACH' ? user.coach_score : user.score_fiabilite,
            statut: user.coach_statut || null
        };
        if (user.type === 'COACH') {
            userResponse.coachId = user.coach_id;
        }

        res.json({ success: true, message: 'Connexion réussie !', user: userResponse });
    } catch (error) {
        console.error('❌ [LOGIN] ERREUR:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// ROUTES ADMIN (complètes)
// ========================================
router.get('/admin/coaches-pending', async (req, res) => {
    try {
        const [coaches] = await db.execute(
            `SELECT c.id, u.nom, u.prenom, u.email, c.specialites, c.biographie, 
                    c.tarif_horaire, c.annees_experience, c.certificat_path
             FROM coach c
             JOIN utilisateurs u ON c.utilisateur_id = u.id
             WHERE c.statut = 'PENDING'`
        );
        res.json({ success: true, coaches });
    } catch (error) {
        console.error('❌ [ADMIN] ERREUR:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

router.post('/admin/approve-coach/:id', async (req, res) => {
    try {
        const coachId = req.params.id;
        await db.execute('UPDATE coach SET statut = ? WHERE id = ?', ['APPROVED', coachId]);
        res.json({ success: true, message: 'Coach approuvé !' });
    } catch (error) {
        console.error('❌ [ADMIN] ERREUR:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

router.post('/admin/reject-coach/:id', async (req, res) => {
    try {
        const coachId = req.params.id;
        await db.execute('UPDATE coach SET statut = ? WHERE id = ?', ['REJECTED', coachId]);
        res.json({ success: true, message: 'Coach refusé' });
    } catch (error) {
        console.error('❌ [ADMIN] REJECT ERREUR:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

module.exports = router;