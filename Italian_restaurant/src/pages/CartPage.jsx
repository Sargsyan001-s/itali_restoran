import { useState, useEffect } from 'react';
import { useAuth } from "../context/AuthContext";
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { createOrder } from '../api/orders';
import OrderSummary from '../components/OrderSummary';
import './CartPage.css';

export default function CartPage() {
  const { user, token } = useAuth();
  const { cart, loading: cartLoading, clearCart, syncCart } = useCart();
  const navigate = useNavigate();

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.default_address) {
      setDeliveryAddress(user.default_address);
    }
  }, [user?.default_address]);

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    
    if (cart.items.length === 0) {
      setError('Корзина пуста');
      return;
    }

    if (!deliveryAddress.trim()) {
      setError('Введите адрес доставки');
      return;
    }

    if (!deliveryDate) {
      setError('Выберите дату доставки');
      return;
    }

    const selectedDate = new Date(deliveryDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (selectedDate < today) {
      setError('Дата доставки не может быть в прошлом');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      
      // Синхронизируем корзину с сервером перед оформлением заказа
      if (user && token) {
        await syncCart();
      }

      const order = await createOrder({
        delivery_address: deliveryAddress,
        delivery_date: deliveryDate,
        items: cart.items.map(item => ({
          service_id: item.id,
          quantity: item.quantity,
          price_at_order: item.price
        }))
      }, token);

      clearCart();
      navigate('/dashboard?order=success');

    } catch (err) {
      setError(err.message || 'Ошибка при оформлении заказа');
    } finally {
      setSubmitting(false);
    }
  };

  if (cartLoading) {
    return <div className="cart-page">Загрузка корзины...</div>;
  }

  return (
    <div className="cart-page">
      <OrderSummary />
      
      {cart.items.length > 0 && (
        <form onSubmit={handleCreateOrder} className="order-form">
          <h3>🚚 Данные для доставки</h3>
          
          <div className="form-group">
            <label>Адрес доставки:</label>
            <input
              type="text"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Введите адрес доставки"
              required
            />
          </div>

          <div className="form-group">
            <label>Дата доставки:</label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              required
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button 
            type="submit" 
            className="order-btn"
            disabled={submitting}
          >
            {submitting ? 'Оформление...' : '🍕 Оформить заказ'}
          </button>
        </form>
      )}
    </div>
  );
}