import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * Vite config of the React app: the dev server, the build into `dist/` and its preview. The React
 * plugin compiles the JSX and, in the dev server only, adds Fast Refresh.
 */
export default defineConfig({
  plugins: [react()],
});
