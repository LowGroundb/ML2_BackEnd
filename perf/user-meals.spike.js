import http from 'k6/http';
import { sleep } from 'k6';
import { BASE_URL, baseThresholds, assertJsonArrayResponse } from './common.js';

export const options = {
  stages: [
    { duration: '10s', target: 5 },
    { duration: '10s', target: 40 },
    { duration: '20s', target: 40 },
    { duration: '10s', target: 5 },
    { duration: '10s', target: 0 },
  ],
  thresholds: baseThresholds,
};

export default function () {
  const res = http.get(`${BASE_URL}/api/users/1/meals`);
  assertJsonArrayResponse(res, 'user-meals spike');
  sleep(0.1);
}