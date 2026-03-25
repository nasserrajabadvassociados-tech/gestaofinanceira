import { execSync } from 'child_process';

/**
 * Robust script to kill processes on a specific port (default 3000)
 * Works primarily on Windows as per the user's environment.
 */
const port = process.env.PORT || 3000;

console.log(`Checking port ${port}...`);

try {
  // Find PIDs for the port
  const stdout = execSync(`netstat -ano | findstr :${port} | findstr LISTENING`).toString();
  const lines = stdout.trim().split('\n');
  
  const pids = new Set();
  lines.forEach(line => {
    const parts = line.trim().split(/\s+/);
    const pid = parts[parts.length - 1];
    if (pid && !isNaN(pid) && pid !== '0') {
      pids.add(pid);
    }
  });

  if (pids.size === 0) {
    console.log(`Port ${port} is already clear.`);
  } else {
    for (const pid of pids) {
      console.log(`Stopping process ${pid} on port ${port}...`);
      try {
        execSync(`taskkill /F /PID ${pid}`);
        console.log(`Process ${pid} terminated.`);
      } catch (e) {
        // May already be terminated by another line
      }
    }
    console.log(`Port ${port} is now free.`);
  }
} catch (e) {
  // netstat returns exit code 1 if no matches found
  console.log(`Port ${port} is already clear.`);
}
