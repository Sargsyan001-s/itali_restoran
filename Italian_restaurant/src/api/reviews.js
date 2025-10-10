const BASE_URL = 'http://localhost:3001/api';

// Обработчик ответов сервера
async function handleResponse(response) {
  const contentType = response.headers.get('content-type');
  
  // Обработка ошибок
  if (!response.ok) {
    if (contentType && contentType.includes('application/json')) {
      const errorData = await response.json();
      throw new Error(errorData.error || errorData.message || `Ошибка ${response.status}`);
    } else {
      const text = await response.text();
      console.error('HTML ошибка:', text.substring(0, 200));
      throw new Error(`Ошибка сервера: ${response.status} ${response.statusText}`);
    }
  }
  
  // Обработка успешного ответа
  if (contentType && contentType.includes('application/json')) {
    return await response.json();
  } else {
    return { success: true };
  }
}

// Получить отзывы для услуги
export async function getServiceReviews(serviceId) {
  const response = await fetch(`${BASE_URL}/services/${serviceId}/reviews`);
  return handleResponse(response);
}

// Добавить новый отзыв
export async function submitReview(serviceId, rating, comment, token) {
  const response = await fetch(`${BASE_URL}/reviews`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ service_id: serviceId, rating, comment })
  });
  return handleResponse(response);
}

// Обновить существующий отзыв
export async function updateReview(reviewId, rating, comment, token) {
  const response = await fetch(`${BASE_URL}/reviews/${reviewId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ rating, comment })
  });
  return handleResponse(response);
}

// Удалить отзыв
export async function deleteReview(reviewId, token) {
  const response = await fetch(`${BASE_URL}/reviews/${reviewId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return handleResponse(response);
}

// Получить все отзывы пользователя
export async function getAllReviews(token) {
  const response = await fetch(`${BASE_URL}/reviews`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return handleResponse(response);
}