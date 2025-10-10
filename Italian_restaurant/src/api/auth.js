const BASE_URL = 'http://localhost:3001/api';
// URL для авторизации - как "парадная дверь" в систему
const AUTH_URL = `${BASE_URL}/auth`;

// Функция-обработчик ответов от сервера - как "переводчик" между сервером и нашим приложением
async function handleResponse(response) {
  // Смотрим, в каком формате пришёл ответ (JSON, HTML, текст)
  const contentType = response.headers.get('content-type');
  
  // Если сервер вернул ошибку (статус 4xx или 5xx)
  if (!response.ok) {
    // Если ошибка в формате JSON (обычно так и бывает)
    if (contentType && contentType.includes('application/json')) {
      try {
        // Пытаемся прочитать JSON с ошибкой
        const errorData = await response.json();
        // Бросаем ошибку с сообщением от сервера
        throw new Error(errorData.error || errorData.message || `Ошибка ${response.status}`);
      } catch (jsonError) {
        // Если не получилось прочитать JSON
        throw new Error(`Ошибка сервера: ${response.status}`);
      }
    } 
    // Если ошибка в формате HTML или текста (например, страница 404)
    else {
      try {
        // Читаем текст ошибки
        const text = await response.text();
        // Если это HTML-страница (начинается с <!DOCTYPE или <html)
        if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
          throw new Error(`Ошибка ${response.status}: Сервер вернул HTML вместо данных`);
        } else {
          // Если это простой текст
          throw new Error(text || `Ошибка ${response.status}: ${response.statusText}`);
        }
      } catch (textError) {
        // Если вообще не получилось прочитать ответ
        throw new Error(`Ошибка ${response.status}: Не удалось прочитать ответ сервера`);
      }
    }
  }
  
  // Если ответ успешный (статус 2xx)
  // Для DELETE запросов может не быть тела ответа (статус 204 - No Content)
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return { success: true, message: 'Операция выполнена успешно' };
  }
  
  // Парсим JSON для успешных ответов
  if (contentType && contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch (jsonError) {
      throw new Error('Сервер вернул некорректный JSON');
    }
  }
  
  // Если ответ не JSON и не пустой (например, простой текст)
  try {
    const text = await response.text();
    return { message: text || 'Операция выполнена успешно' };
  } catch {
    // Если всё совсем плохо - возвращаем хотя бы успех
    return { success: true };
  }
}

// Функция регистрации нового пользователя - как "заполнить анкету для вступления в клуб"
export async function registerUser(userData) {
  // Отправляем запрос на сервер: "Эй, зарегистрируй этого пользователя!"
  const response = await fetch(`${AUTH_URL}/register`, {
    method: 'POST', // Метод "создать"
    headers: { 'Content-Type': 'application/json' }, // Говорим, что отправляем JSON
    body: JSON.stringify(userData) // Превращаем объект в строку JSON
  });
  // Передаём ответ нашему "переводчику"
  return handleResponse(response);
}

// Функция входа пользователя - как "показать пропуск на входе"
export async function loginUser(credentials) {
  const response = await fetch(`${AUTH_URL}/login`, {
    method: 'POST', // Метод "создать сессию"
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials) // Логин и пароль
  });
  return handleResponse(response);
}

// Функция получения профиля - как "попросить показать личное дело"
export async function getProfile(token) {
  const response = await fetch(`${BASE_URL}/profile`, {
    headers: { 
      'Authorization': `Bearer ${token}`, // Показываем наш "пропуск" (токен)
      'Content-Type': 'application/json'
    }
  });
  return handleResponse(response);
}

// Функция обновления профиля - как "внести изменения в личное дело"
export async function updateProfile(profileData, token) {
  const response = await fetch(`${BASE_URL}/profile`, {
    method: 'PUT', // Метод "обновить"
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}` // Снова показываем пропуск
    },
    body: JSON.stringify(profileData) // Новые данные профиля
  });
  return handleResponse(response);
}

// Функция смены пароля - как "поменять замок на двери"
export async function changePassword(oldPassword, newPassword, token) {
  const response = await fetch(`${BASE_URL}/profile/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ 
      old_password: oldPassword, // Старый ключ
      new_password: newPassword  // Новый ключ
    })
  });
  return handleResponse(response);
}


// Функция проверки здоровья сервера - как "позвонить и спросить: ты жив?"
export async function checkServerHealth() {
  try {
    const response = await fetch(BASE_URL);
    if (!response.ok) {
      throw new Error(`Сервер недоступен: ${response.status}`);
    }
    return { status: 'ok', message: 'Сервер работает' };
  } catch (error) {
    throw new Error(`Не удалось подключиться к серверу: ${error.message}`);
  }
}

// Функция проверки токена - как "проверить, не просрочен ли пропуск"
export async function validateToken(token) {
  try {
    const response = await fetch(`${BASE_URL}/profile`, {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    // Если сервер принял токен - всё ок
    if (response.ok) {
      return { valid: true };
    } else {
      // Если сервер отказал - токен недействителен
      return { 
        valid: false, 
        error: `Токен недействителен: ${response.status}` 
      };
    }
  } catch (error) {
    // Если вообще не удалось связаться с сервером
    return { 
      valid: false, 
      error: `Ошибка проверки токена: ${error.message}` 
    };
  }
}