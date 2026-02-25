import * as turf from '@turf/turf';
import fs from 'fs';
import path from 'path';

// 1. Мапінг ставок (дані можна розширювати) [cite: 45-48]
// State rate в NY завжди 4% (0.04) [cite: 46]
const STATE_RATE = 0.04;

const COUNTY_RATES: Record<string, { local: number; special: number }> = {
  "New York": { local: 0.045, special: 0.00375 }, // Manhattan (MCTD zone)
  "Kings": { local: 0.045, special: 0.00375 },    // Brooklyn
  "Queens": { local: 0.045, special: 0.00375 },
  "Bronx": { local: 0.045, special: 0.00375 },
  "Richmond": { local: 0.045, special: 0.00375 }, // Staten Island
  "Erie": { local: 0.0475, special: 0 },          // Buffalo (No MCTD)
  "Albany": { local: 0.04, special: 0 },
  "Suffolk": { local: 0.0425, special: 0.00375 },
  "Nassau": { local: 0.0425, special: 0.00375 },
};

// Завантаження гео-даних один раз при старті
const geoDataPath = path.join(__dirname, '../data/ny_counties.json');
const countiesGeoJson = JSON.parse(fs.readFileSync(geoDataPath, 'utf8'));

export class TaxService {
  /**
   * Визначає податки на основі координат [cite: 19, 36]
   */
  static calculate(lat: number, lon: number, subtotal: number) {
    const point = turf.point([lon, lat]);
    let countyName = "Unknown";

    // Шукаємо назву округу через Turf [cite: 16, 19]
    for (const feature of countiesGeoJson.features) {
      if (turf.booleanPointInPolygon(point, feature)) {
        countyName = feature.properties.name; // Назва округу з GeoJSON
        break;
      }
    }

    // Отримуємо ставки для знайденого округу [cite: 42, 45-49]
    const rates = COUNTY_RATES[countyName] || { local: 0, special: 0 };
    
    const composite_tax_rate = STATE_RATE + rates.local + rates.special;
    const tax_amount = subtotal * composite_tax_rate;

    return {
      county_name: countyName,
      composite_tax_rate: parseFloat(composite_tax_rate.toFixed(5)), // напр. 0.08875 [cite: 42]
      tax_amount: parseFloat(tax_amount.toFixed(2)), // [cite: 43]
      total_amount: parseFloat((subtotal + tax_amount).toFixed(2)), // [cite: 44]
      breakdown: {
        state_rate: STATE_RATE, // [cite: 46]
        county_rate: rates.local, // [cite: 47]
        city_rate: 0, // [cite: 48]
        special_rates: rates.special // 
      }
    };
  }
}