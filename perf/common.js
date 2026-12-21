import { check } from 'k6';

export const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:8080';

// Maps to R-75 (responsiveness) and R-77 (scalability/error budget)
export const baseThresholds = {
  http_req_duration: ['p(95)<500', 'p(99)<1500'],
  http_req_failed: ['rate<0.01'],
  checks: ['rate>0.99'],
};

export function assertJsonArrayResponse(res, routeLabel) {
  return check(res, {
    [`${routeLabel}: status is 200`]: (r) => r.status === 200,
    [`${routeLabel}: returns JSON array`]: (r) => {
      try {
        const body = r.json();
        return Array.isArray(body);
      } catch (_) {
        return false;
      }
    },
  });
}