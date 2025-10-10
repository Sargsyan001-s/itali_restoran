import { createContext, useContext, useReducer, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
// Импортируем функции для синхронизации корзины с сервером
import { syncCartToServer, getServerCart } from '../api/cart';

// Создаём контекст для управления состоянием корзины
const CartContext = createContext();

// Редьюсер для обработки изменений в корзине (чистая функция без побочных эффектов)
const cartReducer = (state, action) => {
  // items — это массив (защита от некорректного состояния)
  const items = Array.isArray(state.items) ? state.items : [];

  switch (action.type) {
     // Установка корзины целиком (например, при загрузке с сервера)
    case 'setcart':
      return {
        items: action.payload.items || [],
        total: action.payload.total || 0
      };
    
    // Добавление товара в корзину
    case 'additem': {
      const existingItem = items.find(item => item.id === action.payload.id);
      let newItems;
    // Если товар уже есть — увеличиваем количество
      if (existingItem) {
        newItems = items.map(item =>
          item.id === action.payload.id
            ? { ...item, quantity: (item.quantity || 1) + 1 }
            : item
        );
      } else {
    // Если товара нет — добавляем новый с количеством 1
        newItems = [...items, { ...action.payload, quantity: 1 }];
      }
    // Пересчитываем общую стоимость корзины
      const newTotal = newItems.reduce(
        (sum, item) => sum + (parseFloat(item.price) || 0) * (item.quantity || 1),
        0
      );
      return { items: newItems, total: newTotal };
    }

    // Обновление количества конкретного товара
    case 'updatequantity': {
      // Обновляем количество, но не допускаем значений меньше 1
      const newItems = items.map(item =>
        item.id === action.id
          ? { ...item, quantity: Math.max(1, action.quantity) }
          : item
      );
      // Пересчитываем итоговую сумму
      const newTotal = newItems.reduce(
        (sum, item) => sum + (parseFloat(item.price) || 0) * (item.quantity || 1),
        0
      );
      return { items: newItems, total: newTotal };
    }

    // Удаление товара из корзины
    case 'removeitem': {
      const newItems = items.filter(item => item.id !== action.id);
      const newTotal = newItems.reduce(
        (sum, item) => sum + (parseFloat(item.price) || 0) * (item.quantity || 1),
        0
      );
      return { items: newItems, total: newTotal };
    }
     // Полная очистка корзины
    case 'clearcart':
      return { items: [], total: 0 };
    // По умолчанию возвращаем текущее состояние (защита от неизвестных действий)
    default:
      return state;
  }
};

  // провайдер контекста корзины — обёртка для дочерних компонентов
export const CartProvider = ({ children }) => {
   // получаем данные пользователя из контекста аутентификации
  const { user, token } = useAuth();
   // используем редьюсер для управления состоянием корзины
  const [cart, dispatch] = useReducer(cartReducer, { items: [], total: 0 });
   // состояние загрузки (для индикации синхронизации)
  const [loading, setLoading] = useState(false);

  // Генерируем уникальный ключ для localStorage на основе userId
  const getCartKey = () => {
    if (user) {
      return `cart_${user.id}`; // Уникальный ключ для авторизованного пользователя
    }
    return 'cart_guest'; // Общий ключ для гостей
  };

  // Загрузка корзины при изменении пользователя
  useEffect(() => {
    const loadCart = async () => {
      setLoading(true);
      
      if (user && token) {
        try {
          // Для авторизованных пользователей: загружаем с сервера
          const serverCart = await getServerCart(token);
          console.log('Загружена корзина с сервера для пользователя', user.id, serverCart);
          
          if (serverCart.items && serverCart.items.length > 0) {
            // Преобразуем serverCart в формат локальной корзины
            const localFormatItems = serverCart.items.map(item => ({
              id: item.service_id,
              name: item.name,
              price: item.price,
              image_url: item.image_url,
              quantity: item.quantity
            }));
            
            dispatch({ 
              type: 'setcart', 
              payload: { 
                items: localFormatItems, 
                total: serverCart.total 
              } 
            });
            
            // Сохраняем в localStorage как резервную копию
            localStorage.setItem(getCartKey(), JSON.stringify({
              items: localFormatItems,
              total: serverCart.total
            }));
          } else {
            // Если на сервере пусто, пробуем загрузить из localStorage
            loadFromLocalStorage();
          }
        } catch (error) {
          console.warn('Не удалось загрузить корзину с сервера:', error);
          // Fallback: загружаем из localStorage
          loadFromLocalStorage();
        }
      } else {
        // Для гостей: только localStorage
        loadFromLocalStorage();
      }
      
      setLoading(false);
    };

    // Функция для загрузки корзины из локального хранилища 
    const loadFromLocalStorage = () => {
      try {
        // Получаем сохранённые данные корзины по уникальному ключу (зависит от пользователя или сессии)
        const saved = localStorage.getItem(getCartKey());
        if (saved) {
          const parsed = JSON.parse(saved);
          // Проверяем, что данные содержат массив items (защита от повреждённых данных)
          if (Array.isArray(parsed?.items)) {
            const total = parsed.items.reduce(
              (sum, item) => sum + (parseFloat(item.price) || 0) * (item.quantity || 1),
              0
            );
             // Отправляем действие в редьюсер для обновления состояния корзины
            dispatch({ type: 'setcart', payload: { items: parsed.items, total } });
            console.log('Загружена корзина из localStorage для ключа', getCartKey());
          }
        }
      } catch (e) {
        console.warn('Failed to load cart from localStorage', e);
      }
    };

    loadCart();
  }, [user, token]); // Зависимость от user и token

  // Сохранение в localStorage при изменении корзины
  useEffect(() => {
    if (cart.items.length > 0 || localStorage.getItem(getCartKey())) {
      localStorage.setItem(getCartKey(), JSON.stringify(cart));
    }
  }, [cart, user]); // Добавляем user в зависимости

  // Очистка корзины при выходе пользователя
  useEffect(() => {
    if (!user) {
      // При выходе очищаем корзину для гостя
      dispatch({ type: 'clearcart' });
    }
  }, [user]);

  const addItemToCart = async (item) => {
    dispatch({ type: 'additem', payload: item });
    
    // Синхронизируем с сервером для авторизованных пользователей
    if (user && token) {
      try {
        const updatedItems = [...cart.items];
        const existingItemIndex = updatedItems.findIndex(i => i.id === item.id);
        
        if (existingItemIndex >= 0) {
          updatedItems[existingItemIndex].quantity += 1;
        } else {
          updatedItems.push({ ...item, quantity: 1 });
        }
        
        await syncCartToServer(updatedItems, token);
      } catch (error) {
        console.warn('Не удалось синхронизировать с сервером:', error);
      }
    }
  };

  const updateItemQuantity = async (id, quantity) => {
    dispatch({ type: 'updatequantity', id, quantity });
    
    // Синхронизируем с сервером для авторизованных пользователей
    if (user && token) {
      try {
        const updatedItems = cart.items.map(item => 
          item.id === id ? { ...item, quantity } : item
        );
        await syncCartToServer(updatedItems, token);
      } catch (error) {
        console.warn('Не удалось синхронизировать с сервером:', error);
      }
    }
  };

  const removeItemFromCart = async (id) => {
    dispatch({ type: 'removeitem', id });
    
    // Синхронизируем с сервером для авторизованных пользователей
    if (user && token) {
      try {
        const updatedItems = cart.items.filter(item => item.id !== id);
        await syncCartToServer(updatedItems, token);
      } catch (error) {
        console.warn('Не удалось синхронизировать с сервером:', error);
      }
    }
  };

  const clearCart = () => {
    dispatch({ type: 'clearcart' });
    
    // Синхронизируем с сервером для авторизованных пользователей
    if (user && token) {
      try {
        syncCartToServer([], token);
      } catch (error) {
        console.warn('Не удалось синхронизировать с сервером:', error);
      }
    }
  };
   // Функция для синхронизации текущей корзины с сервером (только для авторизованных пользователей)
  const syncCart = async () => {
    if (user && token) {
      setLoading(true);
      try {
        // Отправляем текущие товары в корзине на сервер
        await syncCartToServer(cart.items, token);
      } catch (error) {
        console.error('Ошибка синхронизации корзины:', error);
        throw error;
      } finally {
        setLoading(false);
      }
    }
  };
 
  // Вычисляем общее количество товаров в корзине (сумма всех quantity)
  const totalItems = cart.items.reduce((sum, item) => sum + (item.quantity || 0), 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addItemToCart,
        updateItemQuantity,
        removeItemFromCart,
        clearCart,
        syncCart, // Функция синхронизации с сервером
        totalItems,
        loading,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

// Хук для удобного доступа к контексту корзины в компонентах
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};