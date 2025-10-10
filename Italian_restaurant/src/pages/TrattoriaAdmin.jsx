import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { getServices, deleteService, createService, updateService } from '../api/services';
import { getCategories } from '../api/categories';
import { getUsers, deleteUser, restoreUser } from '../api/users';
import './TrattoriaAdmin.css';

export default function TrattoriaAdmin() {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [deletedUsers, setDeletedUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('services');
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    duration_minutes: '',
    category_id: '',
    image_url: '', 
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  // Редирект если не админ
  useEffect(() => {
    if (user && user.role !== 'admin') {
      console.log('❌ Доступ запрещен: пользователь не админ');
      navigate('/');
    }
  }, [user, navigate]);

  // Загрузка данных
  useEffect(() => {
    if (user?.role === 'admin' && token) {
      loadServices();
      loadCategories();
      loadUsers();
    }
  }, [user, token]);

  const loadServices = async () => {
    try {
      const data = await getServices();
      setServices(data);
    } catch (err) {
      console.error('Ошибка загрузки услуг:', err);
      setMessage('❌ Ошибка загрузки услуг: ' + err.message);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Ошибка загрузки категорий:', err);
      setMessage('❌ Ошибка загрузки категорий: ' + err.message);
    }
  };

  const loadUsers = async () => {
    try {
      const data = await getUsers(token);
      const activeUsers = data.filter(u => !u.deleted_at);
      const deletedUsers = data.filter(u => u.deleted_at);
      setUsers(activeUsers);
      setDeletedUsers(deletedUsers);
    } catch (err) {
      console.error('Ошибка загрузки пользователей:', err);
      setMessage('❌ Ошибка загрузки пользователей: ' + err.message);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ 
      ...prev, 
      [name]: name === 'price' || name === 'duration_minutes' 
        ? (value === '' ? '' : parseFloat(value) || '') 
        : value 
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.price || !formData.category_id) {
      setMessage('❌ Заполните обязательные поля: название, цена и категория');
      return;
    }

    setLoading(true);
    try {
      const serviceData = {
        ...formData,
        price: parseFloat(formData.price),
        duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : 0,
        // image_url может быть пустой строкой — бэкенд примет null
      };

      if (editingId) {
        await updateService(editingId, serviceData, token);
        setMessage('✅ Услуга успешно обновлена');
      } else {
        await createService(serviceData, token);
        setMessage('✅ Услуга успешно добавлена');
      }
      
      setFormData({ 
        name: '', 
        description: '', 
        price: '', 
        duration_minutes: '', 
        category_id: '',
        image_url: '', 
      });
      setEditingId(null);
      loadServices();
    } catch (err) {
      console.error('Ошибка сохранения услуги:', err);
      setMessage('❌ Ошибка: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (service) => {
    setEditingId(service.id);
    setFormData({
      name: service.name,
      description: service.description || '',
      price: service.price,
      duration_minutes: service.duration_minutes || '',
      category_id: service.category_id,
      image_url: service.image_url || '', 
    });
    setMessage('');
  };

  const handleDeleteService = async (id) => {
    if (!window.confirm('❌ Вы уверены, что хотите удалить эту услугу?')) return;
    
    setActionLoading(`service-${id}`);
    try {
      await deleteService(id, token);
      setMessage('✅ Услуга успешно удалена');
      loadServices();
    } catch (err) {
      console.error('Ошибка удаления услуги:', err);
      setMessage('❌ Ошибка удаления: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`❌ Вы уверены, что хотите удалить пользователя "${userName}"?`)) {
      return;
    }

    setActionLoading(`user-delete-${userId}`);
    try {
      await deleteUser(userId, token);
      setMessage('✅ Пользователь успешно удален');
      loadUsers();
    } catch (err) {
      console.error('Ошибка удаления пользователя:', err);
      setMessage('❌ Ошибка удаления пользователя: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRestoreUser = async (userId, userName) => {
    if (!window.confirm(`✅ Вы уверены, что хотите восстановить пользователя "${userName}"?`)) {
      return;
    }

    setActionLoading(`user-restore-${userId}`);
    try {
      await restoreUser(userId, token);
      setMessage('✅ Пользователь успешно восстановлен');
      loadUsers();
    } catch (err) {
      console.error('Ошибка восстановления пользователя:', err);
      setMessage('❌ Ошибка восстановления пользователя: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({ 
      name: '', 
      description: '', 
      price: '', 
      duration_minutes: '', 
      category_id: '',
      image_url: '',
    });
    setMessage('');
  };

  if (user?.role !== 'admin') {
    return (
      <div className="admin-access-denied">
        <h2>⛔ Доступ запрещен</h2>
        <p>У вас нет прав для доступа к админ-панели.</p>
        <button onClick={() => navigate('/')}>Вернуться на главную</button>
      </div>
    );
  }

  return (
    <div className="trattoria-admin">
      <div className="admin-header">
        <h2>👨‍🍳 Админ-панель — Trattoria Italiana</h2>
        <p>Управление меню, услугами и пользователями</p>
      </div>

      {message && (
        <div className={`admin-message ${message.includes('❌') ? 'error' : 'success'}`}>
          {message}
        </div>
      )}

      <div className="admin-tabs">
        <button 
          className={`tab-button ${activeTab === 'services' ? 'active' : ''}`}
          onClick={() => setActiveTab('services')}
        >
          📋 Услуги ({services.length})
        </button>
        <button 
          className={`tab-button ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          👥 Активные пользователи ({users.length})
        </button>
        <button 
          className={`tab-button ${activeTab === 'deletedUsers' ? 'active' : ''}`}
          onClick={() => setActiveTab('deletedUsers')}
        >
          🗑️ Удаленные пользователи ({deletedUsers.length})
        </button>
      </div>

      {activeTab === 'services' && (
        <>
          <form onSubmit={handleSubmit} className="service-form">
            <h3>{editingId ? '✏️ Редактировать услугу' : '➕ Добавить новую услугу'}</h3>
            
            <div className="form-row">
              <div className="form-group">
                <label>Название *</label>
                <input
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Название блюда"
                  required
                  disabled={loading}
                />
              </div>
              
              <div className="form-group">
                <label>Категория *</label>
                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleInputChange}
                  required
                  disabled={loading}
                >
                  <option value="">Выберите категорию</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Описание</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Описание блюда..."
                rows="3"
                disabled={loading}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Цена (₽) *</label>
                <input
                  name="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={handleInputChange}
                  placeholder="0.00"
                  required
                  disabled={loading}
                />
              </div>
              
              <div className="form-group">
                <label>Время приготовления (мин)</label>
                <input
                  name="duration_minutes"
                  type="number"
                  min="0"
                  value={formData.duration_minutes}
                  onChange={handleInputChange}
                  placeholder="0"
                  disabled={loading}
                />
              </div>
            </div>

            {/*  Поле для URL изображения */}
            <div className="form-group">
              <label>URL изображения (опционально)</label>
              <input
                name="image_url"
                type="url"
                value={formData.image_url}
                onChange={handleInputChange}
                placeholder="https://example.com/image.jpg"
                disabled={loading}
              />
              {formData.image_url && (
                <div className="image-preview">
                  <img 
                    src={formData.image_url} 
                    alt="Предпросмотр" 
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'block';
                    }}
                  />
                  <div className="image-error" style={{ display: 'none', color: '#d32f2f', marginTop: '0.5rem' }}>
                    ❌ Не удалось загрузить изображение
                  </div>
                </div>
              )}
            </div>

            <div className="form-actions">
              <button 
                type="submit" 
                className="submit-btn"
                disabled={loading}
              >
                {loading ? '⏳ Сохранение...' : editingId ? '💾 Обновить услугу' : '➕ Добавить услугу'}
              </button>
              
              {editingId && (
                <button 
                  type="button" 
                  onClick={cancelEdit}
                  className="cancel-btn"
                  disabled={loading}
                >
                  ❌ Отмена
                </button>
              )}
            </div>
          </form>

          <div className="services-list">
            <h3>📋 Все услуги ({services.length})</h3>
            
            {services.length === 0 ? (
              <div className="no-services">
                <p>Пока нет услуг. Добавьте первую услугу!</p>
              </div>
            ) : (
              <div className="services-grid">
                {services.map((service) => (
                  <div key={service.id} className="service-card">
                    {service.image_url && (
                      <div className="service-image">
                        <img 
                          src={service.image_url} 
                          alt={service.name}
                          onError={(e) => e.target.style.display = 'none'}
                        />
                      </div>
                    )}
                    <div className="service-header">
                      <h4>{service.name}</h4>
                      <span className="service-price">{parseFloat(service.price).toLocaleString()} ₽</span>
                    </div>
                    
                    <div className="service-meta">
                      <span className="category-badge">{service.category_name}</span>
                      {service.duration_minutes > 0 && (
                        <span className="duration">⏱️ {service.duration_minutes} мин</span>
                      )}
                    </div>
                    
                    {service.description && (
                      <p className="service-description">{service.description}</p>
                    )}
                    
                    <div className="service-actions">
                      <button
                        onClick={() => handleEdit(service)}
                        className="edit-btn"
                        disabled={actionLoading === `service-${service.id}`}
                      >
                        ✏️ Редактировать
                      </button>
                      
                      <button
                        onClick={() => handleDeleteService(service.id)}
                        className="delete-btn"
                        disabled={actionLoading === `service-${service.id}`}
                      >
                        {actionLoading === `service-${service.id}` ? '⏳ Удаление...' : '🗑️ Удалить'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'users' && (
        <div className="users-management">
          <h3>👥 Активные пользователи ({users.length})</h3>
          
          {users.length === 0 ? (
            <div className="no-users">
              <p>Нет активных пользователей.</p>
            </div>
          ) : (
            <div className="users-table">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Имя</th>
                    <th>Email</th>
                    <th>Телефон</th>
                    <th>Роль</th>
                    <th>Дата регистрации</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((userItem) => (
                    <tr key={userItem.id}>
                      <td>{userItem.id}</td>
                      <td>{userItem.full_name}</td>
                      <td>{userItem.email}</td>
                      <td>{userItem.phone || 'Не указан'}</td>
                      <td>
                        <span className={`role-badge ${userItem.role}`}>
                          {userItem.role === 'admin' ? '👑 Админ' : '👤 Пользователь'}
                        </span>
                      </td>
                      <td>{new Date(userItem.created_at).toLocaleDateString('ru-RU')}</td>
                      <td>
                        <button
                          onClick={() => handleDeleteUser(userItem.id, userItem.full_name)}
                          className="delete-btn"
                          disabled={actionLoading === `user-delete-${userItem.id}`}
                          title="Удалить пользователя"
                        >
                          {actionLoading === `user-delete-${userItem.id}` ? '⏳' : '🗑️ Удалить'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'deletedUsers' && (
        <div className="deleted-users">
          <h3>🗑️ Удаленные пользователи ({deletedUsers.length})</h3>
          
          {deletedUsers.length === 0 ? (
            <div className="no-deleted-users">
              <p>Нет удаленных пользователей.</p>
            </div>
          ) : (
            <div className="users-table">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Имя</th>
                    <th>Email</th>
                    <th>Телефон</th>
                    <th>Роль</th>
                    <th>Дата регистрации</th>
                    <th>Дата удаления</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {deletedUsers.map((userItem) => (
                    <tr key={userItem.id} className="deleted-user">
                      <td>{userItem.id}</td>
                      <td>{userItem.full_name}</td>
                      <td>{userItem.email}</td>
                      <td>{userItem.phone || 'Не указан'}</td>
                      <td>
                        <span className={`role-badge ${userItem.role}`}>
                          {userItem.role === 'admin' ? '👑 Админ' : '👤 Пользователь'}
                        </span>
                      </td>
                      <td>{new Date(userItem.created_at).toLocaleDateString('ru-RU')}</td>
                      <td>{userItem.deleted_at ? new Date(userItem.deleted_at).toLocaleDateString('ru-RU') : 'Неизвестно'}</td>
                      <td>
                        <button
                          onClick={() => handleRestoreUser(userItem.id, userItem.full_name)}
                          className="restore-btn"
                          disabled={actionLoading === `user-restore-${userItem.id}`}
                          title="Восстановить пользователя"
                        >
                          {actionLoading === `user-restore-${userItem.id}` ? '⏳' : '↶ Восстановить'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}