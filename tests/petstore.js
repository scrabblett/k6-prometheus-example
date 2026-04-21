import http from 'k6/http';
import { check } from 'k6';

const defaultRunDate = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${month}.${day}`;
};

const releaseTag = __ENV.RELEASE_TAG || 'distributed-launch';
const testSuite = __ENV.TEST_SUITE || 'petstore-regress-k6';
const runDate = __ENV.RUN_DATE || defaultRunDate();
const nodeId = __ENV.NODE_ID || 'node-1';

export const options = {
  tags: {
    release_tag: releaseTag,
    test_suite: testSuite,
    run_date: runDate,
    node_id: nodeId,
  },
  scenarios: {
    petstore_load: {
      executor: 'constant-arrival-rate',
      rate: 10,
      timeUnit: '1s',
      duration: '10s',
      preAllocatedVUs: 20,
      maxVUs: 100,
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
}
