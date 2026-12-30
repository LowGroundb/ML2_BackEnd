import { check } from 'k6';

/* global __ENV */
export const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:8080';

// Maps to R-75 (responsiveness) and R-77 (scalability / error budget)
// Tightened from 500/1500ms after calibration (~85ms p95 at 1,000 VUs)
export const baseThresholds = {
  http_req_duration: ['p(95)<150', 'p(99)<1000'],
  http_req_failed: ['rate<0.01'],
  checks: ['rate>0.99'],
};

export function assertJsonArrayResponse(res, routeLabel) {
  return check(res, {
    [`${routeLabel}: status is 200`]: (r) => r.status === 200,
    [`${routeLabel}: returns JSON array`]: (r) => {
      try {
        return Array.isArray(r.json());
      } catch (_) {
        return false;
      }
    },
  });
}