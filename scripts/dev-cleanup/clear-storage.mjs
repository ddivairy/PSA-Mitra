import { createClient } from '@supabase/supabase-js';
import { stdin as input, stdout as output } from 'node:process';
import readline from 'node:readline/promises';

const APPROVED_BUCKETS = [
  { id: 'partner-documents', purpose: 'dokumen pengajuan dan dokumen mitra' },
  { id: 'program-reports', purpose: 'laporan program' },
  { id: 'program-media', purpose: 'media program' },
  { id: 'banners', purpose: 'banner' },
];
const PAGE_SIZE = 100;
const DELETE_BATCH_SIZE = 100;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const unknown = args.filter((arg) => arg !== '--yes');

  if (unknown.length > 0) {
    fail(`Argumen tidak dikenal: ${unknown.join(', ')}. Gunakan hanya --yes.`);
  }

  return { deleteFiles: args.includes('--yes') };
}

function readConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    fail('NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi.');
  }

  let host;

  try {
    host = new URL(url).host;
  } catch {
    fail('NEXT_PUBLIC_SUPABASE_URL tidak valid.');
  }

  return { url, key, host };
}

async function confirmHost(host) {
  const rl = readline.createInterface({ input, output });

  try {
    console.log(`Host project: ${host}`);
    const answer = (await rl.question('Ketik ulang host untuk konfirmasi: ')).trim();

    if (answer !== host) {
      fail('Konfirmasi host tidak cocok. Tidak ada perubahan dilakukan.');
    }
  } finally {
    rl.close();
  }
}

async function listExistingBuckets(storage) {
  const { data, error } = await storage.listBuckets();

  if (error) {
    fail('Gagal membaca daftar bucket.');
  }

  return data ?? [];
}

async function listFiles(storage, bucketId) {
  const files = [];
  const visitedPrefixes = new Set();

  async function walk(prefix) {
    if (visitedPrefixes.has(prefix)) {
      return;
    }

    visitedPrefixes.add(prefix);
    let offset = 0;

    while (true) {
      const { data, error } = await storage.from(bucketId).list(prefix, {
        limit: PAGE_SIZE,
        offset,
      });

      if (error) {
        throw new Error('list_failed');
      }

      const entries = data ?? [];

      for (const entry of entries) {
        if (!entry?.name) {
          continue;
        }

        const path = `${prefix}${entry.name}`;

        if (entry.id === null || entry.id === undefined) {
          await walk(`${path}/`);
        } else {
          files.push(path);
        }
      }

      if (entries.length < PAGE_SIZE) {
        break;
      }

      offset += PAGE_SIZE;
    }
  }

  await walk('');
  return files;
}

async function deleteBucketFiles(storage, bucketId, files) {
  for (let index = 0; index < files.length; index += DELETE_BATCH_SIZE) {
    const batch = files.slice(index, index + DELETE_BATCH_SIZE);
    const { error } = await storage.from(bucketId).remove(batch);

    if (error) {
      console.error(`Gagal menghapus batch di bucket ${bucketId}.`);
      return false;
    }

    const deleted = Math.min(index + batch.length, files.length);
    console.log(`  ${bucketId}: dihapus ${deleted}/${files.length} berkas`);
  }

  return true;
}

const { deleteFiles } = parseArgs();
const { url, key, host } = readConfig();

await confirmHost(host);

const storage = createClient(url, key, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
}).storage;

const existingBuckets = await listExistingBuckets(storage);
const existingIds = new Set(existingBuckets.map((bucket) => bucket.id));
const approvedIds = new Set(APPROVED_BUCKETS.map((bucket) => bucket.id));
const otherBuckets = existingBuckets
  .filter((bucket) => !approvedIds.has(bucket.id))
  .map((bucket) => bucket.id)
  .sort();

console.log(`Mode: ${deleteFiles ? 'HAPUS' : 'DRY RUN'}`);
console.log('Bucket yang disetujui:');

for (const bucket of APPROVED_BUCKETS) {
  console.log(`- ${bucket.id}: ${existingIds.has(bucket.id) ? 'ada' : 'tidak ditemukan'} (${bucket.purpose})`);
}

console.log(
  `Bucket lain yang ditemukan dan tidak disentuh: ${
    otherBuckets.length > 0 ? otherBuckets.join(', ') : 'tidak ada'
  }`,
);

let hadError = false;

for (const bucket of APPROVED_BUCKETS) {
  if (!existingIds.has(bucket.id)) {
    continue;
  }

  let files;

  try {
    files = await listFiles(storage, bucket.id);
  } catch {
    console.error(`Gagal membaca bucket ${bucket.id}.`);
    hadError = true;
    continue;
  }

  console.log(`- ${bucket.id}: ${files.length} berkas (termasuk subfolder)`);

  if (!deleteFiles || files.length === 0) {
    continue;
  }

  const deleted = await deleteBucketFiles(storage, bucket.id, files);

  if (!deleted) {
    hadError = true;
  }
}

if (deleteFiles) {
  console.log('Sisa berkas per bucket:');

  for (const bucket of APPROVED_BUCKETS) {
    if (!existingIds.has(bucket.id)) {
      console.log(`- ${bucket.id}: bucket tidak ditemukan`);
      continue;
    }

    try {
      const remaining = await listFiles(storage, bucket.id);
      console.log(`- ${bucket.id}: ${remaining.length} berkas`);

      if (remaining.length > 0) {
        hadError = true;
      }
    } catch {
      console.error(`- ${bucket.id}: gagal dibaca`);
      hadError = true;
    }
  }
} else {
  console.log('Dry-run selesai. Tidak ada berkas yang dihapus.');
}

if (hadError) {
  console.error('Selesai dengan kesalahan. Periksa output di atas.');
  process.exitCode = 1;
} else {
  console.log('Selesai.');
}
