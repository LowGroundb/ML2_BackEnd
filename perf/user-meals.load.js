import http from 'k6/http';
import { sleep } from 'k6';
import { BASE_URL, baseThresholds, assertJsonArrayResponse } from './common.js';

/* global __ENV */
const LOAD_VUS = Number(__ENV.LOAD_VUS || '200');

export const options = {
  stages: [
    { duration: '15s', target: LOAD_VUS },
    { duration: '30s', target: LOAD_VUS },
    { duration: '15s', target: 0 },
  ],
  thresholds: baseThresholds,
};

export default function () {
  const res = http.get(`${BASE_URL}/api/users/1/meals`, {
    timeout: '5s',
  });
  assertJsonArrayResponse(res, 'user-meals load');
  sleep(0.1);
}