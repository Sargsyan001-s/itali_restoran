import { useEffect, useState } from 'react';
import { getCartItems } from '../api/cart';

export default function CartList() {
    const [cartItems, setCartItems] = useState([]);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadCartItems = async () => {
        try {
            setLoading(true);
            const data = await getCartItems();
            setCartItems(data);
            setError(null);
        } catch (err) {
            setError(err.message);
            console.error('Ошибка при загрузке корзины:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCartItems();
    }, []);

    const handleRefresh = () => {
        loadCartItems();
    };

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: '20px' }}>
                <div>Загрузка корзины...</div>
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

    if (!cartItems.length) {
        return (
            <div style={{ textAlign: 'center', padding: '20px' }}>
                <div>Корзина пуста</div>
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
                <h2>Корзина ({cartItems.length})</h2>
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
                {cartItems.map(item => (
                    <div key={item.id} style={{ 
                        border: '1px solid #dee2e6', 
                        padding: '20px', 
                        borderRadius: '8px',
                        backgroundColor: 'white',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                        <div style={{ marginBottom: '10px' }}>
                            <strong style={{ color: '#495057' }}>Пользователь:</strong> 
                            <span style={{ marginLeft: '8px', color: '#007bff' }}>{item.user_name}</span>
                        </div>
                        <div style={{ marginBottom: '10px' }}>
                            <strong style={{ color: '#495057' }}>Услуга:</strong> 
                            <span style={{ marginLeft: '8px', color: 'black' }}>{item.service_name}</span>
                        </div>
                        <div>
                            <strong style={{ color: '#495057' }}>Количество:</strong> 
                            <span style={{ marginLeft: '8px', fontWeight: 'bold', color: '#28a745' }}>{item.quantity}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}