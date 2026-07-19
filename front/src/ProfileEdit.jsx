import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from './services/api';

function ProfileEdit() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [bio, setBio] = useState('');
    const [photoProfil, setPhotoProfil] = useState(null);
    const [photoCouverture, setPhotoCouverture] = useState(null);
    const [previewProfil, setPreviewProfil] = useState(null);
    const [previewCouverture, setPreviewCouverture] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        const storedUser = JSON.parse(localStorage.getItem('user'));
        if (!storedUser) {
            navigate('/login');
            return;
        }
        setUser(storedUser);
        setBio(storedUser.bio || '');
        if (storedUser.photo_profil) {
            setPreviewProfil(`http://localhost:5001/uploads/profiles/${storedUser.photo_profil}`);
        }
        if (storedUser.photo_couverture) {
            setPreviewCouverture(`http://localhost:5001/uploads/profiles/${storedUser.photo_couverture}`);
        }
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');

        const formData = new FormData();
        formData.append('bio', bio);
        if (photoProfil) formData.append('photo_profil', photoProfil);
        if (photoCouverture) formData.append('photo_couverture', photoCouverture);

        try {
            const response = await api.put(`/posts/users/${user.id}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const updatedUser = response.data.user;
            localStorage.setItem('user', JSON.stringify(updatedUser));
            setMessage('✅ Profil mis à jour !');
            setTimeout(() => navigate('/dashboard'), 1500);
        } catch (error) {
            console.error('Erreur mise à jour:', error);
            setMessage('❌ ' + (error.response?.data?.message || 'Erreur'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            maxWidth: '480px',
            margin: '30px auto',
            padding: '30px',
            borderRadius: '16px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
            fontFamily: 'Segoe UI, Arial, sans-serif',
            backgroundColor: '#fff'
        }}>
            <h2 style={{
                textAlign: 'center',
                color: '#333',
                marginBottom: '20px',
                fontSize: '24px'
            }}>
                ✏️ Modifier mon profil
            </h2>

            {message && (
                <div style={{
                    padding: '14px',
                    backgroundColor: message.includes('✅') ? '#d4edda' : '#f8d7da',
                    color: message.includes('✅') ? '#155724' : '#721c24',
                    borderRadius: '10px',
                    marginBottom: '15px',
                    textAlign: 'center',
                    fontWeight: '500'
                }}>
                    {message}
                </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Photo de profil */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <label style={{ fontSize: '14px', fontWeight: '600', color: '#444' }}>Photo de profil</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <label
                            htmlFor="photoProfil"
                            style={{
                                display: 'inline-block',
                                padding: '10px 16px',
                                backgroundColor: '#2196F3',
                                color: 'white',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '600',
                                border: 'none',
                                transition: 'background-color 0.2s'
                            }}
                            onMouseEnter={(e) => e.target.style.backgroundColor = '#1976D2'}
                            onMouseLeave={(e) => e.target.style.backgroundColor = '#2196F3'}
                        >
                            📷 Choisir une photo
                        </label>
                        <input
                            id="photoProfil"
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                                const file = e.target.files[0];
                                if (file) {
                                    setPhotoProfil(file);
                                    setPreviewProfil(URL.createObjectURL(file));
                                }
                            }}
                            style={{ display: 'none' }}
                        />
                        {previewProfil && <span style={{ fontSize: '13px', color: '#888' }}>✅ Image sélectionnée</span>}
                    </div>
                    {previewProfil && (
                        <img
                            src={previewProfil}
                            alt="Profil"
                            style={{
                                width: '100px',
                                height: '100px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                marginTop: '5px',
                                border: '2px solid #ddd'
                            }}
                        />
                    )}
                </div>

                {/* Photo de couverture */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <label style={{ fontSize: '14px', fontWeight: '600', color: '#444' }}>Photo de couverture</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <label
                            htmlFor="photoCouverture"
                            style={{
                                display: 'inline-block',
                                padding: '10px 16px',
                                backgroundColor: '#FF9800',
                                color: 'white',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '600',
                                border: 'none',
                                transition: 'background-color 0.2s'
                            }}
                            onMouseEnter={(e) => e.target.style.backgroundColor = '#F57C00'}
                            onMouseLeave={(e) => e.target.style.backgroundColor = '#FF9800'}
                        >
                            🖼️ Choisir une couverture
                        </label>
                        <input
                            id="photoCouverture"
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                                const file = e.target.files[0];
                                if (file) {
                                    setPhotoCouverture(file);
                                    setPreviewCouverture(URL.createObjectURL(file));
                                }
                            }}
                            style={{ display: 'none' }}
                        />
                        {previewCouverture && <span style={{ fontSize: '13px', color: '#888' }}>✅ Image sélectionnée</span>}
                    </div>
                    {previewCouverture && (
                        <img
                            src={previewCouverture}
                            alt="Couverture"
                            style={{
                                width: '100%',
                                maxHeight: '150px',
                                objectFit: 'cover',
                                marginTop: '5px',
                                borderRadius: '8px',
                                border: '1px solid #ddd'
                            }}
                        />
                    )}
                </div>

                {/* Biographie */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <label style={{ fontSize: '14px', fontWeight: '600', color: '#444' }}>Biographie</label>
                    <textarea
                        rows="4"
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Parlez de vous..."
                        style={{
                            padding: '12px 14px',
                            borderRadius: '10px',
                            border: '2px solid #ddd',
                            fontSize: '15px',
                            resize: 'vertical',
                            fontFamily: 'inherit',
                            transition: 'all 0.2s',
                            outline: 'none'
                        }}
                    />
                </div>

                {/* Boutons */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '10px',
                    marginTop: '10px'
                }}>
                    <button
                        type="button"
                        onClick={() => navigate('/dashboard')}
                        style={{
                            flex: 1,
                            padding: '14px',
                            backgroundColor: '#f44336',
                            color: 'white',
                            border: 'none',
                            borderRadius: '10px',
                            fontSize: '16px',
                            fontWeight: '600',
                            cursor: 'pointer'
                        }}
                    >
                        Annuler
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            flex: 2,
                            padding: '14px',
                            backgroundColor: '#4CAF50',
                            color: 'white',
                            border: 'none',
                            borderRadius: '10px',
                            fontSize: '16px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            opacity: loading ? 0.6 : 1
                        }}
                    >
                        {loading ? 'Enregistrement...' : 'Enregistrer'}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default ProfileEdit;