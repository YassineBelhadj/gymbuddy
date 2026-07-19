const express = require('express');
const router = express.Router();
const db = require('../config/database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const QRCode = require('qrcode');
const crypto = require('crypto');

// ========================================
// CONFIGURATION MULTER (images de posts)
// ========================================
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/posts/');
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
        const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif'];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Format non autorisé. Utilisez JPG, PNG ou GIF.'));
        }
    }
});

if (!fs.existsSync('uploads/posts/')) {
    fs.mkdirSync('uploads/posts/', { recursive: true });
}

// ========================================
// CONFIGURATION MULTER (images de profil)
// ========================================
const uploadProfile = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, 'uploads/profiles/');
        },
        filename: (req, file, cb) => {
            const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9);
            cb(null, uniqueName + path.extname(file.originalname));
        }
    }),
    limits: { fileSize: 10 * 1024 * 1024 }
});

if (!fs.existsSync('uploads/profiles/')) {
    fs.mkdirSync('uploads/profiles/', { recursive: true });
}

// ========================================
// GET /api/posts — Fil d'actualité
// ========================================
router.get('/', async (req, res) => {
    try {
        const { categorie } = req.query;
        let query = '';

        if (categorie === 'offre_coach') {
            query = `
                SELECT 
                    'coach' as type,
                    pc.id as post_id,
                    pc.coach_id as author_id,
                    pc.titre_offre as titre,
                    pc.description as contenu,
                    pc.tarif,
                    pc.duree,
                    pc.nb_places,
                    pc.date_offre,
                    pc.heure_offre,
                    pc.lieu,
                    pc.image_url,
                    pc.date_creation,
                    u.nom,
                    u.prenom,
                    u.type as user_type,
                    u.score_fiabilite,
                    (SELECT COUNT(*) FROM likes WHERE post_type = 'coach' AND post_id = pc.id) as likes_count,
                    (SELECT COUNT(*) FROM commentaires WHERE post_type = 'coach' AND post_id = pc.id) as comments_count,
                    (SELECT COUNT(*) FROM matchs WHERE post_type = 'coach' AND post_id = pc.id AND statut = 'accepted') as matchs_count
                FROM posts_coach pc
                JOIN coach c ON pc.coach_id = c.id
                JOIN utilisateurs u ON c.utilisateur_id = u.id
                ORDER BY pc.date_creation DESC
            `;
        } else if (categorie === 'public') {
            query = `
                SELECT 
                    'user' as type,
                    pu.id as post_id,
                    pu.utilisateur_id as author_id,
                    NULL as titre,
                    pu.contenu,
                    NULL as tarif,
                    NULL as duree,
                    NULL as nb_places,
                    NULL as date_offre,
                    NULL as heure_offre,
                    NULL as lieu,
                    pu.image_url,
                    pu.date_creation,
                    u.nom,
                    u.prenom,
                    u.type as user_type,
                    u.score_fiabilite,
                    (SELECT COUNT(*) FROM likes WHERE post_type = 'user' AND post_id = pu.id) as likes_count,
                    (SELECT COUNT(*) FROM commentaires WHERE post_type = 'user' AND post_id = pu.id) as comments_count,
                    (SELECT COUNT(*) FROM matchs WHERE post_type = 'user' AND post_id = pu.id AND statut = 'accepted') as matchs_count
                FROM posts_user pu
                JOIN utilisateurs u ON pu.utilisateur_id = u.id
                ORDER BY pu.date_creation DESC
            `;
        } else {
            // Mixte (tout)
            query = `
                (SELECT 
                    'user' as type,
                    pu.id as post_id,
                    pu.utilisateur_id as author_id,
                    NULL as titre,
                    pu.contenu,
                    NULL as tarif,
                    NULL as duree,
                    NULL as nb_places,
                    NULL as date_offre,
                    NULL as heure_offre,
                    NULL as lieu,
                    pu.image_url,
                    pu.date_creation,
                    u.nom,
                    u.prenom,
                    u.type as user_type,
                    u.score_fiabilite,
                    (SELECT COUNT(*) FROM likes WHERE post_type = 'user' AND post_id = pu.id) as likes_count,
                    (SELECT COUNT(*) FROM commentaires WHERE post_type = 'user' AND post_id = pu.id) as comments_count,
                    (SELECT COUNT(*) FROM matchs WHERE post_type = 'user' AND post_id = pu.id AND statut = 'accepted') as matchs_count
                FROM posts_user pu
                JOIN utilisateurs u ON pu.utilisateur_id = u.id)

                UNION ALL

                (SELECT 
                    'coach' as type,
                    pc.id as post_id,
                    pc.coach_id as author_id,
                    pc.titre_offre as titre,
                    pc.description as contenu,
                    pc.tarif,
                    pc.duree,
                    pc.nb_places,
                    pc.date_offre,
                    pc.heure_offre,
                    pc.lieu,
                    pc.image_url,
                    pc.date_creation,
                    u.nom,
                    u.prenom,
                    u.type as user_type,
                    u.score_fiabilite,
                    (SELECT COUNT(*) FROM likes WHERE post_type = 'coach' AND post_id = pc.id) as likes_count,
                    (SELECT COUNT(*) FROM commentaires WHERE post_type = 'coach' AND post_id = pc.id) as comments_count,
                    (SELECT COUNT(*) FROM matchs WHERE post_type = 'coach' AND post_id = pc.id AND statut = 'accepted') as matchs_count
                FROM posts_coach pc
                JOIN coach c ON pc.coach_id = c.id
                JOIN utilisateurs u ON c.utilisateur_id = u.id)

                ORDER BY date_creation DESC
            `;
        }

        const [posts] = await db.execute(query);
        res.json({ success: true, posts });
    } catch (error) {
        console.error('❌ Erreur GET /posts:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// ✅ NOUVEAU : GET /api/posts/user/:userId — Récupérer les posts d'un utilisateur
// ========================================
router.get('/user/:userId', async (req, res) => {
    try {
        const userId = req.params.userId;
        console.log(`📥 Récupération des posts pour l'utilisateur ${userId}`);

        const query = `
            (SELECT 
                'user' as type,
                pu.id as post_id,
                pu.utilisateur_id as author_id,
                NULL as titre,
                pu.contenu,
                NULL as tarif,
                NULL as duree,
                NULL as nb_places,
                NULL as date_offre,
                NULL as heure_offre,
                NULL as lieu,
                pu.image_url,
                pu.date_creation,
                u.nom,
                u.prenom,
                u.type as user_type,
                u.score_fiabilite,
                (SELECT COUNT(*) FROM likes WHERE post_type = 'user' AND post_id = pu.id) as likes_count,
                (SELECT COUNT(*) FROM commentaires WHERE post_type = 'user' AND post_id = pu.id) as comments_count,
                (SELECT COUNT(*) FROM matchs WHERE post_type = 'user' AND post_id = pu.id AND statut = 'accepted') as matchs_count
            FROM posts_user pu
            JOIN utilisateurs u ON pu.utilisateur_id = u.id
            WHERE pu.utilisateur_id = ?)

            UNION ALL

            (SELECT 
                'coach' as type,
                pc.id as post_id,
                pc.coach_id as author_id,
                pc.titre_offre as titre,
                pc.description as contenu,
                pc.tarif,
                pc.duree,
                pc.nb_places,
                pc.date_offre,
                pc.heure_offre,
                pc.lieu,
                pc.image_url,
                pc.date_creation,
                u.nom,
                u.prenom,
                u.type as user_type,
                u.score_fiabilite,
                (SELECT COUNT(*) FROM likes WHERE post_type = 'coach' AND post_id = pc.id) as likes_count,
                (SELECT COUNT(*) FROM commentaires WHERE post_type = 'coach' AND post_id = pc.id) as comments_count,
                (SELECT COUNT(*) FROM matchs WHERE post_type = 'coach' AND post_id = pc.id AND statut = 'accepted') as matchs_count
            FROM posts_coach pc
            JOIN coach c ON pc.coach_id = c.id
            JOIN utilisateurs u ON c.utilisateur_id = u.id
            WHERE c.utilisateur_id = ?)

            ORDER BY date_creation DESC
        `;

        const [posts] = await db.execute(query, [userId, userId]);
        res.json({ success: true, posts });
    } catch (error) {
        console.error('❌ Erreur GET /user/:userId:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// POST /api/posts/user — Créer un post utilisateur
// ========================================
router.post('/user', upload.single('image'), async (req, res) => {
    try {
        console.log('📥 [POST /user] Body reçu :', req.body);
        console.log('📥 [POST /user] Fichier reçu :', req.file);

        const { utilisateur_id, contenu } = req.body;

        if (!utilisateur_id) {
            return res.status(400).json({ success: false, message: 'utilisateur_id requis' });
        }
        if (!contenu || contenu.trim() === '') {
            return res.status(400).json({ success: false, message: 'Le contenu du post est obligatoire' });
        }

        const userId = parseInt(utilisateur_id, 10);
        const [userExists] = await db.execute('SELECT id, email FROM utilisateurs WHERE id = ?', [userId]);
        if (userExists.length === 0) {
            return res.status(400).json({ success: false, message: `Utilisateur avec l'id ${userId} non trouvé` });
        }

        let image_url = null;
        if (req.file) image_url = req.file.filename;

        const [result] = await db.execute(
            'INSERT INTO posts_user (utilisateur_id, contenu, image_url) VALUES (?, ?, ?)',
            [userId, contenu, image_url]
        );

        console.log('✅ Post créé avec ID :', result.insertId);

        res.status(201).json({
            success: true,
            message: 'Post créé !',
            postId: result.insertId,
            type: 'user'
        });
    } catch (error) {
        console.error('❌ ERREUR SQL POST /user :', error);
        res.status(500).json({ success: false, message: 'Erreur serveur: ' + error.message });
    }
});

// ========================================
// POST /api/posts/coach — Créer une offre coach
// ========================================
router.post('/coach', upload.single('image'), async (req, res) => {
    try {
        const { coach_id, titre_offre, description, tarif, duree, nb_places, date_offre, heure_offre, lieu } = req.body;
        if (!coach_id || !titre_offre) {
            return res.status(400).json({ success: false, message: 'coach_id et titre_offre requis' });
        }

        const [coachExists] = await db.execute('SELECT id FROM coach WHERE id = ?', [coach_id]);
        if (coachExists.length === 0) {
            return res.status(400).json({ success: false, message: 'Coach invalide' });
        }

        let image_url = null;
        if (req.file) image_url = req.file.filename;

        const [result] = await db.execute(
            `INSERT INTO posts_coach 
             (coach_id, titre_offre, description, tarif, duree, nb_places, date_offre, heure_offre, lieu, image_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [coach_id, titre_offre, description, tarif, duree, nb_places, date_offre, heure_offre, lieu, image_url]
        );

        res.status(201).json({
            success: true,
            message: 'Offre coach créée !',
            postId: result.insertId,
            type: 'coach'
        });
    } catch (error) {
        console.error('❌ Erreur POST /posts/coach:', error);
        if (req.file) fs.unlinkSync(req.file.path);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// GET /api/posts/matches/pending/:user_id — Matchs en attente/acceptés
// ========================================
router.get('/matches/pending/:user_id', async (req, res) => {
    try {
        const userId = req.params.user_id;
        console.log('📥 Récupération des matchs pour userId :', userId);

        const [matches] = await db.execute(
            `SELECT m.*, 
                    u.nom, u.prenom, u.email,
                    CASE WHEN m.post_type = 'user' THEN pu.contenu ELSE pc.description END as post_contenu,
                    CASE WHEN m.post_type = 'user' THEN NULL ELSE pc.titre_offre END as post_titre
             FROM matchs m
             JOIN utilisateurs u ON m.utilisateur2_id = u.id
             LEFT JOIN posts_user pu ON m.post_id = pu.id AND m.post_type = 'user'
             LEFT JOIN posts_coach pc ON m.post_id = pc.id AND m.post_type = 'coach'
             WHERE (m.utilisateur1_id = ? OR m.utilisateur2_id = ?)
               AND m.statut IN ('pending', 'accepted')
             ORDER BY m.date_match DESC`,
            [userId, userId]
        );

        console.log('✅ Matchs trouvés :', matches.length);
        res.json({ success: true, matches });
    } catch (error) {
        console.error('❌ Erreur GET /matches/pending:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// PUT /api/matches/:id/accept — Accepter un match
// ========================================
router.put('/matches/:id/accept', async (req, res) => {
    try {
        const matchId = req.params.id;
        const { utilisateur_id } = req.body;

        const [match] = await db.execute(
            'SELECT utilisateur1_id FROM matchs WHERE id = ?',
            [matchId]
        );
        if (match.length === 0) return res.status(404).json({ success: false, message: 'Match introuvable' });

        if (match[0].utilisateur1_id !== parseInt(utilisateur_id)) {
            return res.status(403).json({ success: false, message: 'Non autorisé' });
        }

        await db.execute('UPDATE matchs SET statut = ? WHERE id = ?', ['accepted', matchId]);

        await db.execute(
            'INSERT INTO messages (match_id, expediteur_id, contenu) VALUES (?, ?, ?)',
            [matchId, utilisateur_id, "✅ Match accepté ! Vous pouvez maintenant discuter."]
        );

        res.json({ success: true, message: 'Match accepté' });
    } catch (error) {
        console.error('❌ Erreur PUT /matches/:id/accept:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// PUT /api/matches/:id/refuse — Refuser un match
// ========================================
router.put('/matches/:id/refuse', async (req, res) => {
    try {
        const matchId = req.params.id;
        const { utilisateur_id } = req.body;

        const [match] = await db.execute(
            'SELECT utilisateur1_id FROM matchs WHERE id = ?',
            [matchId]
        );
        if (match.length === 0) return res.status(404).json({ success: false, message: 'Match introuvable' });

        if (match[0].utilisateur1_id !== parseInt(utilisateur_id)) {
            return res.status(403).json({ success: false, message: 'Non autorisé' });
        }

        await db.execute('UPDATE matchs SET statut = ? WHERE id = ?', ['refused', matchId]);

        res.json({ success: true, message: 'Match refusé' });
    } catch (error) {
        console.error('❌ Erreur PUT /matches/:id/refuse:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// POST /api/posts/avis — Ajouter un avis (3 dimensions)
// ========================================
router.post('/avis', async (req, res) => {
    try {
        const { donneur_id, receveur_id, note, note_behavior, note_knowledge, commentaire } = req.body;

        if (donneur_id === receveur_id) {
            return res.status(400).json({ success: false, message: 'Vous ne pouvez pas vous noter vous-même' });
        }
        const [existing] = await db.execute(
            'SELECT id FROM avis WHERE donneur_id = ? AND receveur_id = ?',
            [donneur_id, receveur_id]
        );
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'Vous avez déjà noté cet utilisateur' });
        }

        await db.execute(
            `INSERT INTO avis (donneur_id, receveur_id, note, note_behavior, note_knowledge, commentaire)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [donneur_id, receveur_id, note, note_behavior, note_knowledge, commentaire]
        );

        // Recalcul du score de fiabilité
        const [avg] = await db.execute(
            `SELECT AVG(
                (note + COALESCE(note_behavior, note) + COALESCE(note_knowledge, note)) / 
                (1 + (note_behavior IS NOT NULL) + (note_knowledge IS NOT NULL))
            ) as avg_note
            FROM avis WHERE receveur_id = ?`,
            [receveur_id]
        );
        const newScore = Math.round((avg[0].avg_note / 5) * 100);
        await db.execute(
            'UPDATE utilisateurs SET score_fiabilite = ? WHERE id = ?',
            [newScore, receveur_id]
        );

        res.status(201).json({ success: true, message: 'Avis ajouté avec succès' });
    } catch (error) {
        console.error('❌ Erreur POST /avis :', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// GET /api/posts/users/:id/stats — Statistiques (CORRIGÉ)
// ========================================
router.get('/users/:id/stats', async (req, res) => {
    try {
        const userId = req.params.id;
        console.log(`📊 Stats pour l'utilisateur ${userId}`);

        const [result] = await db.execute(
            `SELECT 
                AVG(note) as avg_note,
                AVG(note_behavior) as avg_behavior,
                AVG(note_knowledge) as avg_knowledge,
                COUNT(*) as total_avis
             FROM avis 
             WHERE receveur_id = ?`,
            [userId]
        );

        const avgNote = parseFloat(result[0]?.avg_note) || 0;
        const avgBehavior = parseFloat(result[0]?.avg_behavior) || 0;
        const avgKnowledge = parseFloat(result[0]?.avg_knowledge) || 0;
        const totalAvis = parseInt(result[0]?.total_avis) || 0;

        const ratingScore = Math.round((avgNote / 5) * 100);
        const behaviorScore = avgBehavior ? Math.round((avgBehavior / 5) * 100) : 0;
        const knowledgeScore = avgKnowledge ? Math.round((avgKnowledge / 5) * 100) : 0;

        let globalScore = 0, count = 0;
        if (avgNote > 0) { globalScore += ratingScore; count++; }
        if (avgBehavior > 0) { globalScore += behaviorScore; count++; }
        if (avgKnowledge > 0) { globalScore += knowledgeScore; count++; }
        globalScore = count > 0 ? Math.round(globalScore / count) : 0;

        res.json({
            success: true,
            stats: {
                avgNote: parseFloat(avgNote.toFixed(1)),
                avgBehavior: parseFloat(avgBehavior.toFixed(1)),
                avgKnowledge: parseFloat(avgKnowledge.toFixed(1)),
                totalAvis,
                ratingScore,
                behaviorScore,
                knowledgeScore,
                globalScore,
                reliability: 0,
                totalSessions: 0,
                confirmedSessions: 0
            }
        });
    } catch (error) {
        console.error('❌ Erreur GET /users/:id/stats :', error);
        res.status(500).json({
            success: false,
            message: 'Erreur SQL',
            sqlMessage: error.sqlMessage || error.message,
            sql: error.sql
        });
    }
});

// ========================================
// GET /api/posts/users/:id — Récupérer les infos d'un utilisateur
// ========================================
router.get('/users/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        console.log('🔍 Récupération utilisateur ID :', userId);

        const [users] = await db.execute('SELECT * FROM utilisateurs WHERE id = ?', [userId]);

        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'Utilisateur introuvable' });
        }

        res.json({ success: true, user: users[0] });
    } catch (error) {
        console.error('❌ Erreur GET /users/:id :', error);
        res.status(500).json({ success: false, message: 'Erreur serveur: ' + error.message });
    }
});

// ========================================
// PUT /api/posts/users/:id — Mettre à jour le profil
// ========================================
router.put('/users/:id', uploadProfile.fields([
    { name: 'photo_profil', maxCount: 1 },
    { name: 'photo_couverture', maxCount: 1 }
]), async (req, res) => {
    try {
        console.log('📥 req.files :', req.files);
        console.log('📥 req.body :', req.body);

        const userId = req.params.id;
        const { bio } = req.body;

        const [userExists] = await db.execute('SELECT id FROM utilisateurs WHERE id = ?', [userId]);
        if (userExists.length === 0) {
            return res.status(404).json({ success: false, message: 'Utilisateur introuvable' });
        }

        let updateFields = [];
        let values = [];

        if (bio !== undefined && bio !== null) {
            updateFields.push('bio = ?');
            values.push(bio);
        }

        if (req.files && req.files['photo_profil'] && req.files['photo_profil'][0]) {
            updateFields.push('photo_profil = ?');
            values.push(req.files['photo_profil'][0].filename);
        }
        if (req.files && req.files['photo_couverture'] && req.files['photo_couverture'][0]) {
            updateFields.push('photo_couverture = ?');
            values.push(req.files['photo_couverture'][0].filename);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({ success: false, message: 'Aucun champ à mettre à jour' });
        }

        values.push(userId);
        const query = `UPDATE utilisateurs SET ${updateFields.join(', ')} WHERE id = ?`;
        console.log('🔍 QUERY :', query);
        console.log('🔍 VALUES :', values);

        await db.execute(query, values);

        const [user] = await db.execute('SELECT * FROM utilisateurs WHERE id = ?', [userId]);

        res.json({ success: true, message: 'Profil mis à jour', user: user[0] });
    } catch (error) {
        console.error('❌ Erreur PUT /users/:id :', error);
        res.status(500).json({ success: false, message: 'Erreur serveur: ' + error.message });
    }
});

// ========================================
// GET /api/posts/messages/:matchId — Récupérer les messages
// ========================================
router.get('/messages/:matchId', async (req, res) => {
    try {
        const matchId = req.params.matchId;
        const [messages] = await db.execute(
            `SELECT m.*, u.nom, u.prenom 
             FROM messages m
             JOIN utilisateurs u ON m.expediteur_id = u.id
             WHERE m.match_id = ?
             ORDER BY m.date_envoi ASC`,
            [matchId]
        );
        res.json({ success: true, messages });
    } catch (error) {
        console.error('❌ Erreur GET /messages:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// POST /api/posts/messages — Envoyer un message
// ========================================
router.post('/messages', async (req, res) => {
    try {
        const { match_id, expediteur_id, contenu } = req.body;
        if (!match_id || !expediteur_id || !contenu) {
            return res.status(400).json({ success: false, message: 'match_id, expediteur_id et contenu requis' });
        }
        const [result] = await db.execute(
            'INSERT INTO messages (match_id, expediteur_id, contenu) VALUES (?, ?, ?)',
            [match_id, expediteur_id, contenu]
        );
        res.status(201).json({
            success: true,
            message: 'Message envoyé',
            messageId: result.insertId
        });
    } catch (error) {
        console.error('❌ Erreur POST /messages:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// POST /api/seances — Planifier une séance (QR code) — optionnel
// ========================================
router.post('/seances', async (req, res) => {
    try {
        const { match_id, date_heure, lieu } = req.body;

        const [match] = await db.execute(
            'SELECT id, statut FROM matchs WHERE id = ?',
            [match_id]
        );
        if (match.length === 0) return res.status(404).json({ success: false, message: 'Match introuvable' });
        if (match[0].statut !== 'accepted') {
            return res.status(400).json({ success: false, message: 'Le match doit être accepté' });
        }

        const token = crypto.randomBytes(16).toString('hex');
        const qrCodeData = `seance:${match_id}:${token}`;

        const qrFilename = `qr_${match_id}_${Date.now()}.png`;
        const qrPath = path.join(__dirname, '../uploads/qrcodes/', qrFilename);
        if (!fs.existsSync(path.join(__dirname, '../uploads/qrcodes/'))) {
            fs.mkdirSync(path.join(__dirname, '../uploads/qrcodes/'), { recursive: true });
        }

        await QRCode.toFile(qrPath, qrCodeData);

        const [result] = await db.execute(
            'INSERT INTO seances (match_id, date_heure, lieu, qr_code, statut) VALUES (?, ?, ?, ?, ?)',
            [match_id, date_heure, lieu, qrFilename, 'planifiee']
        );

        res.status(201).json({
            success: true,
            message: 'Séance planifiée',
            seanceId: result.insertId,
            qrCodeUrl: `/uploads/qrcodes/${qrFilename}`
        });
    } catch (error) {
        console.error('❌ Erreur POST /seances:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// PUT /api/posts/:type/:id — Modifier un post (GÉNÉRIQUE)
// ========================================
router.put('/:type/:id', async (req, res) => {
    try {
        const { type, id } = req.params;
        const { utilisateur_id, contenu, titre_offre, tarif, duree, nb_places, date_offre, heure_offre, lieu } = req.body;

        let table, idField;
        if (type === 'user') {
            table = 'posts_user';
            idField = 'utilisateur_id';
        } else if (type === 'coach') {
            table = 'posts_coach';
            idField = 'coach_id';
        } else {
            return res.status(400).json({ success: false, message: 'Type invalide' });
        }

        const [post] = await db.execute(`SELECT ${idField} FROM ${table} WHERE id = ?`, [id]);
        if (post.length === 0) return res.status(404).json({ success: false, message: 'Post introuvable' });

        let isAuthor = false;
        if (type === 'user') {
            isAuthor = post[0].utilisateur_id === parseInt(utilisateur_id);
        } else {
            const [coach] = await db.execute('SELECT utilisateur_id FROM coach WHERE id = ?', [post[0].coach_id]);
            if (coach.length > 0) {
                isAuthor = coach[0].utilisateur_id === parseInt(utilisateur_id);
            }
        }

        if (!isAuthor) {
            return res.status(403).json({ success: false, message: 'Non autorisé' });
        }

        let query, params;
        if (type === 'user') {
            query = `UPDATE posts_user SET contenu = ? WHERE id = ?`;
            params = [contenu, id];
        } else {
            query = `UPDATE posts_coach SET titre_offre = ?, description = ?, tarif = ?, duree = ?, nb_places = ?, date_offre = ?, heure_offre = ?, lieu = ? WHERE id = ?`;
            params = [titre_offre, contenu, tarif, duree, nb_places, date_offre, heure_offre, lieu, id];
        }

        await db.execute(query, params);
        res.json({ success: true, message: 'Post modifié' });
    } catch (error) {
        console.error('❌ Erreur PUT /posts/:type/:id:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// DELETE /api/posts/:type/:id — Supprimer un post
// ========================================
router.delete('/:type/:id', async (req, res) => {
    try {
        const { type, id } = req.params;
        const { utilisateur_id, isAdmin } = req.body;

        let table, idField;
        if (type === 'user') {
            table = 'posts_user';
            idField = 'utilisateur_id';
        } else if (type === 'coach') {
            table = 'posts_coach';
            idField = 'coach_id';
        } else {
            return res.status(400).json({ success: false, message: 'Type invalide' });
        }

        const [post] = await db.execute(`SELECT ${idField}, image_url FROM ${table} WHERE id = ?`, [id]);
        if (post.length === 0) return res.status(404).json({ success: false, message: 'Post introuvable' });

        let isAuthor = false;
        if (type === 'user') {
            isAuthor = post[0].utilisateur_id === parseInt(utilisateur_id);
        } else {
            const [coach] = await db.execute('SELECT utilisateur_id FROM coach WHERE id = ?', [post[0].coach_id]);
            if (coach.length > 0) {
                isAuthor = coach[0].utilisateur_id === parseInt(utilisateur_id);
            }
        }

        if (!isAdmin && !isAuthor) {
            return res.status(403).json({ success: false, message: 'Non autorisé' });
        }

        if (post[0].image_url) {
            const filePath = path.join(__dirname, '../uploads/posts/', post[0].image_url);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }

        await db.execute(`DELETE FROM ${table} WHERE id = ?`, [id]);
        res.json({ success: true, message: 'Post supprimé' });
    } catch (error) {
        console.error('❌ Erreur DELETE /posts/:type/:id:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// POST /api/posts/:type/:id/like — Toggle like
// ========================================
router.post('/:type/:id/like', async (req, res) => {
    try {
        const { type, id } = req.params;
        const { utilisateur_id } = req.body;

        if (!utilisateur_id) return res.status(400).json({ success: false, message: 'utilisateur_id requis' });

        const [existing] = await db.execute(
            'SELECT id FROM likes WHERE post_type = ? AND post_id = ? AND utilisateur_id = ?',
            [type, id, utilisateur_id]
        );

        if (existing.length > 0) {
            await db.execute('DELETE FROM likes WHERE post_type = ? AND post_id = ? AND utilisateur_id = ?', [type, id, utilisateur_id]);
            return res.json({ success: true, action: 'unliked' });
        } else {
            await db.execute('INSERT INTO likes (post_type, post_id, utilisateur_id) VALUES (?, ?, ?)', [type, id, utilisateur_id]);
            return res.json({ success: true, action: 'liked' });
        }
    } catch (error) {
        console.error('❌ Erreur POST /posts/:type/:id/like:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// POST /api/posts/:type/:id/comment — Ajouter un commentaire
// ========================================
router.post('/:type/:id/comment', async (req, res) => {
    try {
        const { type, id } = req.params;
        const { utilisateur_id, contenu } = req.body;

        if (!utilisateur_id || !contenu) {
            return res.status(400).json({ success: false, message: 'utilisateur_id et contenu requis' });
        }

        const [result] = await db.execute(
            'INSERT INTO commentaires (post_type, post_id, utilisateur_id, contenu) VALUES (?, ?, ?, ?)',
            [type, id, utilisateur_id, contenu]
        );

        res.status(201).json({
            success: true,
            message: 'Commentaire ajouté',
            commentId: result.insertId
        });
    } catch (error) {
        console.error('❌ Erreur POST /posts/:type/:id/comment:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ========================================
// POST /api/posts/:type/:id/match — Demander un match
// ========================================
router.post('/:type/:id/match', async (req, res) => {
    try {
        const { type, id } = req.params;
        const { utilisateur_id } = req.body;

        if (!utilisateur_id) {
            return res.status(400).json({ success: false, message: 'utilisateur_id requis' });
        }

        let authorId;
        if (type === 'user') {
            const [post] = await db.execute('SELECT utilisateur_id FROM posts_user WHERE id = ?', [id]);
            if (post.length === 0) {
                return res.status(404).json({ success: false, message: 'Post introuvable' });
            }
            authorId = post[0].utilisateur_id;
        } else if (type === 'coach') {
            const [post] = await db.execute(
                'SELECT c.utilisateur_id FROM posts_coach pc JOIN coach c ON pc.coach_id = c.id WHERE pc.id = ?',
                [id]
            );
            if (post.length === 0) {
                return res.status(404).json({ success: false, message: 'Post introuvable' });
            }
            authorId = post[0].utilisateur_id;
        } else {
            return res.status(400).json({ success: false, message: 'Type de post invalide' });
        }

        if (authorId === parseInt(utilisateur_id)) {
            return res.status(400).json({ success: false, message: 'Vous ne pouvez pas matcher avec votre propre post' });
        }

        const [existing] = await db.execute(
            'SELECT id, statut FROM matchs WHERE post_type = ? AND post_id = ? AND utilisateur1_id = ? AND utilisateur2_id = ?',
            [type, id, authorId, utilisateur_id]
        );

        if (existing.length > 0) {
            const statut = existing[0].statut;
            if (statut === 'pending') {
                return res.status(400).json({ success: false, message: 'Demande de match déjà envoyée', statut: 'pending' });
            } else if (statut === 'accepted') {
                return res.status(400).json({ success: false, message: 'Match déjà accepté', statut: 'accepted' });
            } else if (statut === 'refused') {
                return res.status(400).json({ success: false, message: 'Match refusé', statut: 'refused' });
            }
        }

        const [result] = await db.execute(
            'INSERT INTO matchs (post_type, post_id, utilisateur1_id, utilisateur2_id, statut) VALUES (?, ?, ?, ?, ?)',
            [type, id, authorId, utilisateur_id, 'pending']
        );

        res.status(201).json({
            success: true,
            message: 'Demande de match envoyée avec succès',
            matchId: result.insertId
        });
    } catch (error) {
        console.error('❌ Erreur POST /posts/:type/:id/match:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur: ' + error.message });
    }
});

module.exports = router;