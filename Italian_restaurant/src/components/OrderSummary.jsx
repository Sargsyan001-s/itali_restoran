import { useCart } from '../context/CartContext';

// Компонент сводки заказа (корзины)
export default function OrderSummary() {
  // Получение состояния и методов корзины из контекста
  const { cart, removeItemFromCart, updateItemQuantity, clearCart, loading } = useCart();

  // Отображение состояния загрузки
  if (loading) {
    return <div className="order-summary">Загрузка корзины...</div>;
  }

  return (
    <div className="order-summary">
      <h2>🛒 Корзина</h2>

      {/* Условный рендеринг: пустая корзина или список товаров */}
      {cart.items.length === 0 ? (
        <p className="empty-cart">Ваша корзина пуста</p>
      ) : (
        <>
          {/* Секция с товарами в корзине */}
          <div className="cart-items">
            {/* Маппинг каждого элемента корзины в компонент товара */}
            {cart.items.map((item) => (
              <div key={item.id} className="cart-item">
                {/* Блок с изображением товара */}
                <div className="cart-item-image">
                  {item.image_url ? (
                    // Отображение изображения товара, если оно есть
                    <img src={item.image_url} alt={item.name} />
                  ) : (
                    // Заглушка для товара без изображения
                    <div className="image-placeholder">🍝</div>
                  )}
                </div>

                {/* Блок с информацией о товаре */}
                <div className="cart-item-info">
                  <h4>{item.name}</h4>
                  
                  {/* Элементы управления количеством товара */}
                  <div className="quantity-controls">
                    {/* Кнопка уменьшения количества */}
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => updateItemQuantity(item.id, item.quantity - 1)}
                      disabled={item.quantity <= 1} // Блокировка кнопки при количестве <= 1
                    >
                      –
                    </button>
                    {/* Отображение текущего количества */}
                    <span className="qty-value">{item.quantity}</span>
                    {/* Кнопка увеличения количества */}
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => updateItemQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>

                  {/* Цена за единицу товара */}
                  <p className="cart-item-price">{item.price} ₽ за ед.</p>
                  {/* Общая стоимость позиции (цена × количество) */}
                  <p className="cart-item-total">
                    Итого: {(item.price * item.quantity).toFixed(2)} ₽
                  </p>
                </div>

                {/* Кнопка удаления товара из корзины */}
                <button
                  onClick={() => {
                    // Защита от некорректного ID товара
                    if (item.id != null && !isNaN(Number(item.id))) {
                      removeItemFromCart(item.id);
                    } else {
                      console.error('Невозможно удалить: item.id некорректен', item);
                    }
                  }}
                  className="remove-item-btn"
                  title="Удалить из корзины"
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>

          {/* Блок с общей суммой заказа */}
          <div className="cart-total">
            <h3>Общая сумма: {cart.total.toFixed(2)} ₽</h3>
          </div>

          {/* Кнопка очистки всей корзины */}
          <button
            onClick={() => {
              // Подтверждение действия через диалоговое окно
              if (window.confirm('Очистить всю корзину?')) {
                clearCart();
              }
            }}
            className="clear-cart-btn"
            style={{
              marginTop: '1rem',
              padding: '0.6rem 1.2rem',
              background: 'var(--primary-dark)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontFamily: 'Inter, sans-serif',
              fontWeight: '500',
              width: '100%',
              fontSize: '1rem'
            }}
          >
            🧹 Очистить всю корзину
          </button>
        </>
      )}
    </div>
  );
}