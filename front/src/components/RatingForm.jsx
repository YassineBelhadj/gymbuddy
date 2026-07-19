import { useState } from 'react';
import api from '../services/api';

function RatingForm({ targetUserId, onSuccess }) {
    const [ratings, setRatings] = useState({ note: 0, note_behavior: 0, note_knowledge: 0 });
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handleStarClick = (field, value) => {
        setRatings(prev => ({ ...prev, [field]: value }));
    };

    const submit = async () => {
        if (ratings.note === 0) {
            setMessage('⚠️ Veuillez noter le profil (⭐).');
            return;
        }
        setLoading(true);
        setMessage('');
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            // ✅ Correction : ajout de /posts/
            await api.post('/posts/avis', {
                donneur_id: user.id,
                receveur_id: targetUserId,
                note: ratings.note,
                note_behavior: ratings.note_behavior || null,
                note_knowledge: ratings.note_knowledge || null,
                commentaire: comment
            });
            setMessage('✅ Merci pour votre avis !');
            if (onSuccess) onSuccess();
        } catch (error) {
            setMessage('❌ ' + (error.response?.data?.message || 'Erreur'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.container}>
            <h4>⭐ Noter cet utilisateur</h4>
            <p style={{ fontSize: '14px', color: '#666' }}>⭐ Profil est obligatoire. Les autres sont facultatifs.</p>

            <div style={styles.criteria}>
                <label style={styles.label}>⭐ Profil <span style={{ color: 'red' }}>*</span></label>
                <div style={styles.stars}>
                    {[1,2,3,4,5].map((star) => (
                        <span key={star} onClick={() => handleStarClick('note', star)} style={{ ...styles.star, color: star <= ratings.note ? '#FFD700' : '#ddd' }}>★</span>
                    ))}
                </div>
            </div>

            <div style={styles.criteria}>
                <label style={styles.label}>🤝 Comportement <span style={{ color: '#999', fontSize: '12px' }}>(optionnel)</span></label>
                <div style={styles.stars}>
                    {[1,2,3,4,5].map((star) => (
                        <span key={star} onClick={() => handleStarClick('note_behavior', star)} style={{ ...styles.star, color: star <= ratings.note_behavior ? '#FFD700' : '#ddd' }}>★</span>
                    ))}
                </div>
            </div>

            <div style={styles.criteria}>
                <label style={styles.label}>📚 Connaissances <span style={{ color: '#999', fontSize: '12px' }}>(optionnel)</span></label>
                <div style={styles.stars}>
                    {[1,2,3,4,5].map((star) => (
                        <span key={star} onClick={() => handleStarClick('note_knowledge', star)} style={{ ...styles.star, color: star <= ratings.note_knowledge ? '#FFD700' : '#ddd' }}>★</span>
                    ))}
                </div>
            </div>

            <div style={styles.criteria}>
                <label style={styles.label}>💬 Commentaire (optionnel)</label>
                <textarea rows="3" placeholder="Votre retour..." value={comment} onChange={(e) => setComment(e.target.value)} style={styles.textarea} />
            </div>

            <button onClick={submit} disabled={loading} style={styles.button}>{loading ? 'Envoi...' : '📨 Envoyer l\'avis'}</button>
            {message && <p style={message.includes('✅') ? styles.success : styles.error}>{message}</p>}
        </div>
    );
}

const styles = {
    container: { border: '1px solid #ddd', padding: '20px', borderRadius: '12px', marginTop: '20px', backgroundColor: '#fafafa' },
    criteria: { marginBottom: '15px' },
    label: { display: 'block', fontWeight: '600', marginBottom: '4px', fontSize: '14px', color: '#333' },
    stars: { display: 'flex', gap: '5px' },
    star: { fontSize: '28px', cursor: 'pointer', transition: 'color 0.2s', userSelect: 'none' },
    textarea: { width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #ccc', fontFamily: 'inherit', fontSize: '14px', resize: 'vertical' },
    button: { padding: '10px 20px', backgroundColor: '#4CAF50', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '16px' },
    success: { color: 'green', marginTop: '10px' },
    error: { color: 'red', marginTop: '10px' }
};

export default RatingForm;