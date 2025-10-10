const API_URL = 'http://localhost:3001/api/orders';

// Получить список заказов пользователя
export async function getOrders(token) {
  const response = await fetch(API_URL, {
    headers: {
      'Authorization': `Bearer ${token}` // Токен для доступа
    }
  });
  if (!response.ok) throw new Error('Ошибка при получении заказов');
  return await response.json();
}

// Создать новый заказ
export async function createOrder(orderData, token) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(orderData) // Данные заказа
  });
  if (!response.ok) {
    // Пытаемся получить детальную ошибку от сервера
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Ошибка при создании заказа');
  }
  return await response.json();
}

// Обновить статус заказа
export async function updateOrderStatus(orderId, status, token) {
  const response = await fetch(`${API_URL}/${orderId}/status`, {
    method: 'PATCH', // Частичное обновление
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ status }) // Новый статус
  });
  if (!response.ok) throw new Error('Ошибка при обновлении статуса заказа');
  return await response.json();
}