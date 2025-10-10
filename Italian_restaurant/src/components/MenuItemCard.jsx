import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

// Компонент карточки товара в меню
function MenuItemCard({ 
  id, 
  name, 
  price, 
  image, 
  description, 
  duration_minutes, 
  category_name 
}) {
  // Состояние для показа сообщения о необходимости авторизации
  const [showLoginMessage, setShowLoginMessage] = useState(false);
  // Состояние для отображения/скрытия деталей состава блюда
  const [showDetails, setShowDetails] = useState(false);
  // Состояние для индикации процесса добавления в корзину
  const [adding, setAdding] = useState(false);
  
  // Получение функции добавления в корзину из контекста
  const { addItemToCart } = useCart();
  // Получение данных текущего пользователя из контекста авторизации
  const { user } = useAuth();

  // Преобразование цены в числовой формат (на случай если приходит строка)
  const numericPrice = typeof price === 'string' ? parseFloat(price) : price;

  // Функция для получения списка ингредиентов по названию блюда
  const getIngredients = () => {
    // Словарь с ингредиентами для различных блюд
    const ingredientsMap = {
      'Карбонара': 'Спагетти, гуанчале (свиные щёки), яйца, пармезан, чёрный перец',
      'Пенне болоньезе': 'Пенне, говяжий фарш, томаты, лук, морковь, сельдерей, пармезан',
      'Маргарита': 'Тесто, томатный соус, моцарелла, свежий базилик, оливковое масло',
      'Пепперони': 'Тесто, томатный соус, моцарелла, пепперони, орегано',
      'Цезарь': 'Листья салата, куриное филе, пармезан, крутоны, соус цезарь',
      'Тирамису': 'Маскарпоне, сахар, яйца, кофе, печенье савоярди, какао',
      'Лимонад домашний': 'Свежие лимоны, мята, сахар, газированная вода, лёд',
      'Брускетта': 'Хлеб чиабатта, помидоры, чеснок, базилик, оливковое масло',
      'Паста с морепродуктами': 'Спагетти, креветки, мидии, кальмары, чеснок, белое вино, томаты',
      'Ризотто с грибами': 'Рис арборио, белые грибы, пармезан, лук, белое вино, бульон',
      'Лазанья': 'Листы пасты, мясной фарш, томатный соус, моцарелла, пармезан, бешамель',
      'Капрезе': 'Моцарелла, помидоры, свежий базилик, оливковое масло, бальзамик',
      'Прошутто': 'Ветчина прошутто, дыня, руккола, оливковое масло',
      'Панна котта': 'Сливки, ваниль, сахар, желатин, ягодный соус',
      'Эспрессо': 'Кофейные зерна арабика, вода',
      'Капучино': 'Эспрессо, вспененное молоко, какао'
    };
    // Возвращаем ингредиенты для текущего блюда или стандартное сообщение
    return ingredientsMap[name] || 'Свежие продукты по рецепту шеф-повара';
  };

  // Обработчик добавления товара в корзину
  const handleAddToCart = async () => {
    // Проверяем авторизацию пользователя
    if (!user) {
      // Показываем сообщение о необходимости авторизации на 3 секунды
      setShowLoginMessage(true);
      setTimeout(() => setShowLoginMessage(false), 3000);
      return;
    }

    // Устанавливаем состояние "добавление" для показа индикатора
    setAdding(true);
    try {
      // Вызываем функцию добавления в корзину с данными товара
      await addItemToCart({
        id,
        name,
        price: numericPrice,
        image_url: image,
        description,
        duration_minutes,
        category_name
      });
      
      // Создаем и отправляем кастомное событие для показа уведомления об успехе
      const successEvent = new CustomEvent('cartNotification', {
        detail: { 
          message: `${name} добавлен в корзину!`, 
          type: 'success' 
        }
      });
      window.dispatchEvent(successEvent);
      
    } catch (error) {
      // Обработка ошибки при добавлении в корзину
      console.error('Ошибка при добавлении в корзину:', error);
      // Создаем и отправляем кастомное событие для показа уведомления об ошибке
      const errorEvent = new CustomEvent('cartNotification', {
        detail: { 
          message: 'Не удалось добавить товар в корзину', 
          type: 'error' 
        }
      });
      window.dispatchEvent(errorEvent);
    } finally {
      // Сбрасываем состояние "добавление" независимо от результата
      setAdding(false);
    }
  };

  // Функция форматирования времени приготовления
  const formatDuration = (minutes) => {
    // Если время меньше часа, показываем только минуты
    if (minutes < 60) {
      return `${minutes} мин.`;
    }
    // Для времени больше часа разбиваем на часы и минуты
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours} ч. ${remainingMinutes} мин.`;
  };

  // Возвращаем JSX разметку компонента
  return (
    <div className="menu-item-card">
      {/* Контейнер для изображения товара */}
      <div className="menu-item-image-container">
        <img 
          src={image || 'https://i.pinimg.com/736x/2a/89/f0/2a89f04fadbbd3213f8e4fd1a4975cb1.jpg'} 
          alt={name} 
          className="menu-item-image" 
          // Обработчик ошибки загрузки изображения - подставляем заглушку
          onError={(e) => {
            e.target.src = 'https://i.pinimg.com/736x/2a/89/f0/2a89f04fadbbd3213f8e4fd1a4975cb1.jpg';
          }}
        />
        {/* Бейджи с категорией и временем приготовления */}
        <div className="menu-item-badge">
          <span className="category-badge">{category_name}</span>
          <span className="duration-badge">⏱️ {formatDuration(duration_minutes)}</span>
        </div>
      </div>
      
      {/* Основной контент карточки */}
      <div className="menu-item-content">
        {/* Заголовок с названием и ценой */}
        <div className="menu-item-header">
          <h3 className="menu-item-name">{name}</h3>
          <p className="menu-item-price">{numericPrice.toLocaleString('ru-RU')} ₽</p>
        </div>
        
        {/* Описание товара */}
        <p className="menu-item-description">{description}</p>
        
        {/* Блок с действиями (кнопки) */}
        <div className="menu-item-actions">
          {/* Кнопка показа/скрытия состава */}
          <button 
            type="button"
            className="ingredients-toggle"
            onClick={() => setShowDetails(!showDetails)}
          >
            {showDetails ? '▲ Скрыть состав' : '▼ Показать состав'}
          </button>

          {/* Кнопка добавления в корзину */}
          <button 
            className={`add-to-cart-btn ${adding ? 'adding' : ''}`}
            onClick={handleAddToCart}
            disabled={adding}
          >
            {adding ? (
              // Состояние загрузки - показываем спиннер
              <>
                <span className="spinner"></span>
                Добавление...
              </>
            ) : (
              // Обычное состояние - текст кнопки
              '🛒 Добавить в заказ'
            )}
          </button>
        </div>

        {/* Панель с ингредиентами (показывается при showDetails = true) */}
        {showDetails && (
          <div className="ingredients-panel">
            <h4>🍴 Ингредиенты:</h4>
            <p className="ingredients-text">{getIngredients()}</p>
          </div>
        )}

        {/* Сообщение о необходимости авторизации */}
        {showLoginMessage && (
          <div className="login-prompt">
            🔐 Сперва войдите в аккаунт!
          </div>
        )}
      </div>
    </div>
  );
}

export default MenuItemCard;