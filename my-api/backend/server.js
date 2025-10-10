// Импорт необходимых модулей
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

// Загрузка переменных окружения из файла .env
dotenv.config();

// Создание экземпляра Express приложения
const app = express();
// Порт из переменных окружения или 3001 по умолчанию
const PORT = process.env.PORT || 3001;
// Секретный ключ для JWT из переменных окружения или значение по умолчанию
const JWT_SECRET = process.env.JWT_SECRET || 'italian_restaurant_secret';

// Middleware: разрешение CORS (Cross-Origin Resource Sharing)
app.use(cors());
// Middleware: парсинг JSON в теле запросов
app.use(express.json());

// Создание пула подключений к PostgreSQL базе данных
const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

// Обработчик события успешного подключения к базе данных
pool.on('connect', () => {
    console.log('(๑>؂•̀๑) Подключение к PostgreSQL установлено');
});

// Обработчик ошибок подключения к базе данных
pool.on('error', (err) => {
    console.error('𓆝 𓆟 Ошибка подключения к PostgreSQL 𓆞 𓆝 𓆟:', err);
});

// Функция для извлечения данных пользователя из JWT токена
function extractUserFromToken(token) {
    if (!token) return null;
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (err) {
        return null;
    }
}

// Middleware: проверка авторизации пользователя
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    // Извлечение токена из заголовка Authorization (формат: Bearer <token>)
    const token = authHeader && authHeader.split(' ')[1];
    const user = extractUserFromToken(token);
    if (!user) return res.status(401).json({ error: 'Требуется авторизация' });
    req.user = user;
    next();
}

// Middleware: проверка прав администратора
function requireAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещён: требуется роль администратора' });
    }
    next();
}

// === РАЗДЕЛ АУТЕНТИФИКАЦИИ ===

// Регистрация нового пользователя
app.post('/api/auth/register', async (req, res) => {
    const { full_name, email, password, phone, default_address } = req.body;
    // Проверка обязательных полей
    if (!full_name || !email || !password) {
        return res.status(400).json({ error: 'Все поля обязательны' });
    }
    // Валидация email с помощью регулярного выражения
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Некорректный email' });
    }
    try {
        // Хеширование пароля с salt rounds = 10
        const hashedPassword = await bcrypt.hash(password, 10);
        // Создание пользователя в базе данных
        const result = await pool.query(
            `INSERT INTO users (full_name, email, password_hash, phone, default_address, role) 
             VALUES ($1, $2, $3, $4, $5, 'user') RETURNING id, full_name, email, phone, default_address, role`,
            [full_name, email, hashedPassword, phone, default_address]
        );
        const user = result.rows[0];
        // Генерация JWT токена с сроком действия 7 дней
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        res.status(201).json({ message: 'Регистрация успешна', user, token });
    } catch (error) {
        // Обработка ошибки дублирования email (уникальное ограничение)
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Пользователь с таким email уже существует' });
        }
        console.error('Ошибка регистрации:', error);
        res.status(500).json({ error: 'Ошибка сервера при регистрации' });
    }
});

// Аутентификация пользователя
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Email и пароль обязательны' });
    }
    try {
        // Поиск пользователя по email
        const result = await pool.query(
            'SELECT id, full_name, email, password_hash, phone, default_address, role FROM users WHERE email = $1',
            [email]
        );
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        const user = result.rows[0];
        // Проверка соответствия пароля
        const isValid = await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        // Генерация JWT токена
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        res.json({ message: 'Авторизация успешна', user, token });
    } catch (error) {
        console.error('Ошибка авторизации:', error);
        res.status(500).json({ error: 'Ошибка сервера при авторизации' });
    }
});

// === РАЗДЕЛ УСЛУГ ===

// Получение списка всех услуг с информацией о категориях
app.get('/api/services', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                s.id,
                s.name,
                s.description,
                s.duration_minutes,
                s.price,
                s.image_url,
                c.name AS category_name
            FROM services s
            JOIN categories c ON s.category_id = c.id
            ORDER BY s.name
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка получения каталога:', error);
        res.status(500).json({ error: 'Не удалось загрузить каталог' });
    }
});

// Создание новой услуги (только для администратора)
app.post('/api/services', authenticateToken, requireAdmin, async (req, res) => {
    const { name, description, duration_minutes, price, category_id, image_url } = req.body;
    if (!name || !price || !category_id) {
        return res.status(400).json({ error: 'Название, цена и категория обязательны' });
    }
    try {
        const result = await pool.query(`
            INSERT INTO services (name, description, duration_minutes, price, category_id, image_url)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id, name, description, duration_minutes, price, category_id, image_url
        `, [name, description, duration_minutes, price, category_id, image_url || null]);
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Ошибка добавления услуги:', err);
        res.status(500).json({ error: 'Не удалось добавить услугу' });
    }
});

// Обновление существующей услуги (только для администратора)
app.put('/api/services/:id', authenticateToken, requireAdmin, async (req, res) => {
    const { id } = req.params;
    const { name, description, duration_minutes, price, category_id, image_url } = req.body;
    try {
        const result = await pool.query(`
            UPDATE services
            SET name = $1, description = $2, duration_minutes = $3, price = $4, category_id = $5, image_url = $6
            WHERE id = $7
            RETURNING *
        `, [name, description, duration_minutes, price, category_id, image_url, id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Услуга не найдена' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Ошибка обновления услуги' });
    }
});

// Удаление услуги (только для администратора)
app.delete('/api/services/:id', authenticateToken, requireAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM services WHERE id = $1', [id]);
        res.json({ message: 'Услуга удалена' });
    } catch (err) {
        res.status(500).json({ error: 'Ошибка удаления услуги' });
    }
});

// === РАЗДЕЛ КАТЕГОРИЙ ===

// Получение списка всех категорий
app.get('/api/categories', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, name 
            FROM categories 
            ORDER BY name
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка получения категорий:', error);
        res.status(500).json({ error: 'Не удалось загрузить категории' });
    }
});

// Создание новой категории (только для администратора)
app.post('/api/categories', authenticateToken, requireAdmin, async (req, res) => {
    const { name } = req.body;
    if (!name) {
        return res.status(400).json({ error: 'Название категории обязательно' });
    }
    try {
        const result = await pool.query(`
            INSERT INTO categories (name) 
            VALUES ($1) 
            RETURNING id, name
        `, [name]);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        // Обработка ошибки дублирования названия категории
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Категория с таким названием уже существует' });
        }
        console.error('Ошибка создания категории:', error);
        res.status(500).json({ error: 'Не удалось создать категорию' });
    }
});

// === РАЗДЕЛ КОРЗИНЫ ===

// Получение содержимого корзины пользователя
app.get('/api/cart', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await pool.query(`
            SELECT
                s.id AS service_id,
                s.name,
                s.price,
                s.image_url,
                ci.quantity,
                (s.price * ci.quantity) AS total
            FROM cart_items ci
            JOIN services s ON ci.service_id = s.id
            WHERE ci.user_id = $1
        `, [userId]);
        const items = result.rows;
        // Расчет общей стоимости корзины
        const total = items.reduce((sum, item) => sum + parseFloat(item.total), 0);
        res.json({ items, total });
    } catch (error) {
        console.error('Ошибка получения корзины:', error);
        res.status(500).json({ error: 'Не удалось загрузить корзину' });
    }
});

// Добавление услуги в корзину
app.post('/api/cart', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const { service_id, quantity = 1 } = req.body;
    // Валидация входных данных
    if (!service_id || typeof service_id !== 'number' || quantity <= 0) {
        return res.status(400).json({ error: 'Некорректные данные' });
    }
    try {
        // Проверка существования услуги
        const exists = await pool.query('SELECT id FROM services WHERE id = $1', [service_id]);
        if (exists.rows.length === 0) return res.status(404).json({ error: 'Услуга не найдена' });

        // Добавление или обновление количества в корзине
        await pool.query(`
            INSERT INTO cart_items (user_id, service_id, quantity)
            VALUES ($1, $2, $3)
            ON CONFLICT (user_id, service_id)
            DO UPDATE SET quantity = cart_items.quantity + $3
        `, [userId, service_id, quantity]);

        // Получение обновленной корзины
        const cartResult = await pool.query(`
            SELECT s.name, s.price, ci.quantity, (s.price * ci.quantity) AS total
            FROM cart_items ci
            JOIN services s ON ci.service_id = s.id
            WHERE ci.user_id = $1
        `, [userId]);

        const items = cartResult.rows;
        const total = items.reduce((sum, item) => sum + parseFloat(item.total), 0);
        res.json({ message: 'Добавлено в корзину', cart: { items, total } });
    } catch (error) {
        console.error('Ошибка добавления в корзину:', error);
        res.status(500).json({ error: 'Не удалось добавить в корзину' });
    }
});

// Удаление услуги из корзины
app.delete('/api/cart/:serviceId', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const { serviceId } = req.params;
    try {
        await pool.query('DELETE FROM cart_items WHERE user_id = $1 AND service_id = $2', [userId, serviceId]);
        res.json({ message: 'Удалено из корзины' });
    } catch (error) {
        console.error('Ошибка удаления из корзины:', error);
        res.status(500).json({ error: 'Не удалось удалить из корзины' });
    }
});

// === РАЗДЕЛ ЗАКАЗОВ ===

// Создание нового заказа
app.post('/api/orders', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const { delivery_address, delivery_date } = req.body;
    if (!delivery_address || !delivery_date) {
        return res.status(400).json({ error: 'Адрес и дата доставки обязательны' });
    }
    // Валидация даты доставки
    const todayStr = new Date().toISOString().split('T')[0];
    const deliveryDateStr = new Date(delivery_date).toISOString().split('T')[0];
    if (deliveryDateStr < todayStr) {
        return res.status(400).json({ error: 'Дата доставки не может быть в прошлом' });
    }
    try {
        // Получение содержимого корзины пользователя
        const cartResult = await pool.query(`
            SELECT ci.service_id, ci.quantity, s.price
            FROM cart_items ci
            JOIN services s ON ci.service_id = s.id
            WHERE ci.user_id = $1
        `, [userId]);
        if (cartResult.rows.length === 0) {
            return res.status(400).json({ error: 'Корзина пуста' });
        }
        // Создание заказа
        const orderResult = await pool.query(`
            INSERT INTO orders (user_id, delivery_address, delivery_date, status)
            VALUES ($1, $2, $3, 'pending')
            RETURNING id
        `, [userId, delivery_address, delivery_date]);
        const orderId = orderResult.rows[0].id;
        // Добавление элементов заказа
        for (const item of cartResult.rows) {
            await pool.query(`
                INSERT INTO order_items (order_id, service_id, quantity, price_at_order)
                VALUES ($1, $2, $3, $4)
            `, [orderId, item.service_id, item.quantity, item.price]);
        }
        // Очистка корзины после создания заказа
        await pool.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
        res.status(201).json({ message: 'Заказ оформлен', orderId });
    } catch (error) {
        console.error('Ошибка оформления заказа:', error);
        res.status(500).json({ error: 'Не удалось оформить заказ' });
    }
});

// Получение истории заказов пользователя
app.get('/api/orders', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const result = await pool.query(`
            SELECT 
                o.id,
                o.delivery_address,
                o.delivery_date,
                o.status,
                o.created_at,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'id', oi.id,
                            'service_id', oi.service_id,
                            'quantity', oi.quantity,
                            'price_at_order', oi.price_at_order,
                            'name', s.name,
                              'description', s.description, 
                            'image_url', s.image_url     
                        )
                    ) FILTER (WHERE oi.id IS NOT NULL), '[]'
                ) as items,
                COALESCE(SUM(oi.quantity * oi.price_at_order), 0) as total_price
            FROM orders o
            LEFT JOIN order_items oi ON o.id = oi.order_id
            LEFT JOIN services s ON oi.service_id = s.id
            WHERE o.user_id = $1
            GROUP BY o.id
            ORDER BY o.created_at DESC
        `, [userId]);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка получения заказов:', error);
        res.status(500).json({ error: 'Не удалось загрузить заказы' });
    }
});

// === РАЗДЕЛ ПРОФИЛЯ ПОЛЬЗОВАТЕЛЯ ===

// Получение профиля текущего пользователя
app.get('/api/profile', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, full_name, email, phone, default_address, role FROM users WHERE id = $1',
            [req.user.id]
        );
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Ошибка получения профиля:', error);
        res.status(500).json({ error: 'Не удалось загрузить профиль' });
    }
});

// Обновление профиля пользователя
app.put('/api/profile', authenticateToken, async (req, res) => {
    const { full_name, email, phone, default_address } = req.body;
    if (!full_name || !email) {
        return res.status(400).json({ error: 'Имя и email обязательны' });
    }
    try {
        const result = await pool.query(`
            UPDATE users 
            SET full_name = $1, email = $2, phone = $3, default_address = $4
            WHERE id = $5
            RETURNING id, full_name, email, phone, default_address, role
        `, [full_name, email, phone, default_address, req.user.id]);
        res.json(result.rows[0]);
    } catch (error) {
        // Обработка ошибки дублирования email
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Email уже используется' });
        }
        console.error('Ошибка обновления профиля:', error);
        res.status(500).json({ error: 'Не удалось обновить профиль' });
    }
});

// Смена пароля пользователя
app.post('/api/profile/change-password', authenticateToken, async (req, res) => {
    const { old_password, new_password } = req.body;
    // Валидация длины нового пароля
    if (!old_password || !new_password || new_password.length < 6) {
        return res.status(400).json({ error: 'Пароль должен быть не короче 6 символов' });
    }
    try {
        // Получение текущего хеша пароля
        const userResult = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
        const user = userResult.rows[0];
        // Проверка старого пароля
        const isValid = await bcrypt.compare(old_password, user.password_hash);
        if (!isValid) {
            return res.status(401).json({ error: 'Неверный текущий пароль' });
        }
        // Хеширование и сохранение нового пароля
        const newHash = await bcrypt.hash(new_password, 10);
        await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.user.id]);
        res.json({ message: 'Пароль успешно изменён' });
    } catch (error) {
        console.error('Ошибка смены пароля:', error);
        res.status(500).json({ error: 'Не удалось изменить пароль' });
    }
});

// === РАЗДЕЛ ОТЗЫВОВ ===

// Создание или обновление отзыва
app.post('/api/reviews', authenticateToken, async (req, res) => {
    const { service_id, rating, comment } = req.body;
    
    // Валидация данных
    if (!service_id || !rating) {
        return res.status(400).json({ error: 'ID услуги и оценка обязательны' });
    }
    
    if (rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Оценка должна быть от 1 до 5' });
    }

    try {
        // Проверяем существование услуги
        const serviceCheck = await pool.query('SELECT id, name FROM services WHERE id = $1', [service_id]);
        if (serviceCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Услуга не найдена' });
        }

        // Проверяем, есть ли уже отзыв от этого пользователя
        const existingReview = await pool.query(
            'SELECT id FROM reviews WHERE user_id = $1 AND service_id = $2',
            [req.user.id, service_id]
        );

        if (existingReview.rows.length > 0) {
            // Обновляем существующий отзыв
            await pool.query(`
                UPDATE reviews 
                SET rating = $1, comment = $2, created_at = NOW()
                WHERE user_id = $3 AND service_id = $4
            `, [rating, comment, req.user.id, service_id]);
            
            return res.json({ 
                message: 'Отзыв обновлен',
                action: 'updated'
            });
        } else {
            // Создаем новый отзыв
            const result = await pool.query(`
                INSERT INTO reviews (user_id, service_id, rating, comment)
                VALUES ($1, $2, $3, $4)
                RETURNING id, rating, comment, created_at
            `, [req.user.id, service_id, rating, comment]);
            
            return res.status(201).json({ 
                message: 'Отзыв добавлен',
                action: 'created',
                review: result.rows[0]
            });
        }
    } catch (error) {
        console.error('Ошибка при сохранении отзыва:', error);
        res.status(500).json({ error: 'Не удалось сохранить отзыв' });
    }
});

// Редактирование отзыва (для владельца и администратора)
app.put('/api/reviews/:reviewId', authenticateToken, async (req, res) => {
    const { reviewId } = req.params;
    const { rating, comment } = req.body;
    
    // Валидация данных
    if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Оценка должна быть от 1 до 5' });
    }

    try {
        // Проверяем существование отзыва
        const reviewCheck = await pool.query(
            'SELECT user_id, service_id FROM reviews WHERE id = $1',
            [reviewId]
        );

        if (reviewCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Отзыв не найден' });
        }

        const review = reviewCheck.rows[0];
        
        // Разрешаем редактирование если:
        // 1. Пользователь - владелец отзыва
        // 2. Пользователь - администратор
        if (review.user_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Нет прав для редактирования этого отзыва' });
        }

        // Обновляем отзыв
        const result = await pool.query(`
            UPDATE reviews 
            SET rating = $1, comment = $2, created_at = NOW()
            WHERE id = $3
            RETURNING id, rating, comment, created_at
        `, [rating, comment, reviewId]);
        
        res.json({ 
            message: 'Отзыв обновлен',
            review: result.rows[0]
        });
    } catch (error) {
        console.error('Ошибка редактирования отзыва:', error);
        res.status(500).json({ error: 'Не удалось обновить отзыв' });
    }
});

// Получение отзывов для конкретной услуги
app.get('/api/services/:serviceId/reviews', async (req, res) => {
    const { serviceId } = req.params;
    
    try {
        // Проверяем существование услуги
        const serviceCheck = await pool.query('SELECT id, name FROM services WHERE id = $1', [serviceId]);
        if (serviceCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Услуга не найдена' });
        }

        const result = await pool.query(`
            SELECT 
                r.id,
                u.full_name,
                u.email,
                r.rating,
                r.comment,
                r.created_at,
                CASE 
                    WHEN r.user_id = $2 THEN true 
                    ELSE false 
                END as is_own_review
            FROM reviews r
            JOIN users u ON r.user_id = u.id
            WHERE r.service_id = $1
            ORDER BY r.created_at DESC
        `, [serviceId, req.user?.id]);

        // Вычисляем средний рейтинг
        const avgRatingResult = await pool.query(`
            SELECT 
                AVG(rating) as average_rating,
                COUNT(*) as review_count
            FROM reviews 
            WHERE service_id = $1
        `, [serviceId]);

        const averageRating = avgRatingResult.rows[0].average_rating 
            ? parseFloat(avgRatingResult.rows[0].average_rating).toFixed(1) 
            : null;

        res.json({
            service: serviceCheck.rows[0],
            reviews: result.rows,
            statistics: {
                average_rating: averageRating,
                total_reviews: parseInt(avgRatingResult.rows[0].review_count)
            }
        });
    } catch (error) {
        console.error('Ошибка получения отзывов:', error);
        res.status(500).json({ error: 'Не удалось загрузить отзывы' });
    }
});

// Получение отзыва текущего пользователя для конкретной услуги
app.get('/api/services/:serviceId/my-review', authenticateToken, async (req, res) => {
    const { serviceId } = req.params;
    
    try {
        const result = await pool.query(`
            SELECT id, rating, comment, created_at
            FROM reviews 
            WHERE service_id = $1 AND user_id = $2
        `, [serviceId, req.user.id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Отзыв не найден' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Ошибка получения отзыва:', error);
        res.status(500).json({ error: 'Не удалось загрузить отзыв' });
    }
});

// Удаление отзыва
app.delete('/api/reviews/:reviewId', authenticateToken, async (req, res) => {
    const { reviewId } = req.params;
    
    try {
        // Проверяем существование отзыва
        const reviewCheck = await pool.query(
            'SELECT user_id FROM reviews WHERE id = $1',
            [reviewId]
        );

        if (reviewCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Отзыв не найден' });
        }

        const review = reviewCheck.rows[0];
        
        // Разрешаем удаление если:
        // 1. Пользователь - владелец отзыва
        // 2. Пользователь - администратор
        if (review.user_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Нет прав для удаления этого отзыва' });
        }

        await pool.query('DELETE FROM reviews WHERE id = $1', [reviewId]);
        
        res.json({ message: 'Отзыв удален' });
    } catch (error) {
        console.error('Ошибка удаления отзыва:', error);
        res.status(500).json({ error: 'Не удалось удалить отзыв' });
    }
});

// Получение всех отзывов (для администратора)
app.get('/api/reviews', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                r.id,
                r.rating,
                r.comment,
                r.created_at,
                u.full_name as user_name,
                u.email as user_email,
                s.name as service_name,
                s.id as service_id
            FROM reviews r
            JOIN users u ON r.user_id = u.id
            JOIN services s ON r.service_id = s.id
            ORDER BY r.created_at DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка получения всех отзывов:', error);
        res.status(500).json({ error: 'Не удалось загрузить отзывы' });
    }
});

// === УПРАВЛЕНИЕ ПОЛЬЗОВАТЕЛЯМИ (только для администратора) ===

// Получение списка всех пользователей
app.get('/api/users', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                id, 
                full_name, 
                email, 
                phone, 
                default_address, 
                role, 
                created_at,
                deleted_at
            FROM users
            ORDER BY created_at DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка получения пользователей:', error);
        res.status(500).json({ error: 'Не удалось загрузить пользователей' });
    }
});

// Удаление пользователя (мягкое удаление)
app.delete('/api/users/:userId', authenticateToken, requireAdmin, async (req, res) => {
    const { userId } = req.params;
    
    try {
        // Проверяем, существует ли пользователь
        const userCheck = await pool.query('SELECT id, role FROM users WHERE id = $1', [userId]);
        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }

        const user = userCheck.rows[0];
        
        // Не позволяем удалить самого себя
        if (parseInt(userId) === req.user.id) {
            return res.status(400).json({ error: 'Нельзя удалить собственный аккаунт' });
        }

        // Не позволяем удалить другого администратора
        if (user.role === 'admin') {
            return res.status(400).json({ error: 'Нельзя удалить администратора' });
        }

        // Мягкое удаление - устанавливаем флаг deleted_at
        await pool.query(
            'UPDATE users SET deleted_at = NOW() WHERE id = $1',
            [userId]
        );

        res.json({ message: 'Пользователь успешно удален' });
    } catch (error) {
        console.error('Ошибка удаления пользователя:', error);
        res.status(500).json({ error: 'Не удалось удалить пользователя' });
    }
});

// Восстановление пользователя
app.post('/api/users/:userId/restore', authenticateToken, requireAdmin, async (req, res) => {
    const { userId } = req.params;
    
    try {
        const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [userId]);
        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }

        await pool.query(
            'UPDATE users SET deleted_at = NULL WHERE id = $1',
            [userId]
        );

        res.json({ message: 'Пользователь успешно восстановлен' });
    } catch (error) {
        console.error('Ошибка восстановления пользователя:', error);
        res.status(500).json({ error: 'Не удалось восстановить пользователя' });
    }
});

// Изменение роли пользователя
app.put('/api/users/:userId/role', authenticateToken, requireAdmin, async (req, res) => {
    const { userId } = req.params;
    const { role } = req.body;
    
    if (!role || !['user', 'admin'].includes(role)) {
        return res.status(400).json({ error: 'Некорректная роль' });
    }
    
    try {
        // Проверяем, существует ли пользователь
        const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [userId]);
        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }

        // Не позволяем изменить свою собственную роль
        if (parseInt(userId) === req.user.id) {
            return res.status(400).json({ error: 'Нельзя изменить свою собственную роль' });
        }

        await pool.query(
            'UPDATE users SET role = $1 WHERE id = $2',
            [role, userId]
        );

        res.json({ message: 'Роль пользователя успешно обновлена' });
    } catch (error) {
        console.error('Ошибка изменения роли пользователя:', error);
        res.status(500).json({ error: 'Не удалось изменить роль пользователя' });
    }
});


// Запуск сервера
app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
    console.log('Доступные эндпоинты:');
    console.log('POST   /api/auth/register');
    console.log('POST   /api/auth/login');
    console.log('GET    /api/services');
    console.log('POST   /api/services          (admin)');
    console.log('PUT    /api/services/:id      (admin)');
    console.log('DELETE /api/services/:id      (admin)');
    console.log('GET    /api/categories');
    console.log('POST   /api/categories        (admin)');
    console.log('GET    /api/cart');
    console.log('POST   /api/cart');
    console.log('DELETE /api/cart/:serviceId');
    console.log('POST   /api/orders');
    console.log('GET    /api/orders');
    console.log('GET    /api/profile');
    console.log('PUT    /api/profile');
    console.log('POST   /api/profile/change-password');
    console.log('POST   /api/reviews');
    console.log('PUT    /api/reviews/:id         (owner/admin)');
    console.log('GET    /api/services/:id/reviews');
    console.log('GET    /api/services/:id/my-review');
    console.log('DELETE /api/reviews/:id');
    console.log('GET    /api/reviews           (admin)');
    console.log('GET    /api/users             (admin)');
    console.log('DELETE /api/users/:userId     (admin)');
    console.log('POST   /api/users/:userId/restore (admin)');
    console.log('PUT    /api/users/:userId/role (admin)');
});



app.get('/', (req, res) => {
    res.status(200).send(`
        <!DOCTYPE html>
        <html lang="ru">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>API — Итальянский ресторан</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                    max-width: 800px;
                    margin: 0 auto;
                    padding: 2rem;
                    background: #fafafa;
                    color: #333;
                    line-height: 1.6;
                }
                h1 {
                    color: #d32f2f;
                    border-bottom: 2px solid #eee;
                    padding-bottom: 0.5rem;
                }
                ul {
                    list-style-type: none;
                    padding: 0;
                }
                li {
                    background: white;
                    margin: 0.5rem 0;
                    padding: 1rem;
                    border-radius: 6px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                }
                code {
                    background: #f1f1f1;
                    padding: 0.2rem 0.4rem;
                    border-radius: 4px;
                    font-family: monospace;
                }
                a {
                    color: #d32f2f;
                    text-decoration: none;
                }
                a:hover {
                    text-decoration: underline;
                }
            </style>
        </head>
        <body>
            <h1>🍝 API Итальянского ресторана</h1>
            <p>Добро пожаловать! Это серверная часть API для управления услугами, корзиной, заказами и профилем пользователей.</p>
            
            <h2>Доступные эндпоинты:</h2>
            <ul>
                <li><code>POST /api/auth/register</code> — регистрация</li>
                <li><code>POST /api/auth/login</code> — вход</li>
                <li><code>GET /api/services</code> — список услуг</li>
                <li><code>GET /api/cart</code> — получить корзину</li>
                <li><code>POST /api/cart</code> — добавить в корзину</li>
                <li><code>DELETE /api/cart/:serviceId</code> — удалить из корзины</li>
                <li><code>POST /api/orders</code> — оформить заказ</li>
                <li><code>GET /api/orders</code> — история заказов</li>
                <li><code>GET /api/profile</code> — профиль пользователя</li>
                <li><code>PUT /api/profile</code> — обновить профиль</li>
                <li><code>POST /api/profile/change-password</code> — сменить пароль</li>
                <li><code>POST /api/reviews</code> — оставить отзыв</li>
                <li><code>GET /api/services/:id/reviews</code> — отзывы к услуге</li>
                <li><code>DELETE /api/reviews/:id</code> — удалить отзыв</li>
                <li><code>GET /api/reviews</code> — все отзывы (админ)</li>
                <li><code>GET /api/users</code> — список всех пользователей (админка)</li>
            </ul>

            <p> Пользуйтесь Postman (꜆˶ᵔᵕᵔ˶)꜆</p>
            <p>Разработано с ❤️ для итальянского ресторана. Приятного использования!</p>
        </body>
        </html>
    `);
});