import fs from 'fs';
import csv from 'csv-parser';
import { TaxService } from './TaxService';

export const processCSV = async (filePath: string) => {
  return new Promise((resolve, reject) => {
    const results: any[] = [];

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => {
        // 1. Отримуємо дані з рядка CSV
        const lat = parseFloat(data.latitude);
        const lon = parseFloat(data.longitude);
        const subtotal = parseFloat(data.subtotal);

        // 2. Рахуємо податки через TaxService
        const calculatedTax = TaxService.calculate(lat, lon, subtotal);

        // 3. Формуємо об'єкт замовлення [cite: 41-49]
        results.push({
          id: data.id,
          ...calculatedTax,
          timestamp: data.timestamp
        });
      })
      .on('end', () => {
        console.log('Імпорт завершено!');
        resolve(results);
      })
      .on('error', (error) => reject(error));
  });
};