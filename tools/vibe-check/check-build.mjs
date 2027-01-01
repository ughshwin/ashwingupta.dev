import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const buildDir = resolve(process.argv[2] ?? join(projectRoot, 'dist'));
const privateArtifact = /^(?:\.git|\.env(?:\..*)?)$/i;
const sourceMapFile = /\.(?:[cm]?js|css)\.map$/i;
const sourceMapDirective = /(?:\/\/[#@]|\/\*[#@])\s*sourceMappingURL\s*=/;
const inspectableFile = /\.(?:html?|[cm]?js|css|json|svg|txt|xml|webmanifest)$/i;
const secretName = /(?:^|_)(?:SECRET|TOKEN|PASSWORD|API_KEY|PRIVATE_KEY|ACCESS_KEY|DATABASE_URL)(?:_|$)/i;
const credentialSignatures = [
  /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/,
  /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/,
  /\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{50,})\b/,
  /\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{15,}\b/,
];

function configuredSecretValues() {
  // Read the same default mode as the Astro production build. A public prefix does
  // not exempt a value with a secret-like name from the output check.
  const env = loadEnv('production', projectRoot, '');
  const values = Object.entries(env)
    .filter(([name, value]) => secretName.test(name) && value.trim().length >= 12)
    .flatMap(([, value]) => [value, JSON.stringify(value).slice(1, -1)]);
  return [...new Set(values)];
}

function inspectDirectory(directory, secretValues, report) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = join(directory, entry.name);

    if (privateArtifact.test(entry.name)) {
      report(entryPath, 'private configuration or Git metadata');
    } else if (entry.isSymbolicLink()) {
      report(entryPath, 'symbolic link in public build output');
    } else if (entry.isDirectory()) {
      inspectDirectory(entryPath, secretValues, report);
    } else if (entry.isFile() && sourceMapFile.test(entry.name)) {
      report(entryPath, 'public source map');
    } else if (entry.isFile() && inspectableFile.test(entry.name)) {
      const content = readFileSync(entryPath, 'utf8');
      if (sourceMapDirective.test(content)) report(entryPath, 'public source map reference');
      if (credentialSignatures.some((signature) => signature.test(content))) {
        report(entryPath, 'credential signature');
      }
      if (secretValues.some((value) => content.includes(value))) {
        report(entryPath, 'configured secret value');
      }
    }
  }
}

if (!lstatSync(buildDir, { throwIfNoEntry: false })?.isDirectory() ||
    !lstatSync(join(buildDir, 'index.html'), { throwIfNoEntry: false })?.isFile()) {
  console.error('Vibe Check requires a generated site with a regular index.html. Run npm run build first.');
  process.exitCode = 1;
} else {
  const secretValues = configuredSecretValues();
  const findings = [];
  inspectDirectory(buildDir, secretValues, (file, rule) => {
    const name = relative(buildDir, file);
    const sensitiveName = secretValues.some((value) => name.includes(value)) ||
      credentialSignatures.some((signature) => signature.test(name));
    findings.push(`${JSON.stringify(sensitiveName ? '[redacted path]' : name)} — ${rule}`);
  });

  if (findings.length > 0) {
    console.error(`Vibe Check found ${findings.length} build exposure issue(s):\n${findings.sort().join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log('Vibe Check passed for the generated site.');
  }
}
