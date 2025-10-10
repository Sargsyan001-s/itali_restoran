const API_URL = 'http://localhost:3001/api';

// Получить список всех пользователей
export async function getUsers(token) {
    const response = await fetch(`${API_URL}/users`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Ошибка при получении пользователей');
    }
    return await response.json();
}

// Получить пользователя по ID
export async function getUserById(id, token) {
    const response = await fetch(`${API_URL}/users/${id}`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Ошибка при получении пользователя');
    }
    return await response.json();
}

// Удалить пользователя
export async function deleteUser(userId, token) {
    const response = await fetch(`${API_URL}/users/${userId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });
    
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Ошибка при удалении пользователя');
    }
    
    return await response.json();
}

// Восстановить удаленного пользователя
export async function restoreUser(userId, token) {
    const response = await fetch(`${API_URL}/users/${userId}/restore`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });
    
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Ошибка при восстановлении пользователя');
    }
    
    return await response.json();
}

// Обновить роль пользователя
export async function updateUserRole(userId, role, token) {
    const response = await fetch(`${API_URL}/users/${userId}/role`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role }),
    });
    
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Ошибка при обновлении роли пользователя');
    }
    
    return await response.json();
}