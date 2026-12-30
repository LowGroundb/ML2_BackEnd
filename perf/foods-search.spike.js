import http from 'k6/http';
import { sleep } from 'k6';
import { BASE_URL, baseThresholds, assertJsonArrayResponse } from './common.js';

// ~80% of the calibrated 1,000 VU breaking point
/* global __ENV */
const SPIKE_VUS = Number(__ENV.SPIKE_VUS || '800');
const BASE_VUS = Math.max(10, Math.floor(SPIKE_VUS * 0.1));

export const options = {
  stages: [
    { duration: '10s', target: BASE_VUS },
    { duration: '10s', target: SPIKE_VUS },
    { duration: '20s', target: SPIKE_VUS },
    { duration: '10s', target: BASE_VUS },
    { duration: '10s', target: 0 },
  ],
  thresholds: baseThresholds,
};

export default function () {
  const res = http.get(`${BASE_URL}/api/foods/search?query=oats`, {
    timeout: '5s',
  });
  assertJsonArrayResponse(res, 'foods-search spike');
  sleep(0.1);
}