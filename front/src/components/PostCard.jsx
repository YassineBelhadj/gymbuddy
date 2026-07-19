import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

function PostCard({ post, currentUser, onRefresh }) {
    const [liked, setLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(post.likes_count || 0);
    const [comments, setComments] = useState(post.comments || []);
    const [showComments, setShowComments] = useState(false);
    const [newComment, setNewComment] = useState('');
    const [matchStatus, setMatchStatus] = useState(null);

    // ✅ Utiliser author_id (vient de l'API)
    const isAuthor = currentUser?.id === post.author_id;
    const isOffre = post.type === 'coach';
    const postType = post.type;
    const postId = post.post_id;

    const handleLike = async () => {
        try {
            const response = await api.post(`/posts/${postType}/${postId}/like`, {
                utilisateur_id: currentUser.id
            });
            if (response.data.action === 'liked') {
                setLiked(true);
                setLikesCount(prev => prev + 1);
            } else {
                setLiked(false);
                setLikesCount(prev => prev - 1);
            }
        } catch (error) {
            console.error('Erreur like:', error);
        }
    };

    const handleCommentSubmit = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        try {
            const response = await api.post(`/posts/${postType}/${postId}/comment`, {
                utilisateur_id: currentUser.id,
                contenu: newComment
            });
            const comment = {
                id: response.data.commentId,
                utilisateur_id: currentUser.id,
                contenu: newComment,
                date_commentaire: new Date().toISOString(),
                nom: currentUser.nom,
                prenom: currentUser.prenom
            };
            setComments([...comments, comment]);
            setNewComment('');
        } catch (error) {
            console.error('Erreur commentaire:', error);
        }
    };

    const handleMatch = async () => {
        try {
            const response = await api.post(`/posts/${postType}/${postId}/match`, {
                utilisateur_id: currentUser.id
            });
            if (response.data.success) {
                setMatchStatus('pending');
                alert('Demande de contact envoyée !');  // ← MODIFIÉ
            } else {
                alert(response.data.message || 'Erreur');
            }
        } catch (error) {
            console.error('Erreur match:', error);
            alert('Erreur lors de la demande de contact');  // ← MODIFIÉ
        }
    };

    const isOffreCoach = postType === 'coach';

    return (
        <div style={{
            ...styles.card,
            backgroundColor: isOffreCoach ? '#fff8e1' : '#ffffff',
            borderLeft: isOffreCoach ? '4px solid #FF9800' : 'none'
        }}>
            {isOffreCoach && (
                <div style={styles.coachBadge}>🏋️ Offre coach</div>
            )}

            <div style={styles.postHeader}>
                <div style={styles.userInfo}>
                    {/* ✅ Nom cliquable vers le profil (avec author_id) */}
                    <Link to={`/profile/${post.author_id}`} style={styles.userNameLink}>
                        {post.prenom} {post.nom}
                    </Link>
                    <span style={styles.userRole}>
                        {post.user_type === 'COACH' ? '🏋️ Coach' : '🏃 Sportif'}
                    </span>
                    <span style={styles.score}>⭐ {post.score_fiabilite || 50}</span>
                </div>
                <span style={styles.date}>
                    {new Date(post.date_creation).toLocaleString()}
                </span>
            </div>

            <div style={styles.content}>
                {isOffreCoach && post.titre && (
                    <h3 style={styles.offreTitle}>{post.titre}</h3>
                )}
                <p>{post.contenu}</p>
                {post.image_url && (
                    <img
                        src={`http://localhost:5001/uploads/posts/${post.image_url}`}
                        alt="Post"
                        style={styles.image}
                    />
                )}
                {isOffreCoach && (
                    <div style={styles.offreDetails}>
                        <p>💰 Tarif : {post.tarif ? post.tarif + ' €' : 'Non précisé'}</p>
                        <p>⏱️ Durée : {post.duree ? post.duree + ' min' : 'Non précisée'}</p>
                        <p>👥 Places : {post.nb_places || 'Non précisé'}</p>
                        <p>📅 Date : {post.date_offre || 'À définir'} {post.heure_offre ? ' à ' + post.heure_offre : ''}</p>
                        <p>📍 Lieu : {post.lieu || 'À définir'}</p>
                    </div>
                )}
            </div>

            <div style={styles.actions}>
                <button onClick={handleLike} style={styles.actionBtn}>
                    {liked ? '❤️' : '🤍'} {likesCount}
                </button>
                <button
                    onClick={() => setShowComments(!showComments)}
                    style={styles.actionBtn}
                >
                    💬 {comments.length}
                </button>
                {!isAuthor && (
                    <button
                        onClick={handleMatch}
                        style={{
                            ...styles.actionBtn,
                            backgroundColor: matchStatus === 'pending' ? '#ff9800' : '#4CAF50',
                            color: 'white'
                        }}
                        disabled={matchStatus === 'pending' || matchStatus === 'accepted'}
                    >
                        {matchStatus === 'pending' ? '⏳ En attente' :
                         matchStatus === 'accepted' ? '✅ Accepté' :   // ← MODIFIÉ
                         '📩 Contacter'}   {/* ← MODIFIÉ */}
                    </button>
                )}
                {isAuthor && (
                    <button
                        onClick={async () => {
                            if (window.confirm('Supprimer ce post ?')) {
                                try {
                                    await api.delete(`/posts/${postType}/${postId}`, {
                                        data: {
                                            utilisateur_id: currentUser.id,
                                            isAdmin: currentUser.type === 'ADMIN'
                                        }
                                    });
                                    onRefresh();
                                } catch (error) {
                                    console.error('Erreur suppression:', error);
                                    alert('Erreur');
                                }
                            }
                        }}
                        style={{ ...styles.actionBtn, color: '#f44336' }}
                    >
                        🗑️
                    </button>
                )}
            </div>

            {showComments && (
                <div style={styles.commentsSection}>
                    {comments.length > 0 ? (
                        comments.map(comment => (
                            <div key={comment.id} style={styles.comment}>
                                <strong>{comment.prenom} {comment.nom}</strong>
                                <span style={styles.commentDate}>
                                    {new Date(comment.date_commentaire).toLocaleString()}
                                </span>
                                <p>{comment.contenu}</p>
                            </div>
                        ))
                    ) : (
                        <p style={styles.noComments}>Aucun commentaire.</p>
                    )}
                    <form onSubmit={handleCommentSubmit} style={styles.commentForm}>
                        <input
                            type="text"
                            placeholder="Écrire un commentaire..."
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            style={styles.commentInput}
                        />
                        <button type="submit" style={styles.commentSubmit}>Envoyer</button>
                    </form>
                </div>
            )}
        </div>
    );
}

const styles = {
    card: {
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
        backgroundColor: '#fff',
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
    },
    coachBadge: {
        backgroundColor: '#FF9800',
        color: 'white',
        padding: '4px 8px',
        borderRadius: '4px',
        fontSize: '12px',
        fontWeight: 'bold',
        display: 'inline-block',
        marginBottom: '10px'
    },
    postHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '10px'
    },
    userInfo: {
        display: 'flex',
        gap: '10px',
        alignItems: 'center'
    },
    userNameLink: {
        fontWeight: 'bold',
        fontSize: '16px',
        color: '#2196F3',
        textDecoration: 'none',
        cursor: 'pointer'
    },
    userRole: {
        fontSize: '12px',
        color: '#666'
    },
    score: {
        fontSize: '12px',
        backgroundColor: '#FFD700',
        padding: '2px 6px',
        borderRadius: '12px'
    },
    date: {
        fontSize: '12px',
        color: '#999'
    },
    content: {
        marginBottom: '12px'
    },
    offreTitle: {
        margin: '0 0 5px 0',
        color: '#333'
    },
    image: {
        maxWidth: '100%',
        maxHeight: '400px',
        borderRadius: '8px',
        marginTop: '10px'
    },
    offreDetails: {
        marginTop: '10px',
        backgroundColor: '#f5f5f5',
        padding: '10px',
        borderRadius: '6px'
    },
    actions: {
        display: 'flex',
        gap: '15px',
        marginTop: '10px',
        borderTop: '1px solid #eee',
        paddingTop: '10px'
    },
    actionBtn: {
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        fontSize: '14px',
        padding: '5px 10px',
        borderRadius: '4px',
        display: 'flex',
        alignItems: 'center',
        gap: '5px'
    },
    commentsSection: {
        marginTop: '10px',
        borderTop: '1px solid #eee',
        paddingTop: '10px'
    },
    comment: {
        backgroundColor: '#f9f9f9',
        padding: '8px',
        borderRadius: '6px',
        marginBottom: '8px'
    },
    commentDate: {
        fontSize: '10px',
        color: '#999',
        marginLeft: '10px'
    },
    noComments: {
        color: '#999',
        fontSize: '14px',
        margin: '5px 0'
    },
    commentForm: {
        display: 'flex',
        gap: '10px',
        marginTop: '10px'
    },
    commentInput: {
        flex: 1,
        padding: '8px 12px',
        borderRadius: '20px',
        border: '1px solid #ddd',
        outline: 'none'
    },
    commentSubmit: {
        padding: '8px 16px',
        backgroundColor: '#2196F3',
        color: 'white',
        border: 'none',
        borderRadius: '20px',
        cursor: 'pointer'
    }
};

export default PostCard;