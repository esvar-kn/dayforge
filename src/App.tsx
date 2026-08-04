/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TaskProvider } from './store/useTaskStore';
import { Dashboard } from './components/Dashboard';

export default function App() {
  return (
    <TaskProvider>
      <Dashboard />
    </TaskProvider>
  );
}
