// Copies the barcode decoder and QR generator into www/vendor so the app works offline.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'www', 'vendor');
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(root, 'node_modules/@zxing/library/umd/index.min.js'), path.join(out, 'zxing.min.js'));
fs.copyFileSync(path.join(root, 'node_modules/qrcode-generator/qrcode.js'), path.join(out, 'qrcode.js'));
fs.copyFileSync(path.join(root, 'node_modules/@supabase/supabase-js/dist/umd/supabase.js'), path.join(out, 'supabase.js'));
console.log('vendor files copied');
