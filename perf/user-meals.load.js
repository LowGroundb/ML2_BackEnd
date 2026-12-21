import http from 'k6/http';
import { sleep } from 'k6';
import { BASE_URL, baseThresholds, assertJsonArrayResponse } from './common.js';

export const options = {
  stages: [
    { duration: '15s', target: 10 },
    { duration: '30s', target: 10 },
    { duration: '15s', target: 0 },
  ],
  thresholds: baseThresholds,
};

export default function () {
  const res = http.get(`${BASE_URL}/api/users/1/meals`);
  assertJsonArrayResponse(res, 'user-meals load');
  sleep(0.2);
}