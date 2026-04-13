import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  tags: {
    release_tag: 'new-remote',
    test_suite: 'petstore-regress-k6',
    run_date: '12-04'
  },
  scenarios: {
    petstore_load: {
      executor: 'ramping-vus',
      startVUs: 1,
      stages: [
        { duration: '5s', target: 5 },
        { duration: '10s', target: 5 },
        { duration: '5s', target: 0 },
      ],
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<1000'],
    checks: ['rate>0.95'],
  },
};

const BASE_URL = __ENV.PETSTORE_BASE_URL || 'https://petstore.swagger.io/v2';

export default function () {
  const availablePets = http.get(`${BASE_URL}/pet/findByStatus?status=available`, {
    tags: { name: 'list_available_pets' },
  });

  check(availablePets, {
    'list available pets: status is 200': (res) => res.status === 200,
    'list available pets: body is not empty': (res) => res.body && res.body.length > 2,
  });

  const inventory = http.get(`${BASE_URL}/store/inventory`, {
    tags: { name: 'store_inventory' },
  });

  check(inventory, {
    'store inventory: status is 200': (res) => res.status === 200,
  });

  sleep(1);
}
