// Тестовый файл для проверки эндпоинта статистики городов
// Использование: node test-cities-stats.js

const testEndpoint = async () => {
    const baseUrl = 'http://localhost:3000'; // Замените на ваш URL
    const endpoint = '/api/statistics/cities';
    
    // Тестовые данные
    const testData = {
        startDate: '2024-01-01',
        endDate: '2024-12-31'
    };
    
    try {
        const response = await fetch(`${baseUrl}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(testData)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('Результат запроса:', JSON.stringify(result, null, 2));
        
    } catch (error) {
        console.error('Ошибка при тестировании эндпоинта:', error);
    }
};

// Раскомментируйте для запуска теста
// testEndpoint();

console.log('Тестовый файл создан. Для запуска теста раскомментируйте последнюю строку.');
console.log('Эндпоинт: POST /api/statistics/cities');
console.log('Ожидаемые параметры: { startDate?: string, endDate?: string }');
console.log('Формат даты: YYYY-MM-DD');