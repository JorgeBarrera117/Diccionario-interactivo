const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

exports.default = async function sign(configuration) {
  const filePath = configuration.path;
  const scriptPath = path.join(__dirname, 'sign-win-exe.ps1');
  const cfgPath = path.join(__dirname, '..', 'signing', 'windows-signing.json');

  if (!filePath || !fs.existsSync(filePath)) return;
  if (!fs.existsSync(cfgPath)) {
    console.warn('  • skipping Windows signing (signing/windows-signing.json not found)');
    return;
  }

  // Only sign PE binaries (.exe / .dll)
  const ext = path.extname(filePath).toLowerCase();
  if (ext !== '.exe' && ext !== '.dll') return;

  console.log(`  • Authenticode signing  file=${path.basename(filePath)}`);
  execFileSync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-Files', filePath],
    { stdio: 'inherit' }
  );
};
