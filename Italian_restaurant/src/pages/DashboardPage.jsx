import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext'; 
import { getOrders } from '../api/orders';
import './DashboardPage.css';

export default function DashboardPage() {
  const { user, updateUserProfile, changeUserPassword, token } = useAuth(); 
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    default_address: user?.default_address || ''
  });

  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || '',
        email: user.email || '',
        phone: user.phone || '',
        default_address: user.default_address || ''
      });
    }
  }, [user]);

  useEffect(() => {
    if (user && token && activeTab === 'orders') { 
      loadOrders();
    }
  }, [user, token, activeTab]); 

  const loadOrders = async () => {
    try {
      if (!token) {
        setMessage('Токен отсутствует');
        return;
      }
      
      setOrdersLoading(true);
      const ordersData = await getOrders(token); 
      const sortedOrders = ordersData.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setOrders(sortedOrders);
      setMessage('');
    } catch (error) {
      console.error('Ошибка при загрузке заказов:', error);
      setMessage('Ошибка при загрузке заказов: ' + error.message);
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await updateUserProfile(profileForm);
      setMessage('Профиль успешно обновлен');
    } catch (error) {
      setMessage('Ошибка при обновлении профиля: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage('Пароли не совпадают');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setMessage('Пароль должен содержать минимум 6 символов');
      return;
    }

    try {
      setLoading(true);
      await changeUserPassword(passwordForm.oldPassword, passwordForm.newPassword);
      setMessage('Пароль успешно изменен');
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      setMessage('Ошибка при смене пароля: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getOrderStatus = (order) => {
    const deliveryDate = new Date(order.delivery_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (order.status === 'cancelled') {
      return { text: '❌ Отменен', class: 'cancelled' };
    }
    
    if (deliveryDate < today && order.status !== 'delivered') {
      return { text: '✅ Доставлен', class: 'delivered' };
    }
    
    switch (order.status) {
      case 'pending': return { text: '⏳𐔌՞. .՞𐦯 Ожидание', class: 'pending' };
      case 'confirmed': return { text: '୨ৎ Подтвержден ୨ৎ', class: 'confirmed' };
      case 'delivered': return { text: '🚚 (ﾉ◕ヮ◕)ﾉ Доставлен', class: 'delivered' };
      default: return { text: '⏳ Ожидание', class: 'pending' };
    }
  };

  const getItemDescription = (item) => {
    if (item.description) return item.description;
    
    const descriptions = {
      'Карбонара': 'Классическая итальянская паста с беконом, сыром пармезан и соусом на основе яиц',
      'Лимонад домашний': 'Освежающий домашний лимонад со свежей мятой и льдом',
      'Лазанья': 'Традиционная итальянская лазанья с мясным соусом и сырной корочкой',
      'Маргарита': 'Классическая пицца с томатным соусом, моцареллой и свежим базиликом',
      'Пепперони': 'Пицца с острой колбасой пепперони и расплавленным сыром',
      'Цезарь': 'Салат Цезарь с хрустящими крутонами, пармезаном и соусом',
      'Тирамису': 'Итальянский десерт с кофейной пропиткой и кремом из маскарпоне',
      'Брускетта': 'Итальянские тосты с помидорами, чесноком и свежим базиликом',
      'Пенне болоньезе': 'Паста пенне с классическим мясным соусом болоньезе'
    };
    
    return descriptions[item.name] || 'Вкусное блюдо от нашего шеф-повара';
  };

  const getItemImage = (item) => {
    return item.image_url || 'https://i.pinimg.com/736x/2a/89/f0/2a89f04fadbbd3213f8e4fd1a4975cb1.jpg';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1>👨‍🍳 Добро пожаловать, {user?.full_name || user?.username}!</h1>
        <p>Управляйте вашим профилем и отслеживайте заказы</p>
      </div>
      
      <div className="dashboard-tabs">
        <button 
          className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <span className="tab-icon">👤</span>
          <span className="tab-text">Профиль</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          <span className="tab-icon">📦</span>
          <span className="tab-text">Мои заказы</span>
          {orders.length > 0 && <span className="orders-badge">{orders.length}</span>}
        </button>
        <button 
          className={`tab-btn ${activeTab === 'password' ? 'active' : ''}`}
          onClick={() => setActiveTab('password')}
        >
          <span className="tab-icon">🔒</span>
          <span className="tab-text">Сменить пароль</span>
        </button>
      </div>

      <div className="dashboard-content">
        {message && (
          <div className={`message ${message.includes('Ошибка') ? 'error' : 'success'}`}>
            <span className="message-icon">
              {message.includes('Ошибка') ? '❌' : '✅'}
            </span>
            {message}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="profile-section">
            <div className="section-header">
              <h2>📝 Редактирование профиля</h2>
              <p>Обновите ваши личные данные</p>
            </div>
            <form onSubmit={handleProfileUpdate} className="profile-form">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Полное имя</label>
                  <input
                    type="text"
                    value={profileForm.full_name}
                    onChange={(e) => setProfileForm({...profileForm, full_name: e.target.value})}
                    className="form-input"
                    required
                    placeholder="Введите ваше полное имя"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({...profileForm, email: e.target.value})}
                    className="form-input"
                    required
                    placeholder="your@email.com"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Телефон</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})}
                    className="form-input"
                    placeholder="+7 (XXX) XXX-XX-XX"
                  />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Адрес по умолчанию</label>
                  <input
                    type="text"
                    value={profileForm.default_address}
                    onChange={(e) => setProfileForm({...profileForm, default_address: e.target.value})}
                    className="form-input"
                    placeholder="Город, улица, дом, квартира"
                  />
                </div>
              </div>
              <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? (
                  <>
                    <div className="btn-spinner"></div>
                    Сохранение...
                  </>
                ) : (
                  '💾 Сохранить изменения'
                )}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="orders-section">
            <div className="section-header">
              <div className="header-content">
                <div>
                  <h2>📦 История заказов</h2>
                  <p>Все ваши текущие и завершенные заказы</p>
                </div>
                <button onClick={loadOrders} disabled={ordersLoading} className="refresh-btn">
                  {ordersLoading ? (
                    <>
                      <div className="btn-spinner"></div>
                      Загрузка...
                    </>
                  ) : (
                    '᯽ Обновить'
                  )}
                </button>
              </div>
            </div>
            
            {ordersLoading ? (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p>Загружаем ваши заказы...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📦</div>
                <h3>Заказов пока нет</h3>
                <p>Сделайте свой первый заказ в нашем меню!</p>
              </div>
            ) : (
              <div className="orders-grid">
                {orders.map(order => {
                  const status = getOrderStatus(order);
                  const totalItems = order.items?.reduce((sum, item) => sum + (item.quantity || 1), 0) || 0;
                  
                  return (
                    <div key={order.id} className="order-card">
                      <div className="order-card-header">
                        <div className="order-meta">
                          <span className="order-number">Заказ #{order.id}</span>
                          <span className="order-date">{formatDate(order.created_at)}</span>
                        </div>
                        <span className={`status-badge ${status.class}`}>
                          {status.text}
                        </span>
                      </div>

                      <div className="order-card-body">
                        <div className="order-info-grid">
                          <div className="info-item">
                            <span className="info-icon">📅</span>
                            <div>
                              <span className="info-label">Дата доставки</span>
                              <span className="info-value">{formatDate(order.delivery_date)}</span>
                            </div>
                          </div>
                          <div className="info-item">
                            <span className="info-icon">🏠</span>
                            <div>
                              <span className="info-label">Адрес</span>
                              <span className="info-value address">{order.delivery_address}</span>
                            </div>
                          </div>
                          <div className="info-item">
                            <span className="info-icon">💰</span>
                            <div>
                              <span className="info-label">Сумма</span>
                              <span className="info-value price">{order.total_price?.toLocaleString('ru-RU')} ₽</span>
                            </div>
                          </div>
                          <div className="info-item">
                            <span className="info-icon">📦</span>
                            <div>
                              <span className="info-label">Товаров</span>
                              <span className="info-value">{totalItems} шт.</span>
                            </div>
                          </div>
                        </div>

                        {order.items && order.items.length > 0 && (
                          <div className="order-items-section">
                            <h4 className="items-title">🍽️ Состав заказа</h4>
                            <div className="items-list">
                              {order.items.map((item, index) => (
                                <div key={index} className="order-item">
                                  <div className="item-image-container">
                                    <img 
                                      src={getItemImage(item)} 
                                      alt={item.name}
                                      className="item-image"
                                      onError={(e) => {
                                        e.target.src = 'https://i.pinimg.com/736x/2a/89/f0/2a89f04fadbbd3213f8e4fd1a4975cb1.jpg';
                                      }}
                                    />
                                    <div className="item-quantity-badge">{item.quantity}</div>
                                  </div>
                                  <div className="item-details">
                                    <div className="item-header">
                                      <span className="item-name">{item.name}</span>
                                      <span className="item-price">{item.price_at_order?.toLocaleString('ru-RU')} ₽</span>
                                    </div>
                                    <p className="item-description">
                                      {getItemDescription(item)}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'password' && (
          <div className="password-section">
            <div className="section-header">
              <h2>🔒 Смена пароля</h2>
              <p>Обновите пароль для вашей учетной записи</p>
            </div>
            <form onSubmit={handlePasswordChange} className="password-form">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Старый пароль</label>
                  <input
                    type="password"
                    value={passwordForm.oldPassword}
                    onChange={(e) => setPasswordForm({...passwordForm, oldPassword: e.target.value})}
                    className="form-input"
                    required
                    placeholder="Введите текущий пароль"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Новый пароль</label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                    className="form-input"
                    required
                    placeholder="Минимум 6 символов"
                    minLength="6"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Подтвердите пароль</label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                    className="form-input"
                    required
                    placeholder="Повторите новый пароль"
                    minLength="6"
                  />
                </div>
              </div>
              <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? (
                  <>
                    <div className="btn-spinner"></div>
                    Смена...
                  </>
                ) : (
                  '🔐 Сменить пароль'
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}