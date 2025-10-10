import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getServices } from '../api/services';
import {
  getServiceReviews,
  submitReview,
  deleteReview,
  getAllReviews,
  updateReview
} from '../api/reviews';
import './ReviewsSection.css';

// Основной компонент секции отзывов
export default function ReviewsSection() {
  const { user, token } = useAuth(); // Получаем данные авторизации

  // Состояния компонента
  const [services, setServices] = useState([]); // Все блюда/услуги
  const [selectedService, setSelectedService] = useState(null); // Выбранное блюдо
  const [reviews, setReviews] = useState([]); // Список отзывов
  const [statistics, setStatistics] = useState(null); // Статистика по отзывам
  const [loading, setLoading] = useState(false); // Индикатор загрузки
  const [message, setMessage] = useState(''); // Временное сообщение (успех/ошибка)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' }); // Форма отзыва
  const [userReview, setUserReview] = useState(null); // Отзыв текущего пользователя
  const [adminMode, setAdminMode] = useState(false); // Режим администратора
  const [editingReview, setEditingReview] = useState(null); // Отзыв в режиме редактирования

  // Автоматически скрывает сообщение через 3 секунды
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  // Загружает список блюд при первом рендере
  useEffect(() => {
    loadServices();
  }, []);

  // Загружает отзывы при смене блюда или режима (админ/пользователь)
  useEffect(() => {
    if (selectedService && !adminMode) {
      loadReviews(selectedService.id);
    } else if (adminMode && user?.role === 'admin') {
      loadAllReviews();
    }
  }, [selectedService, adminMode, user]);

  // Загрузка всех блюд
  const loadServices = async () => {
    try {
      const servicesData = await getServices();
      setServices(servicesData);
      if (servicesData.length > 0 && !adminMode) {
        setSelectedService(servicesData[0]);
      }
    } catch (error) {
      console.error('Ошибка загрузки услуг:', error);
      setMessage('Не удалось загрузить меню');
    }
  };

  // Загрузка отзывов для конкретного блюда
  const loadReviews = async (serviceId) => {
    try {
      setLoading(true);
      const response = await getServiceReviews(serviceId);
      let reviewsData = [];
      let statsData = null;

      if (Array.isArray(response)) {
        reviewsData = response;
        statsData = {
          average_rating: calculateAverageRating(response),
          total_reviews: response.length
        };
      } else if (response && response.reviews) {
        reviewsData = response.reviews;
        statsData = response.statistics || {
          average_rating: calculateAverageRating(response.reviews),
          total_reviews: response.reviews.length
        };
      }

      setReviews(reviewsData);
      setStatistics(statsData);

      // Ищем отзыв текущего пользователя (если не админ)
      if (user && user.role !== 'admin') {
        const userRev = reviewsData.find(review =>
          review.user_id === user.id || review.is_own_review
        );
        setUserReview(userRev || null);
        if (userRev) {
          setReviewForm({ rating: userRev.rating, comment: userRev.comment || '' });
        } else {
          setReviewForm({ rating: 5, comment: '' });
        }
      }
    } catch (error) {
      console.error('Ошибка загрузки отзывов:', error);
      setMessage('Не удалось загрузить отзывы');
    } finally {
      setLoading(false);
    }
  };

  // Загрузка ВСЕХ отзывов (только для админа)
  const loadAllReviews = async () => {
    if (user?.role !== 'admin') return;
    try {
      setLoading(true);
      const allReviews = await getAllReviews(token);
      setReviews(allReviews);
      setStatistics(null);
      setMessage(`Загружено ${allReviews.length} отзывов`);
    } catch (error) {
      console.error('Ошибка загрузки всех отзывов:', error);
      setMessage('Не удалось загрузить все отзывы');
    } finally {
      setLoading(false);
    }
  };

  // Расчёт среднего рейтинга
  const calculateAverageRating = (reviewsArray) => {
    if (!reviewsArray || reviewsArray.length === 0) return 0;
    const sum = reviewsArray.reduce((total, review) => total + review.rating, 0);
    return (sum / reviewsArray.length).toFixed(1);
  };

  // Отправка нового или обновление существующего отзыва
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      setMessage('Для оставления отзыва необходимо войти в систему');
      return;
    }
    if (user?.role === 'admin') {
      setMessage('❌ Администраторы не могут оставлять отзывы');
      return;
    }
    if (!token) {
      setMessage('❌ Ошибка авторизации: токен отсутствует');
      return;
    }
    if (!selectedService) {
      setMessage('❌ Ошибка: не выбрано блюдо');
      return;
    }
    try {
      setLoading(true);
      const result = await submitReview(selectedService.id, reviewForm.rating, reviewForm.comment, token);
      setMessage(userReview ? '⋆˚✿˖° Отзыв обновлен!' : '➤ Отзыв добавлен!');
      loadReviews(selectedService.id);
    } catch (error) {
      console.error('❌ Ошибка отправки отзыва:', error);
      setMessage('❌ Не удалось отправить отзыв: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Подготовка отзыва к редактированию
  const handleEditReview = (review) => {
    setEditingReview({
      id: review.id,
      rating: review.rating,
      comment: review.comment || '',
      service_name: review.service_name,
      full_name: getReviewerName(review),
      created_at: review.created_at
    });
  };

  // Сохранение изменений в отзыве
  const handleUpdateReview = async () => {
    if (!editingReview || !token) {
      setMessage('❌ Нет данных для обновления');
      return;
    }
    try {
      setLoading(true);
      await updateReview(editingReview.id, editingReview.rating, editingReview.comment, token);
      setMessage('ᰔ Отзыв успешно обновлен!');
      setEditingReview(null);
      if (adminMode) {
        loadAllReviews();
      } else if (selectedService) {
        loadReviews(selectedService.id);
      }
    } catch (error) {
      console.error('❌ Ошибка обновления отзыва:', error);
      setMessage('❌ Не удалось обновить отзыв: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Удаление отзыва
  const handleDeleteReview = async (reviewId) => {
    if (!token) {
      setMessage('❌ Ошибка авторизации: токен отсутствует');
      return;
    }
    if (!window.confirm('❌ Вы уверены, что хотите удалить этот отзыв?')) return;
    try {
      setLoading(true);
      await deleteReview(reviewId, token);
      setMessage('✅ Отзыв успешно удален');
      if (adminMode) {
        loadAllReviews();
      } else if (selectedService) {
        loadReviews(selectedService.id);
      }
    } catch (error) {
      console.error('Ошибка удаления отзыва:', error);
      setMessage('❌ Не удалось удалить отзыв: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Отмена редактирования
  const cancelEdit = () => {
    setEditingReview(null);
  };

  // Рендер звёзд рейтинга (статичных или интерактивных)
  const renderStars = (rating, interactive = false, onRate = null) => {
    const numericRating = typeof rating === 'number' ? rating : parseInt(rating) || 0;
    return (
      <div className={`stars ${interactive ? 'interactive' : ''}`}>
        {[1, 2, 3, 4, 5].map(star => (
          <span
            key={star}
            className={`star ${star <= numericRating ? 'filled' : ''}`}
            onClick={() => interactive && onRate && onRate(star)}
          >
            {star <= numericRating ? '⭐' : '☆'}
          </span>
        ))}
      </div>
    );
  };

  // Получение имени автора отзыва
  const getReviewerName = (review) => {
    return review.full_name || review.user_name || review.user_full_name || 'Анонимный пользователь';
  };

  // Получение названия блюда из отзыва
  const getServiceName = (review) => {
    return review.service_name || review.service_id || 'Неизвестная услуга';
  };

  // Проверка: принадлежит ли отзыв текущему пользователю
  const isOwnReview = (review) => {
    return review.is_own_review || review.user_id === user?.id;
  };

  // Переключение между админским и пользовательским режимом
  const toggleAdminMode = () => {
    setAdminMode(!adminMode);
    setEditingReview(null);
    setMessage(adminMode ? 'Режим пользователя' : 'ᗜ⩊ᗜ  Режим администратора');
  };

  // 🔒 Проверка: может ли текущий пользователь редактировать/удалять этот отзыв
  const canManageReview = (review) => {
    if (!user) return false; // Не авторизован → нельзя
    if (user.role === 'admin') return true; // Админ → может у всех
    return isOwnReview(review); // Обычный → только свои
  };

  // Основной рендер компонента
  return (
    <section className="reviews-section">
      {/* Заголовок и переключатель режима */}
      <div className="reviews-header">
        <h2>💬 {adminMode ? '👑 Управление всеми отзывами' : 'Отзывы о наших блюдах'}</h2>
        <p>
          {adminMode
            ? 'Панель управления всеми отзывами системы'
            : 'Поделитесь своим мнением о качестве наших блюд'
          }
        </p>
        {user?.role === 'admin' && (
          <div className="admin-mode-toggle">
            <button
              onClick={toggleAdminMode}
              className={`toggle-btn ${adminMode ? 'active' : ''}`}
            >
              {adminMode ? '👤 Перейти в обычный режим' : 'ᗜ⩊ᗜ Режим администратора'}
            </button>
          </div>
        )}
      </div>

      {/* Временное сообщение */}
      {message && (
        <div className={`message ${message.includes('❌') ? 'error' : 'success'}`}>
          {message}
        </div>
      )}

      <div className="reviews-content">
        {/* Форма редактирования отзыва */}
        {editingReview && (
          <div className="edit-review-form">
            <h4>✏️ Редактирование отзыва</h4>
            <div className="edit-review-info">
              <p><strong>Автор:</strong> {editingReview.full_name}</p>
              {adminMode && <p><strong>Услуга:</strong> {editingReview.service_name}</p>}
              <p><strong>Дата:</strong> {new Date(editingReview.created_at).toLocaleDateString('ru-RU')}</p>
            </div>
            <div className="form-group">
              <label>Оценка:</label>
              {renderStars(editingReview.rating, true, (rating) =>
                setEditingReview({ ...editingReview, rating })
              )}
            </div>
            <div className="form-group">
              <label>Комментарий:</label>
              <textarea
                value={editingReview.comment}
                onChange={(e) => setEditingReview({ ...editingReview, comment: e.target.value })}
                placeholder="Введите текст отзыва..."
                rows="4"
              />
            </div>
            <div className="edit-actions">
              <button onClick={handleUpdateReview} disabled={loading} className="save-btn">
                {loading ? '⏳ Сохранение...' : '✿ Сохранить ✿'}
              </button>
              <button onClick={cancelEdit} disabled={loading} className="cancel-btn">
                ❌ Отмена
              </button>
            </div>
          </div>
        )}

        {/* Основной контент (если не в режиме редактирования) */}
        {!editingReview && (
          <>
            {/* Выбор блюда */}
            {!adminMode && (
              <div className="service-selector">
                <label>Выберите блюдо:</label>
                <select
                  value={selectedService?.id || ''}
                  onChange={(e) => {
                    const service = services.find(s => s.id === parseInt(e.target.value));
                    setSelectedService(service);
                  }}
                >
                  {services.map(service => (
                    <option key={service.id} value={service.id}>
                      {service.name} - {service.price} ₽
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Статистика и форма отзыва */}
            {selectedService && !adminMode && (
              <>
                {statistics && (
                  <div className="reviews-statistics">
                    <h3>Отзывы о "{selectedService.name}"</h3>
                    <div className="stats-grid">
                      <div className="stat-item">
                        <span className="stat-value">{statistics.average_rating || '0.0'}</span>
                        <span className="stat-label">Средняя оценка</span>
                        {renderStars(statistics.average_rating ? Math.round(statistics.average_rating) : 0)}
                      </div>
                      <div className="stat-item">
                        <span className="stat-value">{statistics.total_reviews || 0}</span>
                        <span className="stat-label">Всего отзывов</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Форма для оставления/редактирования отзыва */}
                {user && user.role !== 'admin' && (
                  <div className="review-form-section">
                    <h4>{userReview ? 'Редактировать ваш отзыв' : 'Оставить отзыв'}</h4>
                    <form onSubmit={handleSubmitReview} className="review-form">
                      <div className="form-group">
                        <label>Ваша оценка:</label>
                        {renderStars(reviewForm.rating, true, (rating) =>
                          setReviewForm({ ...reviewForm, rating })
                        )}
                      </div>
                      <div className="form-group">
                        <label>Комментарий (необязательно):</label>
                        <textarea
                          value={reviewForm.comment}
                          onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                          placeholder="Поделитесь вашими впечатлениями..."
                          rows="3"
                        />
                      </div>
                      <div className="form-actions">
                        <button type="submit" disabled={loading}>
                          {loading ? '⏳ Отправка...' : userReview ? '✏️ Обновить отзыв' : '📝 Оставить отзыв'}
                        </button>
                        {userReview && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(userReview.id)}
                            disabled={loading}
                            className="delete-btn"
                          >
                            🗑️ Удалить отзыв
                          </button>
                        )}
                      </div>
                    </form>
                  </div>
                )}

                {/* Призыв к авторизации */}
                {!user && (
                  <div className="login-prompt">
                    <p>🔐 Войдите в систему, чтобы оставить отзыв</p>
                  </div>
                )}
              </>
            )}

            {/* Подсказка админу */}
            {user?.role === 'admin' && !adminMode && (
              <div className="admin-info">
                <p>👑 Вы вошли как администратор. Для управления всеми отзывами включите режим администратора.</p>
              </div>
            )}

            {/* Список отзывов */}
            <div className="reviews-list">
              <h4>
                {adminMode ? '𖤓 Все отзывы системы' : `Отзывы ${selectedService ? `о "${selectedService.name}"` : ''}`}
                ({reviews.length})
              </h4>
              {loading ? (
                <div className="loading">Загрузка отзывов...</div>
              ) : reviews.length === 0 ? (
                <div className="no-reviews">
                  <p>{adminMode ? 'В системе пока нет отзывов' : 'Пока нет отзывов для этого блюда. Будьте первым!'}</p>
                </div>
              ) : (
                <div className="reviews-grid">
                  {reviews.map(review => (
                    <div
                      key={review.id}
                      className={`review-card ${isOwnReview(review) ? 'own-review' : ''} ${adminMode ? 'admin-review' : ''}`}
                    >
                      <div className="review-header">
                        <div className="reviewer-info">
                          <strong>{getReviewerName(review)}</strong>
                          {isOwnReview(review) && <span className="own-badge">Ваш отзыв</span>}
                          {adminMode && <span className="service-badge">🍽️ {getServiceName(review)}</span>}
                        </div>
                        <div className="review-meta">
                          {renderStars(review.rating)}
                          <span className="review-date">
                            {review.created_at
                              ? new Date(review.created_at).toLocaleDateString('ru-RU')
                              : 'Недавно'}
                          </span>
                        </div>
                      </div>
                      {review.comment && (
                        <div className="review-comment">
                          <p>"{review.comment}"</p>
                        </div>
                      )}
                      {/*  Кнопки отображаются ТОЛЬКО если пользователь может управлять отзывом */}
                      {canManageReview(review) && (
                        <div className="review-actions">
                          <button
                            onClick={() => handleEditReview(review)}
                            disabled={loading}
                            className="edit-btn small"
                            title="Редактировать отзыв"
                          >
                            ✏️ Редактировать
                          </button>
                          <button
                            onClick={() => handleDeleteReview(review.id)}
                            disabled={loading}
                            className="delete-btn small"
                          >
                            🗑️ Удалить
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}