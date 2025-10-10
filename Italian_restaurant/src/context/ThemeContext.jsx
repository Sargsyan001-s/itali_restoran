import { createContext, useContext, useState, useEffect } from 'react';

// Создаём контекст для управления темой приложения (светлая/тёмная)
const ThemeContext = createContext();

// Хук для удобного доступа к состоянию и методам темы в компонентах
export const useTheme = () => {
  const context = useContext(ThemeContext);
  // Защита от использования вне провайдера
  if (!context) throw new Error('useTheme должен использоваться в рамках ThemeProvider');
  return context;
};

// Провайдер темы — обёртка для всего приложения или его части
export const ThemeProvider = ({ children }) => {
  // При инициализации проверяем сохранённое значение в localStorage
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    // Если в localStorage сохранено 'dark' — включаем тёмную тему
    return saved === 'dark';
  });

  // Эффект: при изменении темы сохраняем её в localStorage и обновляем класс body
  useEffect(() => {
    // Сохраняем текущую тему в localStorage для сохранения между перезагрузками
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    // Добавляем или удаляем CSS-класс на <body> для глобального стилизования
    document.body.className = isDark ? 'dark-theme' : '';
  }, [isDark]); 

  // Функция переключения темы (инвертирует текущее значение)
  const toggleTheme = () => setIsDark(prev => !prev);

  // Предоставляем состояние и метод управления темой дочерним компонентам
  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};