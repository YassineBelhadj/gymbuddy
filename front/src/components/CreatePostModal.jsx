import { useState } from 'react';
import api from '../services/api';

function CreatePostModal({ onClose, onSuccess, currentUser }) {
    const [contenu, setContenu] = useState('');
    const [image, setImage] = useState(null);
    const [isOffre, setIsOffre] = useState(false);
    const [titreOffre, setTitreOffre] = useState('');
    const [description, setDescription] = useState('');
    const [tarif, setTarif] = useState('');
    const [duree, setDuree] = useState('');
    const [nbPlaces, setNbPlaces] = useState('');
    const [dateOffre, setDateOffre] = useState('');
    const [heureOffre, setHeureOffre] = useState('');
    const [lieu, setLieu] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const isCoach = currentUser?.type === 'COACH';

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        // 🔍 Récupérer l'utilisateur depuis localStorage (plus fiable que currentUser)
        let user = null;
        try {
            const stored = JSON.parse(localStorage.getItem('user'));
            if (stored && stored.id) {
                user = stored;
            } else {
                user = currentUser;
            }
        } catch (err) {
            user = currentUser;
        }

        if (!user || !user.id) {
            setError('Erreur : utilisateur non identifié. Déconnectez-vous et reconnectez-vous.');
            setLoading(false);
            return;
        }

        // 🔍 LOG pour déboguer
        console.log('📤 Envoi post avec utilisateur :', {
            id: user.id,
            type: user.type,
            nom: user.nom
        });

        const userId = parseInt(user.id);
        if (isNaN(userId) || userId <= 0) {
            setError('Erreur : ID utilisateur invalide.');
            setLoading(false);
            return;
        }

        const formData = new FormData();

        if (isCoach && isOffre) {
            // Offre coach → endpoint /posts/coach
            if (!titreOffre.trim()) {
                setError('Le titre de l\'offre est obligatoire.');
                setLoading(false);
                return;
            }
            if (!user.coachId) {
                setError('Erreur : votre compte coach n\'est pas reconnu.');
                setLoading(false);
                return;
            }
            formData.append('coach_id', user.coachId);
            formData.append('titre_offre', titreOffre);
            formData.append('description', description || '');
            formData.append('tarif', tarif || '');
            formData.append('duree', duree || '');
            formData.append('nb_places', nbPlaces || '');
            formData.append('date_offre', dateOffre || '');
            formData.append('heure_offre', heureOffre || '');
            formData.append('lieu', lieu || '');
            if (image) formData.append('image', image);

            try {
                await api.post('/posts/coach', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                onSuccess();
            } catch (err) {
                console.error('Erreur création offre:', err);
                const msg = err.response?.data?.message || 'Erreur lors de la création de l\'offre.';
                setError(msg);
            } finally {
                setLoading(false);
            }
        } else {
            // Post normal → endpoint /posts/user
            if (!contenu.trim()) {
                setError('Le contenu est obligatoire.');
                setLoading(false);
                return;
            }

            formData.append('utilisateur_id', userId);
            formData.append('contenu', contenu);
            if (image) formData.append('image', image);

            try {
                const response = await api.post('/posts/user', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                console.log('✅ Réponse backend :', response.data);
                onSuccess();
            } catch (err) {
                console.error('Erreur création post:', err);
                const msg = err.response?.data?.message || 'Erreur lors de la création du post.';
                setError(msg);
            } finally {
                setLoading(false);
            }
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000
        }}>
            <div style={{
                backgroundColor: '#fff',
                padding: '30px',
                borderRadius: '12px',
                maxWidth: '600px',
                width: '90%',
                maxHeight: '80vh',
                overflowY: 'auto',
                position: 'relative'
            }}>
                <h2 style={{ marginTop: 0 }}>✏️ Créer un nouveau post</h2>
                <button
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '10px',
                        right: '15px',
                        background: 'transparent',
                        border: 'none',
                        fontSize: '24px',
                        cursor: 'pointer'
                    }}
                >
                    ✕
                </button>

                {error && <p style={{ color: '#f44336', fontSize: '14px' }}>{error}</p>}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {isCoach && (
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '5px' }}>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={isOffre}
                                    onChange={(e) => setIsOffre(e.target.checked)}
                                />
                                📅 C'est une offre coach
                            </label>
                        </div>
                    )}

                    {isOffre && isCoach ? (
                        // Champs pour offre coach
                        <>
                            <input
                                type="text"
                                placeholder="Titre de l'offre *"
                                value={titreOffre}
                                onChange={(e) => setTitreOffre(e.target.value)}
                                style={{
                                    padding: '10px 12px',
                                    borderRadius: '6px',
                                    border: '1px solid #ddd',
                                    fontSize: '14px'
                                }}
                                required
                            />
                            <textarea
                                placeholder="Description de l'offre"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows="3"
                                style={{
                                    padding: '10px',
                                    borderRadius: '8px',
                                    border: '1px solid #ddd',
                                    fontSize: '16px',
                                    resize: 'vertical',
                                    fontFamily: 'inherit'
                                }}
                            />
                            <input
                                type="number"
                                placeholder="Tarif (€)"
                                value={tarif}
                                onChange={(e) => setTarif(e.target.value)}
                                style={{
                                    padding: '10px 12px',
                                    borderRadius: '6px',
                                    border: '1px solid #ddd',
                                    fontSize: '14px'
                                }}
                            />
                            <input
                                type="number"
                                placeholder="Durée (minutes)"
                                value={duree}
                                onChange={(e) => setDuree(e.target.value)}
                                style={{
                                    padding: '10px 12px',
                                    borderRadius: '6px',
                                    border: '1px solid #ddd',
                                    fontSize: '14px'
                                }}
                            />
                            <input
                                type="number"
                                placeholder="Nombre de places"
                                value={nbPlaces}
                                onChange={(e) => setNbPlaces(e.target.value)}
                                style={{
                                    padding: '10px 12px',
                                    borderRadius: '6px',
                                    border: '1px solid #ddd',
                                    fontSize: '14px'
                                }}
                            />
                            <input
                                type="date"
                                value={dateOffre}
                                onChange={(e) => setDateOffre(e.target.value)}
                                style={{
                                    padding: '10px 12px',
                                    borderRadius: '6px',
                                    border: '1px solid #ddd',
                                    fontSize: '14px'
                                }}
                            />
                            <input
                                type="time"
                                value={heureOffre}
                                onChange={(e) => setHeureOffre(e.target.value)}
                                style={{
                                    padding: '10px 12px',
                                    borderRadius: '6px',
                                    border: '1px solid #ddd',
                                    fontSize: '14px'
                                }}
                            />
                            <input
                                type="text"
                                placeholder="Lieu"
                                value={lieu}
                                onChange={(e) => setLieu(e.target.value)}
                                style={{
                                    padding: '10px 12px',
                                    borderRadius: '6px',
                                    border: '1px solid #ddd',
                                    fontSize: '14px'
                                }}
                            />
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setImage(e.target.files[0])}
                                style={{ padding: '10px 0' }}
                            />
                        </>
                    ) : (
                        // Champs pour post normal
                        <>
                            <textarea
                                placeholder="Quoi de neuf ? *"
                                value={contenu}
                                onChange={(e) => setContenu(e.target.value)}
                                rows="4"
                                style={{
                                    padding: '10px',
                                    borderRadius: '8px',
                                    border: '1px solid #ddd',
                                    fontSize: '16px',
                                    resize: 'vertical',
                                    fontFamily: 'inherit'
                                }}
                                required
                            />
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setImage(e.target.files[0])}
                                style={{ padding: '10px 0' }}
                            />
                        </>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            style={{
                                padding: '10px 20px',
                                backgroundColor: '#f44336',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer'
                            }}
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                padding: '10px 20px',
                                backgroundColor: '#4CAF50',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer'
                            }}
                        >
                            {loading ? 'Publication...' : 'Publier'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default CreatePostModal;