import { defineConfig } from 'wxt';

const apiBaseUrl = process.env.VITE_API_BASE_URL ?? 'http://localhost:8787';
const apiHostPermission = `${new URL(apiBaseUrl).origin}/*`;

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  srcDir: 'src',
  manifest: {
    name: 'Agent QA',
    description: 'Capture browser QA notes for coding agents.',
    version: '0.1.0',
    permissions: ['activeTab', 'storage', 'scripting', 'sidePanel', 'tabs'],
    host_permissions: Array.from(new Set(['http://localhost/*', 'http://127.0.0.1/*', apiHostPermission])),
    action: {
      default_title: 'Agent QA',
    },
    key: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA1VNTmqA5kJriUJbvF8CmkI7wWOv8Dykg8RBkaIC7fr+rYPlrZ/P05zuSzSCXe8utrJ5Z5IG1qbqjLOHq/rUZO1A2L/0hj4P2f3F16+PjQ5K1IdOekmzbPk5/Cmm5dL0aziM7ez3a4qofQ3EnlLMocAFv6pn8fl+uBDasC6OrcoyaPse+xcgXa+k5YnusDRVtswWZXtF6mcSiUHyoAxd6ZBTLEmiZxj2ZBfrxc28dgerduQ+oJ5ogdmWjX3NuR/IUvz5PZxT2HVi4y8H2I5k7Fz1jr3B8tdyu/a7mPnpmaRd/mQAyFH002UJem8rSJZZstGzOxE7QzKSBlyLZAu5d3QIDAQAB',
  },
});
