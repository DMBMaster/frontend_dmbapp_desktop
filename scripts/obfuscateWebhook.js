const url = process.argv[2];

if (!url) {
  console.log('❌ Harap masukkan URL Webhook Discord.');
  console.log('Gunakan perintah: node scripts/obfuscateWebhook.js "https://discord.com/api/webhooks/..."');
  process.exit(1);
}

// Ubah URL menjadi Base64
const base64Str = Buffer.from(url).toString('base64');

// Pecah menjadi potongan-potongan dengan panjang 32 karakter
const chunkSize = 32;
const chunks = [];
for (let i = 0; i < base64Str.length; i += chunkSize) {
  chunks.push(`    '${base64Str.slice(i, i + chunkSize)}',`);
}

console.log('\n✅ Sukses! Ganti isi array di dalam file config.js Anda menjadi seperti ini:\n');
console.log('  [');
console.log(chunks.join('\n'));
console.log('  ].join(\'\')\n');
