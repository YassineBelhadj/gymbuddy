import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from './services/api';
import StarRating from './components/StarRating';
import RatingForm from './components/RatingForm';
import PostCard from './components/PostCard';   // ← Import ajouté

function Profile() {
    const { userId } = useParams();
    const [user, setUser] = useState(null);
    const [stats, setStats] = useState(null);
    const [posts, setPosts] = useState([]);          // ← Nouvel état
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentUserId, setCurrentUserId] = useState(null);

    useEffect(() => {
        // Récupérer l'utilisateur connecté
        const stored = JSON.parse(localStorage.getItem('user'));
        if (stored) setCurrentUserId(stored.id);

        const fetchData = async () => {
            try {
                // ✅ Appel API pour récupérer les posts de l'utilisateur
                const [userRes, statsRes, postsRes] = await Promise.all([
                    api.get(`/posts/users/${userId}`),
                    api.get(`/posts/users/${userId}/stats`),
                    api.get(`/posts/user/${userId}`)   // ← Nouvel appel
                ]);
                setUser(userRes.data.user);
                setStats(statsRes.data.stats);
                setPosts(postsRes.data.posts || []);
                setError('');
            } catch (err) {
                console.error('❌ Erreur chargement profil :', err);
                if (err.response) {
                    console.error('📌 Status :', err.response.status);
                    console.error('📌 Données :', err.response.data);
                    setError(`Erreur ${err.response.status}: ${err.response.data?.message || err.response.data?.error || 'Erreur serveur'}`);
                } else if (err.request) {
                    setError('Impossible de contacter le serveur.');
                } else {
                    setError('Erreur inconnue : ' + err.message);
                }
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [userId]);

    if (loading) return <div style={styles.loading}>⏳ Chargement...</div>;
    if (error) return <div style={styles.error}>{error}</div>;
    if (!user) return <div style={styles.error}>Utilisateur non trouvé.</div>;

    const canRate = currentUserId && currentUserId !== parseInt(userId);

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                {/* Photo de couverture */}
                {user.photo_couverture && (
                    <img
                        src={`http://localhost:5001/uploads/profiles/${user.photo_couverture}`}
                        alt="Couverture"
                        style={styles.cover}
                    />
                )}

                {/* En-tête (avatar + nom) */}
                <div style={styles.header}>
                    {user.photo_profil ? (
                        <img
                            src={`http://localhost:5001/uploads/profiles/${user.photo_profil}`}
                            alt="Profil"
                            style={styles.avatar}
                        />
                    ) : (
                        <div style={styles.avatar}>👤</div>
                    )}
                    <h1>{user.prenom} {user.nom}</h1>
                </div>

                {/* Affichage des 3 notes */}
                <div style={styles.statsContainer}>
                    <div style={styles.statsGrid}>
                        <div style={styles.statItem}>
                            <span style={styles.statLabel}>⭐ Profil</span>
                            <StarRating rating={stats?.avgNote || 0} />
                            <span style={styles.statValue}>{stats?.avgNote?.toFixed(1) || 0}</span>
                        </div>
                        <div style={styles.statItem}>
                            <span style={styles.statLabel}>🤝 Comportement</span>
                            <StarRating rating={stats?.avgBehavior || 0} />
                            <span style={styles.statValue}>{stats?.avgBehavior?.toFixed(1) || 0}</span>
                        </div>
                        <div style={styles.statItem}>
                            <span style={styles.statLabel}>📚 Connaissances</span>
                            <StarRating rating={stats?.avgKnowledge || 0} />
                            <span style={styles.statValue}>{stats?.avgKnowledge?.toFixed(1) || 0}</span>
                        </div>
                    </div>
                    <div style={styles.detailStats}>
                        <span>
                            {stats?.totalAvis || 0} avis · 
                            Score global : <strong>{stats?.globalScore || 0}</strong> / 100
                        </span>
                        <span style={{ marginLeft: '15px' }}>
                            ✅ Fiabilité : {stats?.reliability || 0}%
                        </span>
                    </div>
                </div>

                {/* Informations personnelles */}
                <div style={styles.info}>
                    <p><strong>📧 Email :</strong> {user.email}</p>
                    <p><strong>👤 Rôle :</strong> {user.type === 'COACH' ? '🏋️ Coach' : '🏃 Sportif'}</p>
                    <p><strong>📅 Membre depuis :</strong> {new Date(user.date_creation).toLocaleDateString()}</p>
                    {user.bio && (
                        <div style={styles.bio}>
                            <strong>📝 Biographie :</strong>
                            <p>{user.bio}</p>
                        </div>
                    )}
                </div>

                {/* Formulaire de notation (visible uniquement si l'utilisateur peut noter) */}
                {canRate && (
                    <div style={{ padding: '0 20px 20px' }}>
                        <RatingForm 
                            targetUserId={userId} 
                            onSuccess={() => {
                                window.location.reload();
                            }} 
                        />
                    </div>
                )}

                {/* ✅ Affichage des posts de l'utilisateur */}
                <div style={styles.postsSection}>
                    <h2 style={styles.postsTitle}>📰 Posts de {user.prenom}</h2>
                    {posts.length === 0 ? (
                        <p style={styles.noPosts}>Aucun post pour le moment.</p>
                    ) : (
                        <div style={styles.postsList}>
                            {posts.map((post) => (
                                <PostCard
                                    key={post.post_id}
                                    post={post}
                                    currentUser={currentUserId ? { id: currentUserId } : null}
                                    onRefresh={() => {}}   // Pas de rafraîchissement nécessaire ici
                                />
                            ))}
                        </div>
                    )}
                </div>

                <Link to="/dashboard" style={styles.backBtn}>← Retour au fil d'actualité</Link>
            </div>
        </div>
    );
}

// Styles (ajout des nouveaux styles pour la section posts)
const styles = {
    container: {
        maxWidth: '700px',   // un peu plus large pour les posts
        margin: '40px auto',
        padding: '20px',
        fontFamily: 'Segoe UI, Arial, sans-serif'
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: '12px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
        overflow: 'hidden'
    },
    cover: {
        width: '100%',
        height: '200px',
        objectFit: 'cover'
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        padding: '20px',
        borderBottom: '2px solid #eee'
    },
    avatar: {
        width: '80px',
        height: '80px',
        borderRadius: '50%',
        backgroundColor: '#f0f0f0',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        fontSize: '40px',
        overflow: 'hidden'
    },
    statsContainer: {
        padding: '20px',
        backgroundColor: '#f5f5f5',
        borderBottom: '1px solid #eee'
    },
    statsGrid: {
        display: 'flex',
        justifyContent: 'space-around',
        textAlign: 'center',
        gap: '10px',
        flexWrap: 'wrap'
    },
    statItem: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
    },
    statLabel: {
        fontSize: '14px',
        fontWeight: '500',
        color: '#444'
    },
    statValue: {
        fontSize: '18px',
        fontWeight: 'bold',
        color: '#333',
        marginTop: '2px'
    },
    detailStats: {
        textAlign: 'center',
        marginTop: '10px',
        fontSize: '14px',
        color: '#666'
    },
    info: {
        padding: '20px',
        fontSize: '16px',
        lineHeight: '1.8'
    },
    bio: {
        backgroundColor: '#f9f9f9',
        padding: '10px',
        borderRadius: '6px',
        marginTop: '10px'
    },
    postsSection: {
        padding: '20px',
        borderTop: '1px solid #eee'
    },
    postsTitle: {
        fontSize: '20px',
        marginTop: 0,
        marginBottom: '15px',
        color: '#333'
    },
    postsList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '20px'
    },
    noPosts: {
        color: '#999',
        fontSize: '16px',
        textAlign: 'center',
        padding: '20px 0'
    },
    backBtn: {
        display: 'inline-block',
        margin: '20px',
        padding: '10px 20px',
        backgroundColor: '#2196F3',
        color: 'white',
        textDecoration: 'none',
        borderRadius: '6px',
        border: 'none',
        cursor: 'pointer'
    },
    loading: {
        textAlign: 'center',
        padding: '40px',
        fontSize: '18px',
        color: '#999'
    },
    error: {
        textAlign: 'center',
        padding: '40px',
        fontSize: '18px',
        color: '#f44336'
    }
};

export default Profile;