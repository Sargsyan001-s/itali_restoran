import { useState } from 'react';
import ServicesList from './components/ServicesList';
import CartList from './components/CartList';
import { loginUser, registerUser } from './api/users';

function App() {
    const [activeTab, setActiveTab] = useState('services');
    const [token, setToken] = useState(localStorage.getItem('token') || null);
    const [user, setUser] = useState(null);

   
    const handleLogin = async (email, password) => {
        try {
            const response = await loginUser({ email, password });
            setToken(response.token);
            setUser(response.user);
            localStorage.setItem('token', response.token);
        } catch (err) {
            alert(err.message);
        }
    };

    
    const handleRegister = async (formData) => {
        try {
            const response = await registerUser(formData);
            setToken(response.token);
            setUser(response.user);
            localStorage.setItem('token', response.token);
        } catch (err) {
            alert(err.message);
        }
    };

    // Выход
    const handleLogout = () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem('token');
    };

    return (
        <div className="app">
            
            <header className="app-header" style={{ 
                background: '#343a40', 
                color: 'white', 
                padding: '15px 20px', 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center'
            }}>
                <h1>🇮🇹 Итальянский ресторан</h1>
                <nav style={{ display: 'flex', gap: '15px' }}>
                    <button 
                        className={activeTab === 'services' ? 'nav-btn active' : 'nav-btn'}
                        onClick={() => setActiveTab('services')}
                        style={{ 
                            padding: '8px 16px', 
                            background: activeTab === 'services' ? '#007bff' : '#495057',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        Каталог
                    </button>
                    <button 
                        className={activeTab === 'cart' ? 'nav-btn active' : 'nav-btn'}
                        onClick={() => setActiveTab('cart')}
                        style={{ 
                            padding: '8px 16px', 
                            background: activeTab === 'cart' ? '#007bff' : '#495057',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        Корзина
                    </button>
                    {token ? (
                        <>
                            <button 
                                className={activeTab === 'profile' ? 'nav-btn active' : 'nav-btn'}
                                onClick={() => setActiveTab('profile')}
                                style={{ 
                                    padding: '8px 16px', 
                                    background: activeTab === 'profile' ? '#007bff' : '#495057',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                }}
                            >
                                Профиль
                            </button>
                            <button 
                                onClick={handleLogout}
                                style={{ 
                                    padding: '8px 16px', 
                                    background: '#dc3545', 
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                }}
                            >
                                Выйти
                            </button>
                        </>
                    ) : (
                        <button 
                            onClick={() => setActiveTab('login')}
                            style={{ 
                                padding: '8px 16px', 
                                background: '#28a745', 
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            Войти
                        </button>
                    )}
                </nav>
            </header>

            
            <main className="app-main" style={{ padding: '20px', minHeight: 'calc(100vh - 100px)' }}>

                {activeTab === 'services' && <ServicesList />}

                {activeTab === 'cart' && token ? (
                    <CartList token={token} />
                ) : activeTab === 'cart' && !token ? (
                    <div style={{ textAlign: 'center', padding: '40px' }}>
                        <h3>Пожалуйста, войдите в аккаунт, чтобы использовать корзину</h3>
                        <button 
                            onClick={() => setActiveTab('login')}
                            style={{ 
                                padding: '10px 20px', 
                                background: '#007bff', 
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            Войти
                        </button>
                    </div>
                ) : null}

                {activeTab === 'login' && (
                    <div style={{ 
                        maxWidth: '400px', 
                        margin: '0 auto', 
                        padding: '20px', 
                        border: '1px solid #dee2e6', 
                        borderRadius: '8px',
                        backgroundColor: '#fff',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                        <h2>Вход</h2>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            const formData = new FormData(e.target);
                            handleLogin(formData.get('email'), formData.get('password'));
                        }}>
                            <div style={{ marginBottom: '15px' }}>
                                <label>Email:</label>
                                <input type="email" name="email" required style={{ width: '100%', padding: '8px', marginTop: '5px' }} />
                            </div>
                            <div style={{ marginBottom: '15px' }}>
                                <label>Пароль:</label>
                                <input type="password" name="password" required style={{ width: '100%', padding: '8px', marginTop: '5px' }} />
                            </div>
                            <button 
                                type="submit"
                                style={{ 
                                    width: '100%', 
                                    padding: '10px', 
                                    background: '#007bff', 
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                }}
                            >
                                Войти
                            </button>
                        </form>
                        <div style={{ marginTop: '15px', textAlign: 'center' }}>
                            <button 
                                onClick={() => setActiveTab('register')}
                                style={{ 
                                    padding: '8px 16px', 
                                    background: '#6c757d', 
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                }}
                            >
                                Регистрация
                            </button>
                        </div>
                    </div>
                )}

                {activeTab === 'register' && (
                    <div style={{ 
                        maxWidth: '400px', 
                        margin: '0 auto', 
                        padding: '20px', 
                        border: '1px solid #dee2e6', 
                        borderRadius: '8px',
                        backgroundColor: '#fff',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                        <h2>Регистрация</h2>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            const formData = new FormData(e.target);
                            handleRegister({
                                full_name: formData.get('full_name'),
                                email: formData.get('email'),
                                password: formData.get('password'),
                                phone: formData.get('phone')
                            });
                        }}>
                            <div style={{ marginBottom: '15px' }}>
                                <label>ФИО:</label>
                                <input type="text" name="full_name" required style={{ width: '100%', padding: '8px', marginTop: '5px' }} />
                            </div>
                            <div style={{ marginBottom: '15px' }}>
                                <label>Email:</label>
                                <input type="email" name="email" required style={{ width: '100%', padding: '8px', marginTop: '5px' }} />
                            </div>
                            <div style={{ marginBottom: '15px' }}>
                                <label>Пароль:</label>
                                <input type="password" name="password" required style={{ width: '100%', padding: '8px', marginTop: '5px' }} />
                            </div>
                            <div style={{ marginBottom: '15px' }}>
                                <label>Телефон:</label>
                                <input type="tel" name="phone" style={{ width: '100%', padding: '8px', marginTop: '5px' }} />
                            </div>
                            <button 
                                type="submit"
                                style={{ 
                                    width: '100%', 
                                    padding: '10px', 
                                    background: '#28a745', 
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                }}
                            >
                                Зарегистрироваться
                            </button>
                        </form>
                        <div style={{ marginTop: '15px', textAlign: 'center' }}>
                            <button 
                                onClick={() => setActiveTab('login')}
                                style={{ 
                                    padding: '8px 16px', 
                                    background: '#6c757d', 
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                }}
                            >
                                Уже есть аккаунт? Войти
                            </button>
                        </div>
                    </div>
                )}

            </main>

            
            <footer className="app-footer" style={{ 
                background: '#343a40', 
                color: 'white', 
                textAlign: 'center', 
                padding: '15px', 
                position: 'fixed', 
                bottom: 0, 
                left: 0, 
                right: 0
            }}>
                <p>© 2025 Итальянский ресторан — вкус как дома!</p>
            </footer>
        </div>
    );
}

export default App;