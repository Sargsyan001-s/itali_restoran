import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './Auth.css';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    default_address: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const validateForm = () => {
    const newErrors = {};

    // Проверка ФИО — должно быть ровно 3 слова: Фамилия, Имя, Отчество
    if (!formData.full_name.trim()) {
      newErrors.full_name = 'ФИО обязательно для заполнения';
    } else {
      const nameParts = formData.full_name.trim().split(/\s+/);
      if (nameParts.length !== 3) {
        newErrors.full_name = 'Введите полное ФИО: фамилию, имя и отчество (например: Иванов Иван Иванович)';
      } else {
        // Проверяем каждую часть на длину ≥ 2 и на буквы (только кириллица или латиница)
        for (let part of nameParts) {
          if (part.length < 2) {
            newErrors.full_name = 'Каждая часть ФИО должна содержать минимум 2 символа';
            break;
          }
          if (!/^[а-яА-ЯёЁa-zA-Z]+$/.test(part)) {
            newErrors.full_name = 'ФИО должно содержать только буквы (кириллицу или латиницу)';
            break;
          }
        }
      }
    }

    // Проверка email
    if (!formData.email.trim()) {
      newErrors.email = 'Email обязателен для заполнения';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Введите корректный email адрес';
    }

    // Проверка пароля
    if (!formData.password) {
      newErrors.password = 'Пароль обязателен для заполнения';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Пароль должен содержать минимум 6 символов';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])/.test(formData.password)) {
      newErrors.password = 'Пароль должен содержать буквы в верхнем и нижнем регистре';
    }

    // Проверка подтверждения пароля
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Подтверждение пароля обязательно';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Пароли не совпадают';
    }

    // Проверка телефона (если заполнен)
    if (formData.phone && !/^\+?[\d\s\-()]{10,}$/.test(formData.phone)) {
      newErrors.phone = 'Введите корректный номер телефона';
    }

    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Очищаем ошибку при изменении поля
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const { confirmPassword, ...registerData } = formData;
      await register(registerData);
      navigate('/');
    } catch (err) {
      setErrors({ 
        submit: err.message || 'Ошибка регистрации. Попробуйте ещё раз.' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-header">
          <h2>👤 Регистрация аккаунта</h2>
          <p>Создайте новый аккаунт в Trattoria Italiana</p>
        </div>

        {errors.submit && (
          <div className="error-message auth-error">
            {errors.submit}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="full_name">ФИО *</label>
            <input
              id="full_name"
              type="text"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              placeholder="Иванов Иван Иванович"
              className={errors.full_name ? 'error' : ''}
              disabled={isSubmitting}
            />
            {errors.full_name && <span className="field-error">{errors.full_name}</span>}
            <small className="field-hint">Фамилия, имя и отчество (обязательно)</small>
          </div>

          <div className="form-group">
            <label htmlFor="email">Email адрес *</label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="user@example.com"
              className={errors.email ? 'error' : ''}
              disabled={isSubmitting}
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="password">Пароль *</label>
            <input
              id="password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Минимум 6 символов"
              className={errors.password ? 'error' : ''}
              disabled={isSubmitting}
            />
            {errors.password && (
              <span className="field-error">{errors.password}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Подтверждение пароля *</label>
            <input
              id="confirmPassword"
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Повторите ваш пароль"
              className={errors.confirmPassword ? 'error' : ''}
              disabled={isSubmitting}
            />
            {errors.confirmPassword && (
              <span className="field-error">{errors.confirmPassword}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="phone">Телефон</label>
            <input
              id="phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+7 (900) 123-45-67"
              className={errors.phone ? 'error' : ''}
              disabled={isSubmitting}
            />
            {errors.phone && <span className="field-error">{errors.phone}</span>}
            <small className="field-hint">Необязательное поле</small>
          </div>

          <div className="form-group">
            <label htmlFor="default_address">Адрес доставки</label>
            <textarea
              id="default_address"
              name="default_address"
              value={formData.default_address}
              onChange={handleChange}
              placeholder="ул. Ленина, д. 10, кв. 5"
              rows="3"
              className={errors.default_address ? 'error' : ''}
              disabled={isSubmitting}
            />
            <small className="field-hint">Необязательное поле</small>
          </div>

          <button 
            type="submit" 
            className="auth-submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? '⏳ Регистрация...' : '👤 Создать аккаунт'}
          </button>
        </form>

        <div className="auth-footer">
          <p>Уже есть аккаунт?</p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="auth-link-btn"
          >
            🔑 Войти в существующий аккаунт
          </button>
        </div>
      </div>
    </div>
  );
}