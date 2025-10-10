import { Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import { useTheme } from './context/ThemeContext';
import { useAuth } from './context/AuthContext';
import { useCart } from './context/CartContext';
import HomePage from './pages/HomePage';
import CartPage from './pages/CartPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import RegisterPage from './pages/RegisterPage';
import TrattoriaAdmin from './pages/TrattoriaAdmin';
import { useEffect } from 'react';

// Компонент для защиты маршрутов
const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { user, loading, isInitialized } = useAuth();
  
  if (loading || !isInitialized) {
    return <div className="app-loading">Загрузка...</div>;
  }
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/" />;
  }
  
  return children;
};

// Компонент для редиректа авторизованных пользователей
const PublicRoute = ({ children }) => {
  const { user, loading, isInitialized } = useAuth();
  
  if (loading || !isInitialized) {
    return <div className="app-loading">Загрузка...</div>;
  }
  
  if (user) {
    // Редирект админов в админку, обычных пользователей на главную
    return <Navigate to={user.role === 'admin' ? '/admin' : '/'} />;
  }
  
  return children;
};

// Компонент для навигации
const Navigate = ({ to }) => {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(to);
  }, [navigate, to]);
  return null;
};

function App() {
  const { isDark, toggleTheme } = useTheme();
  const { user, logout, isInitialized } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();

  // Автоматический редирект для авторизованных пользователей
  useEffect(() => {
    if (user && isInitialized) {
      const currentPath = window.location.pathname;
      
      // Если пользователь админ и пытается зайти в корзину или кабинет - редирект в админку
      if (user.role === 'admin' && (currentPath === '/cart' || currentPath === '/dashboard')) {
        navigate('/admin');
      }
      // Если обычный пользователь пытается зайти в админку - редирект на главную
      else if (user.role !== 'admin' && currentPath === '/admin') {
        navigate('/');
      }
    }
  }, [user, isInitialized, navigate]);

  if (!isInitialized) {
    return <div className="app-loading">Загрузка...</div>;
  }

  return (
    <div className={`app-wrapper ${isDark ? 'dark-theme' : ''}`}>
      <header className="app-header">
        <div className="logo">
          <h1>🍝 Trattoria Italiana</h1>
        </div>

        <nav className="main-nav">
          <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>
            Главная
          </NavLink>
          
          {/* Корзина только для обычных пользователей */}
          {user?.role !== 'admin' && (
            <NavLink to="/cart" className={({ isActive }) => isActive ? 'active' : ''}>
              🛒 Корзина{' '}
              {totalItems > 0 && (
                <span className="cart-badge">{totalItems}</span>
              )}
            </NavLink>
          )}
          
          {/* Админка только для админов */}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={({ isActive }) => isActive ? 'active' : ''}>
              👨‍🍳 Админка
            </NavLink>
          )}
        </nav>

        <div className="header-actions">
          <button
            onClick={toggleTheme}
            className="theme-toggle-btn"
            aria-label={isDark ? 'Светлая тема' : 'Тёмная тема'}
          >
            {isDark ? '☀️' : '🌙'}
          </button>

          {user ? (
            <div className="user-menu">
              {/* Личный кабинет только для обычных пользователей */}
              {user?.role !== 'admin' && (
                <button
                  onClick={() => navigate('/dashboard')}
                  className="dashboard-btn"
                >
                  👨‍🍳 Кабинет
                </button>
              )}
              
              {/* Информация о пользователе для админа */}
              {user?.role === 'admin' && (
                <span className="admin-badge">
                  👑 Админ
                </span>
              )}
              
              <button onClick={logout} className="logout-btn">
                🚪 Выйти
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <button
                onClick={() => navigate('/login')}
                className="login-btn"
              >
                🔑 Вход
              </button>
              <button
                onClick={() => navigate('/register')}
                className="register-btn"
              >
                📝 Регистрация
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="main-content">
        <Routes>
          {/* Публичные маршруты */}
          <Route path="/" element={<HomePage />} />
          
          <Route 
            path="/login" 
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            } 
          />
          <Route 
            path="/register" 
            element={
              <PublicRoute>
                <RegisterPage />
              </PublicRoute>
            } 
          />
          
          {/* Защищенные маршруты для обычных пользователей */}
          <Route 
            path="/cart" 
            element={
              <ProtectedRoute>
                <CartPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Защищенный маршрут для админов */}
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute requireAdmin={true}>
                <TrattoriaAdmin />
              </ProtectedRoute>
            } 
          />
          
          {/* Обработка несуществующих маршрутов */}
          <Route path="*" element={
            <div className="not-found-page">
              <h2>🔍 Страница не найдена</h2>
              <p>Запрошенная страница не существует.</p>
              <button onClick={() => navigate('/')}>Вернуться на главную</button>
            </div>
          } />
        </Routes>
      </main>

      <footer className="app-footer">
        <p>© {new Date().getFullYear()} Trattoria Italiana — вкус Италии у вас дома 🇮🇹</p>
        {user?.role === 'admin' && (
          <small style={{ display: 'block', marginTop: '0.5rem', opacity: 0.7 }}>
            Режим администратора
          </small>
        )}
      </footer>
    </div>
  );
}

export default App;