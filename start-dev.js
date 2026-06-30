const { spawn } = require('child_process');
const path = require('path');

function runProcess(name, command, args, cwd) {
  const child = spawn(command, args, { 
    cwd, 
    shell: true,
    stdio: ['inherit', 'pipe', 'pipe'] 
  });

  child.stdout.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      console.log(`[${name}] ${line}`);
    });
  });

  child.stderr.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      console.error(`[${name} ERROR] ${line}`);
    });
  });

  child.on('close', (code) => {
    console.log(`[${name}] Exited with code ${code}`);
    process.exit(code || 0);
  });

  return child;
}

const backendDir = path.join(__dirname, 'backend');
const frontendDir = path.join(__dirname, 'frontend');

console.log('Starting FinanceGuard AI Development Servers...');

// Start Express Backend
const backendProcess = runProcess('Backend', 'npm.cmd', ['run', 'dev'], backendDir);

// Start Vite Frontend
const frontendProcess = runProcess('Frontend', 'npm.cmd', ['run', 'dev'], frontendDir);

// Handle clean shutdown
process.on('SIGINT', () => {
  console.log('\nStopping development servers...');
  backendProcess.kill();
  frontendProcess.kill();
  process.exit(0);
});
