const BASE_URL = 'http://localhost:3001/api';

// Универсальный обработчик ответов сервера
async function handleResponse(response) {
  const contentType = response.headers.get('content-type');
  
  // Обработка ошибок
  if (!response.ok) {
    if (contentType && contentType.includes('application/json')) {
      try {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || `Ошибка ${response.status}`);
      } catch (jsonError) {
        throw new Error(`Ошибка сервера: ${response.status}`);
      }
    } else {
      try {
        const text = await response.text();
        if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
          throw new Error(`Ошибка ${response.status}: Сервер вернул HTML вместо данных`);
        } else {
          throw new Error(text || `Ошибка ${response.status}: ${response.statusText}`);
        }
      } catch (textError) {
        throw new Error(`Ошибка ${response.status}: Не удалось прочитать ответ сервера`);
      }
    }
  }
  
  // Обработка успешных ответов
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return { success: true, message: 'Операция выполнена успешно' };
  }
  
  if (contentType && contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch (jsonError) {
      throw new Error('Сервер вернул некорректный JSON');
    }
  }
  
  try {
    const text = await response.text();
    return { message: text || 'Операция выполнена успешно' };
  } catch {
    return { success: true };
  }
}

// Получить список всех услуг
export async function getServices() {
  const response = await fetch(`${BASE_URL}/services`);
  return handleResponse(response);
}

// Получить список категорий
export async function getCategories() {
  const response = await fetch(`${BASE_URL}/categories`);
  return handleResponse(response);
}

// Создать новую услугу (требует авторизации)
export async function createService(serviceData, token) {
  const response = await fetch(`${BASE_URL}/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(serviceData)
  });
  
  return handleResponse(response);
}

// Обновить существующую услугу
export async function updateService(serviceId, serviceData, token) {
  const response = await fetch(`${BASE_URL}/services/${serviceId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(serviceData)
  });
  
  return handleResponse(response);
}

// Удалить услугу
export async function deleteService(serviceId, token) {
  const response = await fetch(`${BASE_URL}/services/${serviceId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  return handleResponse(response);
}