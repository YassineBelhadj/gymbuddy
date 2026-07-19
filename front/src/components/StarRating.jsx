function StarRating({ rating, maxStars = 5 }) {
    const fullStars = Math.round(rating);
    return (
        <span style={{ display: 'inline-flex', gap: '2px' }}>
            {[...Array(maxStars)].map((_, i) => (
                <span key={i} style={{
                    color: i < fullStars ? '#FFD700' : '#ddd',
                    fontSize: '20px',
                    fontFamily: 'Arial, sans-serif'
                }}>
                    ★
                </span>
            ))}
        </span>
    );
}
export default StarRating;