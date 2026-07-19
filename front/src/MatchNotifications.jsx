import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from './services/api';

function MatchNotifications({ userId, onUpdate }) {
    const navigate = useNavigate();
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');

    useEffect(() => {
        fetchPendingMatches();
    }, []);

    const fetchPendingMatches = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/posts/matches/pending/${userId}`);
            setMatches(response.data.matches || []);
        } catch (error) {
            console.error('Erreur chargement matchs:', error);
            setMessage('Impossible de charger les matchs.');
        } finally {
            setLoading(false);
        }
    };

    const handleAccept = async (matchId) => {
        try {
            await api.put(`/posts/matches/${matchId}/accept`, {
                utilisateur_id: userId
            });
            setMessage('✅ Demande acceptée ! Redirection...');   // ← CHANGÉ
            fetchPendingMatches();
            if (onUpdate) onUpdate();
            setTimeout(() => navigate(`/chat/${matchId}`), 800);
        } catch (error) {
            const errorMsg = error.response?.data?.message || 'Erreur lors de l\'acceptation.';
            setMessage('❌ ' + errorMsg);
        }
    };

    const handleRefuse = async (matchId) => {
        try {
            await api.put(`/posts/matches/${matchId}/refuse`, {
                utilisateur_id: userId
            });
            setMessage('❌ Demande refusée');   // ← CHANGÉ
            fetchPendingMatches();
            if (onUpdate) onUpdate();
        } catch (error) {
            const errorMsg = error.response?.data?.message || 'Erreur lors du refus.';
            setMessage('❌ ' + errorMsg);
        }
    };

    if (loading) return <p style={styles.loading}>⏳ Chargement...</p>;

    // Séparer les matchs en attente et acceptés
    const pendingMatches = matches.filter(m => m.statut === 'pending');
    const acceptedMatches = matches.filter(m => m.statut === 'accepted');

    if (pendingMatches.length === 0 && acceptedMatches.length === 0) {
        return (
            <div style={styles.container}>
                <p style={styles.empty}>Aucune demande pour le moment.</p>   {/* ← OPTIONNEL : « match » → « demande » */}
            </div>
        );
    }

    return (
        <div style={styles.container}>
            {message && <p style={message.includes('✅') ? styles.success : styles.error}>{message}</p>}

            {/* Matchs en attente */}
            {pendingMatches.length > 0 && (
                <>
                    <h3 style={styles.title}>📩 Demandes de contact en attente</h3>
                    {pendingMatches.map((match) => (
                        <div key={match.id} style={styles.card}>
                            <div style={styles.userInfo}>
                                <Link to={`/profile/${match.utilisateur2_id}`} style={styles.link}>
                                    <strong>{match.prenom} {match.nom}</strong>
                                </Link>
                                <span style={styles.email}>({match.email})</span>
                            </div>
                            <div style={styles.postInfo}>
                                <p><strong>Post :</strong> {match.post_titre || 'Post sportif'}</p>
                                <p><strong>Contenu :</strong> {match.post_contenu?.substring(0, 100)}...</p>
                            </div>
                            <div style={styles.actions}>
                                <button onClick={() => handleAccept(match.id)} style={styles.acceptBtn}>
                                    ✅ Accepter
                                </button>
                                <button onClick={() => handleRefuse(match.id)} style={styles.refuseBtn}>
                                    ❌ Refuser
                                </button>
                            </div>
                        </div>
                    ))}
                </>
            )}

            {/* Matchs acceptés (discussions actives) */}
            {acceptedMatches.length > 0 && (
                <>
                    <h3 style={styles.title}>💬 Vos discussions actives</h3>
                    {acceptedMatches.map((match) => {
                        // Afficher le nom de l'autre utilisateur
                        const otherUserId = match.utilisateur1_id === userId ? match.utilisateur2_id : match.utilisateur1_id;
                        return (
                            <div key={match.id} style={styles.card}>
                                <div style={styles.userInfo}>
                                    <Link to={`/profile/${otherUserId}`} style={styles.link}>
                                        <strong>{match.prenom} {match.nom}</strong>
                                    </Link>
                                    <span style={styles.email}>({match.email})</span>
                                </div>
                                <div style={styles.postInfo}>
                                    <p><strong>Post :</strong> {match.post_titre || 'Post sportif'}</p>
                                </div>
                                <div style={styles.actions}>
                                    <Link to={`/chat/${match.id}`} style={styles.chatLink}>
                                        💬 Voir la discussion
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </>
            )}
        </div>
    );
}

const styles = {
    container: {
        marginBottom: '20px',
        padding: '15px',
        backgroundColor: '#f9f9f9',
        borderRadius: '8px',
        border: '1px solid #ddd'
    },
    title: {
        marginTop: 0,
        marginBottom: '10px',
        fontSize: '18px'
    },
    card: {
        backgroundColor: '#fff',
        padding: '12px',
        borderRadius: '6px',
        marginBottom: '10px',
        border: '1px solid #eee'
    },
    userInfo: {
        fontWeight: 'bold',
        marginBottom: '5px'
    },
    email: {
        fontWeight: 'normal',
        color: '#666',
        fontSize: '14px',
        marginLeft: '10px'
    },
    postInfo: {
        fontSize: '14px',
        color: '#444',
        marginBottom: '8px'
    },
    actions: {
        display: 'flex',
        gap: '10px',
        alignItems: 'center',
        flexWrap: 'wrap'
    },
    acceptBtn: {
        padding: '6px 16px',
        backgroundColor: '#4CAF50',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer'
    },
    refuseBtn: {
        padding: '6px 16px',
        backgroundColor: '#f44336',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer'
    },
    chatLink: {
        color: '#2196F3',
        textDecoration: 'none',
        fontWeight: '500',
        fontSize: '14px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
    },
    link: {
        color: '#2196F3',
        textDecoration: 'none',
        cursor: 'pointer'
    },
    loading: {
        textAlign: 'center',
        color: '#999',
        fontSize: '14px'
    },
    empty: {
        textAlign: 'center',
        color: '#666',
        fontSize: '14px'
    },
    success: {
        color: '#155724',
        backgroundColor: '#d4edda',
        padding: '8px',
        borderRadius: '4px'
    },
    error: {
        color: '#721c24',
        backgroundColor: '#f8d7da',
        padding: '8px',
        borderRadius: '4px'
    }
};

export default MatchNotifications;