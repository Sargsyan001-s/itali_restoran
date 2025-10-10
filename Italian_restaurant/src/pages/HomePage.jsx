import { useState, useEffect } from 'react';
import { getServices } from '../api/services';
import { getCategories } from '../api/categories';
import MenuItemCard from '../components/MenuItemCard';
import ReviewsSection from '../components/ReviewsSection'; 

// Вспомогательная функция для получения изображения по названию блюда
const getImageUrl = (name) => {
  switch (name) {
    case 'Брускетта':
      return 'https://i.pinimg.com/736x/3e/07/ee/3e07ee704372ef7f03eee0ef64be22f1.jpg';
    case 'Лимонад домашний':
      return 'https://i.pinimg.com/736x/d6/f5/7e/d6f57ef160622f94d7c353c226066c76.jpg';
    case 'Маргарита':
      return 'https://i.pinimg.com/736x/21/f2/5a/21f25a7cf83dbca2aa7c7f8c5d08431d.jpg';
    case 'Карбонара':
      return 'https://i.pinimg.com/736x/0d/17/7f/0d177f6cb549a70418c50a18fdc0a06f.jpg';
    case 'Пенне болоньезе':
      return 'https://i.pinimg.com/736x/96/0a/ca/960acab7c5a7e1d6d79075764756b0a9.jpg';
    case 'Тирамису':
      return 'https://i.pinimg.com/1200x/c3/fd/f9/c3fdf95b37d959976a3f205177cdab4c.jpg';
    case 'Цезарь':
      return 'https://i.pinimg.com/1200x/48/a6/52/48a652a39b0be9300c301be07b8cd160.jpg';
    case 'Пепперони':
      return 'https://i.pinimg.com/736x/85/4f/32/854f326436f8d8b3e4d6d7b9d8b3a7e1.jpg';
    case 'Лазанья':
      return 'https://i.pinimg.com/736x/a4/7d/28/a47d28fc5685826d9a102c6aa83bd845.jpg';
    default:
      return 'https://i.pinimg.com/736x/3e/07/ee/3e07ee704372ef7f03eee0ef64be22f1.jpg';
  }
};

export default function HomePage() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [servicesData, categoriesData] = await Promise.all([
          getServices(),
          getCategories()
        ]);

        const servicesWithImages = servicesData.map(service => ({
          ...service,
          image_url: service.image_url || getImageUrl(service.name)
        }));

        setServices(servicesWithImages);
        setCategories(categoriesData);
      } catch (err) {
        setError('Не удалось загрузить меню');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredServices = selectedCategory
    ? services.filter(item => item.category_name === selectedCategory)
    : services;

  if (loading) return <div className="loading">Загрузка меню...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="home-page">
      <h1> (๑•̀؂•̀๑) Меню Trattoria Italiana</h1>

      {/* Фильтр по категориям */}
      <div className="category-filters">
        <button
          className={selectedCategory === null ? 'category-btn active' : 'category-btn'}
          onClick={() => setSelectedCategory(null)}
        >
          Все категории
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            className={selectedCategory === cat.name ? 'category-btn active' : 'category-btn'}
            onClick={() => setSelectedCategory(cat.name)}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Список блюд */}
      {filteredServices.length === 0 ? (
        <p className="no-items">Нет блюд в выбранной категории</p>
      ) : (
        <div className="menu-grid">
          {filteredServices.map(item => (
            <MenuItemCard
              key={item.id}
              id={item.id}
              name={item.name}
              price={item.price}
              image={item.image_url}
              description={item.description}
              duration_minutes={item.duration_minutes}
              category_name={item.category_name}
              ingredients="Секретный рецепт шефа"
            />
          ))}
        </div>
      )}

     
      <ReviewsSection />
    </div>
  );
}