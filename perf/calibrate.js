import http from 'k6/http';
import { check, sleep } from 'k6';

/* global __ENV */

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:8080';
const ROUTE = __ENV.ROUTE || 'foods-search'; // 'foods-search' | 'user-meals'
const MAX_TARGET = Number(__ENV.MAX_TARGET || '10000');

const ALL_STAGES = [
  { duration: '10s', target: 10, name: 'step_10' },
  { duration: '10s', target: 10, name: 'step_10' },
  { duration: '10s', target: 100, name: 'step_100' },
  { duration: '10s', target: 100, name: 'step_100' },
  { duration: '10s', target: 1000, name: 'step_1000' },
  { duration: '10s', target: 1000, name: 'step_1000' },
  { duration: '10s', target: 10000, name: 'step_10000' },
  { duration: '10s', target: 10000, name: 'step_10000' },
  { duration: '10s', target: 0, name: 'cooldown' },
];

const stages = ALL_STAGES.filter((s) => s.target <= MAX_TARGET || s.target === 0);

export const options = {
  stages: stages.map(({ duration, target }) => ({ duration, target })),
  // Intentionally lenient so k6 keeps running past the breaking point for calibration
  thresholds: {
    http_req_failed: ['rate<0.50'],
  },
  // Helps avoid exhausting ephemeral ports during high-VU runs
  noConnectionReuse: false,
  userAgent: 'McFitness-k6-Calibrator/1.0',
};

function buildUrl() {
  if (ROUTE === 'user-meals') {
    return `${BASE_URL}/api/users/1/meals`;
  }
  return `${BASE_URL}/api/foods/search?query=oats`;
}

export default function () {
  const url = buildUrl();
  const res = http.get(url, {
    tags: { route: ROUTE },
    timeout: '5s',
  });

  check(res, {
    'status is 200': (r) => r.status === 200,
    'returns JSON array': (r) => {
      try {
        return Array.isArray(r.json());
      } catch (_) {
        return false;
      }
    },
  });

  sleep(0.05);
}