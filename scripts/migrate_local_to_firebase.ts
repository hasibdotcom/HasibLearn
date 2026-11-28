/**
 * HasibLearn — Non-Destructive Local Data -> Firebase Cloud Migration Utility
 *
 * Migrates existing local files (./data/uploads/* -> Firebase Storage Bucket)
 * and local JSON stores (./data/*.json -> Firestore collections) idempotently.
 * NEVER deletes or alters local files on disk.
 *
 * Usage:
 *   npx tsx scripts/migrate_local_to_firebase.ts --dry-run
 *   npx tsx scripts/migrate_local_to_firebase.ts --execute
 *   npx tsx scripts/migrate_local_to_firebase.ts --execute --force
 */

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { initializeApp as initAdminApp, cert as adminCert, getApps as getAdminApps, App as AdminApp } from 'firebase-admin/app';
import { getFirestore as getAdminFirestoreSdk, Firestore as AdminFirestore } from 'firebase-admin/firestore';
import { createFirebasePersistenceAdapter } from '../server/firebasePersistence';

const args = new Set(process.argv.slice(2));
const isExecute = args.has('--execute');
const isDryRun = args.has('--dry-run') || !isExecute;
const forceOverwrite = args.has('--force');

const DATA_DIR =
  process.env.PERSISTENT_DATA_PATH ||
  process.env.RENDER_DISK_PATH ||
  process.env.DATA_DIR ||
  path.join(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function resolveServiceAccount(): any | null {
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_KEY || process.env.FIREBASE_SERVICE_ACCOUNT || '').trim();
  if (raw) {
    try {
      const cleaned = raw.replace(/^['"]|['"]$/g, '');
      const parsed = JSON.parse(cleaned);
      if (parsed && parsed.private_key && typeof parsed.private_key === 'string') {
        parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
      }
      return parsed;
    } catch {}
  }
  if (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    return {
      type: 'service_account',
      project_id: process.env.VITE_FIREBASE_PROJECT_ID || 'hasib-learn',
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    };
  }
  return null;
}

let cachedApp: AdminApp | null = null;
let cachedFs: AdminFirestore | null = null;

function getAdminApp(): AdminApp | null {
  if (cachedApp) return cachedApp;
  const existing = getAdminApps();
  if (existing.length > 0) {
    cachedApp = existing[0];
    return cachedApp;
  }
  const bucket = (
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'hasib-learn.firebasestorage.app'
  ).replace(/^gs:\/\//, '').replace(/^["']|["']$/g, '').trim();

  const sa = resolveServiceAccount();
  const projectId = (sa && (sa.project_id || sa.projectId)) || process.env.VITE_FIREBASE_PROJECT_ID || 'hasib-learn';
  if (sa) {
    cachedApp = initAdminApp({
      credential: adminCert(sa),
      projectId,
      storageBucket: bucket,
    });
    return cachedApp;
  }
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
    cachedApp = initAdminApp({ projectId, storageBucket: bucket });
    return cachedApp;
  }
  return null;
}

function getAdminFirestore(): AdminFirestore | null {
  if (cachedFs) return cachedFs;
  const app = getAdminApp();
  if (!app) return null;
  cachedFs = getAdminFirestoreSdk(app);
  return cachedFs;
}

function printLocalInventory() {
  const jsonFiles = [
    'cms_page_configs.json',
    'cms_dynamic_formats.json',
    'universal_formats.json',
    'flashcards.json',
    'home_tab_items.json',
    'notes_pdf.json',
    'content_tombstones.json',
    'app_notices.json',
    'app_version_config.json',
    'live_revision.json',
    'live_events.json',
    'users.json',
  ];

  console.log('\n--- Local Data Inventory (Non-Destructive Scan) ---');
  const uploadCount = fs.existsSync(UPLOADS_DIR)
    ? fs.readdirSync(UPLOADS_DIR).filter((f) => !f.startsWith('.')).length
    : 0;
  console.log(`  Uploads binary files (${UPLOADS_DIR}): ${uploadCount}`);

  for (const jf of jsonFiles) {
    const p = path.join(DATA_DIR, jf);
    if (!fs.existsSync(p)) {
      console.log(`  ${jf}: (not present)`);
      continue;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      const count = Array.isArray(parsed)
        ? `${parsed.length} items`
        : typeof parsed === 'object' && parsed
          ? `${Object.keys(parsed).length} keys`
          : 'scalar';
      console.log(`  ${jf}: ${count}`);
    } catch {
      console.log(`  ${jf}: (unreadable JSON)`);
    }
  }
}

async function main() {
  console.log('===============================================================');
  console.log(' HASIBLEARN — NON-DESTRUCTIVE LOCAL TO FIREBASE MIGRATION');
  console.log('===============================================================');
  console.log(`Mode          : ${isDryRun ? 'DRY RUN (No remote writes)' : 'EXECUTE MIGRATION'}`);
  console.log(`Force Overwrite: ${forceOverwrite ? 'YES' : 'NO (Idempotent skip existing)'}`);
  console.log(`DATA_DIR      : ${DATA_DIR}`);
  console.log(`UPLOADS_DIR   : ${UPLOADS_DIR}`);

  printLocalInventory();

  const adapter = createFirebasePersistenceAdapter({
    getAdminApp,
    getAdminFirestore,
    dataDir: DATA_DIR,
    uploadsDir: UPLOADS_DIR,
    atomicWriteFileSync: (fp, d) => fs.writeFileSync(fp, d, 'utf8'),
  });

  if (!adapter.isCloudEnabled()) {
    console.warn('\n[Notice] FIREBASE_SERVICE_ACCOUNT_KEY is not configured in environment.');
    console.warn('         Set FIREBASE_SERVICE_ACCOUNT_KEY and run:');
    console.warn('         npx tsx scripts/migrate_local_to_firebase.ts --execute');
    process.exit(isExecute ? 1 : 0);
  }

  const report = await adapter.migrateLocalDataToFirebase({
    dryRun: isDryRun,
    forceOverwrite,
  });

  console.log('\n--- Migration Report ---');
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.success ? 0 : 1);
}

main().catch((err) => {
  console.error('Migration error:', err);
  process.exit(1);
});
