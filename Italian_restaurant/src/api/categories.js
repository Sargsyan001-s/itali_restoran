const API_URL = 'http://localhost:3001/api/categories';

export async function getCategories() {
    const response = await fetch(API_URL);
    if (!response.ok) {
        throw new Error('Ошибка при получении категорий');
    }
    return await response.json();
}