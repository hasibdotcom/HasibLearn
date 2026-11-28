/**
 * HasibLearn - Port Configuration & Multi-Environment Deployment Safety Test Suite
 * Tests port resolution across:
 * 1. Render Production
 * 2. Cloud Run Standalone
 * 3. Local Development
 * 4. AI Studio Preview (Nginx Reverse Proxy)
 * 5. CLI Arguments
 * 6. Live Reverse Proxy HTTP Verification (port 3000 & port 8080)
 */

const http = require('http');

let totalTests = 0;
let passedTests = 0;

function assert(condition, name, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] Test ${totalTests}: ${name}`);
  } else {
    console.error(`  [FAIL] Test ${totalTests}: ${name}`);
    if (details) console.error(`         Details: ${details}`);
  }
}

// Function to resolve port based on identical algorithm in server.ts
function resolveServerPort(customEnv = process.env, customArgv = process.argv) {
  const portArgIdx = customArgv.indexOf('--port');
  if (portArgIdx !== -1 && customArgv[portArgIdx + 1]) {
    const cliPort = Number(customArgv[portArgIdx + 1]);
    if (!isNaN(cliPort) && cliPort > 0) {
      return { port: cliPort, reason: `CLI argument --port ${cliPort}` };
    }
  }

  const envPort = customEnv.PORT ? Number(customEnv.PORT) : NaN;
  const nginxPort = customEnv.NGINX_PORT ? Number(customEnv.NGINX_PORT) : NaN;
  const defaultAppPort = customEnv.DEFAULT_APP_PORT ? Number(customEnv.DEFAULT_APP_PORT) : 3000;

  if (!isNaN(nginxPort) && !isNaN(envPort) && envPort === nginxPort) {
    return {
      port: defaultAppPort,
      reason: `Reverse proxy detected on port ${nginxPort}; binding upstream Express to DEFAULT_APP_PORT (${defaultAppPort})`,
    };
  }

  if (!isNaN(envPort) && envPort > 0) {
    return {
      port: envPort,
      reason: `Platform environment PORT (${envPort})`,
    };
  }

  return {
    port: 3000,
    reason: 'Local development fallback (3000)',
  };
}

function httpGet(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    }).on('error', reject);
  });
}

async function run() {
  console.log('\n=============================================================');
  console.log(' HASIBLEARN - PORT & DEPLOYMENT SAFETY TEST SUITE');
  console.log('=============================================================\n');

  // --- 1. Environment Matrix Tests ---
  console.log('--- 1. Port Resolution Matrix Across Environments ---');

  // Case A: Render Production Hosting
  const renderEnv = { RENDER: 'true', PORT: '10000', NODE_ENV: 'production' };
  const renderRes = resolveServerPort(renderEnv, []);
  assert(
    renderRes.port === 10000 && renderRes.reason.includes('Platform environment PORT (10000)'),
    'Render Production: process.env.PORT (10000) takes precedence over 3000',
    JSON.stringify(renderRes)
  );

  // Case B: Cloud Run Standalone Production Container
  const cloudRunEnv = { PORT: '8080', NODE_ENV: 'production' }; // No NGINX_PORT
  const cloudRunRes = resolveServerPort(cloudRunEnv, []);
  assert(
    cloudRunRes.port === 8080 && cloudRunRes.reason.includes('Platform environment PORT (8080)'),
    'Cloud Run Standalone: process.env.PORT (8080) takes precedence when no container Nginx is present',
    JSON.stringify(cloudRunRes)
  );

  // Case C: Local Development with default (no PORT in env)
  const localDefaultEnv = { NODE_ENV: 'development' };
  const localDefaultRes = resolveServerPort(localDefaultEnv, []);
  assert(
    localDefaultRes.port === 3000 && localDefaultRes.reason.includes('Local development fallback'),
    'Local Development: defaults safely to 3000 when PORT is not provided',
    JSON.stringify(localDefaultRes)
  );

  // Case D: Local Development with custom PORT (e.g. PORT=5050)
  const localCustomEnv = { PORT: '5050', NODE_ENV: 'development' };
  const localCustomRes = resolveServerPort(localCustomEnv, []);
  assert(
    localCustomRes.port === 5050 && localCustomRes.reason.includes('Platform environment PORT (5050)'),
    'Local Development: respects developer-specified custom PORT (5050)',
    JSON.stringify(localCustomRes)
  );

  // Case E: CLI flag has absolute precedence
  const cliRes = resolveServerPort({ PORT: '7000' }, ['node', 'server.ts', '--port', '4200']);
  assert(
    cliRes.port === 4200 && cliRes.reason.includes('CLI argument --port 4200'),
    'CLI flag --port 4200 takes absolute priority over environment variables',
    JSON.stringify(cliRes)
  );

  // Case F: AI Studio Preview Container (Nginx on 8080, Express on 3000)
  const aiStudioEnv = { PORT: '8080', NGINX_PORT: '8080', DEFAULT_APP_PORT: '3000', NODE_ENV: 'development' };
  const aiStudioRes = resolveServerPort(aiStudioEnv, []);
  assert(
    aiStudioRes.port === 3000 && aiStudioRes.reason.includes('Reverse proxy detected on port 8080'),
    'AI Studio Container: Avoids EADDRINUSE conflict with Nginx (8080) and binds to DEFAULT_APP_PORT (3000)',
    JSON.stringify(aiStudioRes)
  );

  // --- 2. Live HTTP Verification Tests ---
  console.log('\n--- 2. Live HTTP & Reverse Proxy Health Tests ---');

  // Direct Express Health Check on port 3000
  try {
    const directRes = await httpGet('http://127.0.0.1:3000/api/health');
    assert(
      directRes.status === 200 && directRes.body.status === 'ok' && directRes.body.appName === 'HasibLearn',
      'Direct Express on port 3000 returns HTTP 200 OK with appName HasibLearn',
      JSON.stringify(directRes)
    );
  } catch (err) {
    assert(false, 'Direct Express port 3000 check failed', err.message);
  }

  // Reverse Proxy Nginx Health Check on port 8080
  try {
    const proxyRes = await httpGet('http://127.0.0.1:8080/api/health');
    assert(
      proxyRes.status === 200 && proxyRes.body.status === 'ok' && proxyRes.body.appName === 'HasibLearn',
      'Nginx Reverse Proxy on port 8080 successfully forwards requests to Express and returns HTTP 200 OK',
      JSON.stringify(proxyRes)
    );
  } catch (err) {
    assert(false, 'Nginx reverse proxy port 8080 check failed', err.message);
  }

  console.log('\n=============================================================');
  console.log(` RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${((passedTests/totalTests)*100).toFixed(0)}%)`);
  console.log('=============================================================\n');

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
