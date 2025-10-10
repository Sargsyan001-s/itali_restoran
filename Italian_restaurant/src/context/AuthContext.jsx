import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  loginUser,
  registerUser,
  getProfile,
  updateProfile,
  changePassword,
} from '../api/auth';

// Создаём контекст для управления состоянием аутентификации
const AuthContext = createContext();

// Хук для удобного доступа к данным и методам аутентификации
export const useAuth = () => {
  const context = useContext(AuthContext);
  // Защита от использования вне провайдера
  if (!context) {
    throw new Error('useAuth должен использоваться внутри AuthProvider');
  }
  return context;
};

// Провайдер контекста аутентификации — обёртка для всего приложения
export const AuthProvider = ({ children }) => {
  // Состояния аутентификации
  const [user, setUser] = useState(null); // Данные авторизованного пользователя
  const [token, setToken] = useState(() => localStorage.getItem('token')); // Токен из localStorage при инициализации
  const [loading, setLoading] = useState(true); // Индикатор загрузки (при старте и операциях)
  const [error, setError] = useState(null); // Ошибки аутентификации
  const [isInitialized, setIsInitialized] = useState(false); // Флаг завершения инициализации

  const navigate = useNavigate(); // Для программной навигации

  // Эффект: автоматическая инициализация сессии при запуске приложения
  useEffect(() => {
    const initializeAuth = async () => {
      // Проверяем наличие токена в localStorage
      const savedToken = localStorage.getItem('token');
      console.log('Инициализация auth, токен в localStorage:', savedToken ? 'Есть' : 'Нет');
      
      if (savedToken) {
        try {
          console.log(' Загрузка профиля...');
          // Запрашиваем профиль пользователя по токену
          const profile = await getProfile(savedToken);
          // Устанавливаем данные пользователя и токен
          setUser(profile);
          setToken(savedToken);
          console.log('Профиль загружен:', profile);
        } catch (err) {
          // Если токен недействителен — очищаем его
          console.error('Ошибка загрузки профиля:', err);
          localStorage.removeItem('token');
          setToken(null);
          setUser(null);
        }
      }
      // Завершаем процесс инициализации
      setLoading(false);
      setIsInitialized(true);
      console.log('Auth инициализирован');
    };

    initializeAuth();
  }, []); // Запускается один раз при монтировании

  // Метод входа в систему
  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔑 Попытка входа:', email);
      
      // Отправляем данные на сервер
      const response = await loginUser({ email, password });
      const { token: newToken, user: userData } = response;

      console.log('Вход успешен, токен:', newToken ? 'Есть' : 'Нет');
      
      // Сохраняем токен в localStorage и в состояние
      localStorage.setItem('token', newToken);
      setToken(newToken);
      setUser(userData);

      // Перенаправляем на личный кабинет
      navigate('/dashboard');
    } catch (err) {
      console.error('Ошибка входа:', err);
      setError(err.message);
      throw err; // Пробрасываем ошибку для обработки в компоненте
    } finally {
      setLoading(false);
    }
  };

  // Метод регистрации нового пользователя
  const register = async (userData) => {
    try {
      setLoading(true);
      setError(null);
      console.log('👤 Регистрация пользователя:', userData.email);
      
      const response = await registerUser(userData);
      const { token: newToken, user: newUser } = response;

      console.log('Регистрация успешна, токен:', newToken ? 'Есть' : 'Нет');
      
      // Сохраняем сессию
      localStorage.setItem('token', newToken);
      setToken(newToken);
      setUser(newUser);

      navigate('/dashboard');
    } catch (err) {
      console.error(' Ошибка регистрации:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Метод выхода из системы
  const logout = () => {
    console.log(' Выход из системы');
    // Очищаем все данные сессии
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    // Перенаправляем на главную страницу
    navigate('/');
  };

  // Метод обновления профиля пользователя
  const updateUserProfile = async (profileData) => {
    // Проверка авторизации
    if (!token) {
      console.error(' Нет токена для обновления профиля');
      throw new Error('Пользователь не авторизован');
    }
    
    try {
      setLoading(true);
      console.log('Обновление профиля...');
      // Отправляем обновлённые данные на сервер
      const updated = await updateProfile(profileData, token);
      // Обновляем локальное состояние
      setUser(updated);
      console.log('Профиль обновлен');
      return updated;
    } catch (err) {
      console.error('Ошибка обновления профиля:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Метод смены пароля
  const changeUserPassword = async (oldPassword, newPassword) => {
    if (!token) {
      console.error('❌ Нет токена для смены пароля');
      throw new Error('Пользователь не авторизован');
    }
    
    try {
      setLoading(true);
      console.log('Смена пароля...');
      const result = await changePassword(oldPassword, newPassword, token);
      console.log('Пароль изменен');
      return result;
    } catch (err) {
      console.error('❌ Ошибка смены пароля:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Провайдер передаёт все данные и методы дочерним компонентам
  return (
    <AuthContext.Provider
      value={{
        user,           
        token,         
        loading,        
        error,         
        isInitialized, 
        login,         
        register,       
        logout,         
        updateUserProfile, 
        changeUserPassword, 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};