import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Testing Library unmounts what a test rendered only when the test runner exposes a global
// afterEach, which Vitest does not by default: unmount it here, so that no test sees the screen of
// the one before.
afterEach(cleanup);
