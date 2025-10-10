import { useEffect, useState } from 'react';
import { getReviews } from '../api/reviews';

export default function ReviewsList() {
    const [reviews, setReviews] = useState([]);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadReviews = async () => {
        try {
            setLoading(true);
            const data = await getReviews();
            setReviews(data);
            setError(null);
        } catch (err) {
            setError(err.message);
            console.error('Ошибка при загрузке отзывов:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadReviews();
    }, []);

    const handleRefresh = () => {
        loadReviews();
    };

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: '20px' }}>
                <div>Загрузка отзывов...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ color: 'red', padding: '20px' }}>
                <div>Ошибка: {error}</div>
                <button 
                    onClick={handleRefresh}
                    style={{ 
                        marginTop: '10px', 
                        padding: '8px 16px', 
                        backgroundColor: '#007bff', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '4px',
                        cursor: 'pointer'
                    }}
                >
                    Попробовать снова
                </button>
            </div>
        );
    }

    if (!reviews.length) {
        return (
            <div style={{ textAlign: 'center', padding: '20px' }}>
                <div>Отзывы не найдены</div>
                <button 
                    onClick={handleRefresh}
                    style={{ 
                        marginTop: '10px', 
                        padding: '8px 16px', 
                        backgroundColor: '#28a745', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '4px',
                        cursor: 'pointer'
                    }}
                >
                    Обновить
                </button>
            </div>
        );
    }

    return (
        <div style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2>Отзывы ({reviews.length})</h2>
                <button 
                    onClick={handleRefresh}
                    style={{ 
                        padding: '8px 16px', 
                        backgroundColor: '#6c757d', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '4px',
                        cursor: 'pointer'
                    }}
                >
                    Обновить
                </button>
            </div>
            
            <div style={{ display: 'grid', gap: '15px' }}>
                {reviews.map(review => (
                    <div key={review.id} style={{ 
                        border: '1px solid #dee2e6', 
                        padding: '20px', 
                        borderRadius: '8px',
                        backgroundColor: 'white',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                        <div style={{ marginBottom: '10px' }}>
                            <strong style={{ color: '#495057' }}>Пользователь:</strong> 
                            <span style={{ marginLeft: '8px', color: '#007bff' }}>{review.user_name}</span>
                        </div>
                        <div style={{ marginBottom: '10px' }}>
                            <strong style={{ color: '#495057' }}>Услуга:</strong> 
                            <span style={{ marginLeft: '8px', color: 'black' }}>{review.service_name}</span>
                        </div>
                        <div style={{ marginBottom: '10px' }}>
                            <strong style={{ color: '#495057' }}>Рейтинг:</strong> 
                            <span style={{ 
                                marginLeft: '8px', 
                                fontWeight: 'bold', 
                                color: review.rating >= 4 ? '#28a745' : 
                                       review.rating >= 3 ? '#ffc107' : '#dc3545'
                            }}>
                                {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)} ({review.rating}/5)
                            </span>
                        </div>
                        <div>
                            <strong style={{ color: '#495057' }}>Комментарий:</strong> 
                            <span style={{ marginLeft: '8px', color: '#6f42c1' }}>{review.comment || 'Без комментария'}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}