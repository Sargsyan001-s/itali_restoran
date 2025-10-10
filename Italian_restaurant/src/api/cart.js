const API_URL = 'http://localhost:3001/api';
// Тихий режим - не выбрасывать ошибки, а просто логировать
const SILENT_MODE = import.meta.env.VITE_SILENT_MODE === 'true';

// Безопасный fetch - обёртка с обработкой ошибок
async function safeFetch(url, options = {}) {
  try {
    const response = await fetch(url, options);
    
    // Если сервер вернул ошибку
    if (!response.ok) {
      // Ошибка авторизации - удаляем токен
      if (response.status === 401) {
        localStorage.removeItem('token');
        if (!SILENT_MODE) throw new Error('Неверный или просроченный токен');
        return null;
      }
      
      // Пытаемся прочитать ошибку от сервера
      const errorData = await response.json().catch(() => ({}));
      if (!SILENT_MODE) throw new Error(errorData.error || `HTTP ${response.status}`);
      return null;
    }
    
    // Возвращаем данные в формате JSON
    return await response.json();
  } catch (error) {
    // В тихом режиме просто логируем, иначе - выбрасываем ошибку
    if (!SILENT_MODE) throw error;
    console.warn('Тихая ошибка корзины:', error.message);
    return null;
  }
}

// Получение корзины с сервера
export async function getServerCart(token) {
  if (!token) return { items: [], total: 0 }; // Если нет токена - пустая корзина
  return await safeFetch(`${API_URL}/cart`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  }) || { items: [], total: 0 }; // На случай ошибки - пустая корзина
}

// Добавление товара в корзину
export async function addToCart(itemData, token) {
  if (!token) {
    if (!SILENT_MODE) throw new Error('Требуется авторизация');
    return null;
  }

  // Подготавливаем данные для отправки
  const dataToSend = {
    service_id: parseInt(itemData.service_id), // Преобразуем ID в число
    quantity: parseInt(itemData.quantity) || 1 // Количество (по умолчанию 1)
  };

  return await safeFetch(`${API_URL}/cart`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(dataToSend),
  });
}

// Удаление товара из корзины
export async function removeFromCart(serviceId, token) {
  if (!token) return null; // Без токена не работаем
  return await safeFetch(`${API_URL}/cart/${serviceId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
}

// Синхронизация корзины с сервером
export async function syncCartToServer(items, token) {
  if (!token) return null;

  try {
    // Получаем текущую корзину с сервера
    const currentCart = await getServerCart(token);
    
    // Очищаем серверную корзину
    for (const item of currentCart.items) {
      await removeFromCart(item.service_id, token);
    }
    
    // Загружаем новую корзину
    for (const item of items) {
      await addToCart({
        service_id: item.id,
        quantity: item.quantity
      }, token);
    }
    
    return { success: true };
  } catch (error) {
    console.error('Ошибка синхронизации корзины:', error);
    if (!SILENT_MODE) throw error;
    return null;
  }
}

// Полная очистка корзины на сервере
export async function clearServerCart(token) {
  if (!token) return null;
  
  try {
    const cart = await getServerCart(token);
    // Удаляем все товары из корзины
    for (const item of cart.items) {
      await removeFromCart(item.service_id, token);
    }
    return { success: true };
  } catch (error) {
    console.error('Ошибка очистки корзины:', error);
    if (!SILENT_MODE) throw error;
    return null;
  }
}