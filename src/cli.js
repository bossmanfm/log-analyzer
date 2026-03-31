const { Command } = require('commander');
const chalk = require('chalk');
const fs = require('fs');
const readline = require('readline');

const program = new Command();

function formatBytes(bytes) {
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) {
    bytes /= 1024;
    i++;
  }
  return `${bytes.toFixed(2)} ${units[i]}`;
}

program
  .name('logan')
  .description('Log file analyzer')
  .version('1.0.0');

program
  .command('view <file>')
  .description('View log file with optional filtering')
  .option('-n, --lines <n>', 'Number of lines from end', '50')
  .option('-f, --follow', 'Follow file for new lines')
  .option('-l, --level <level>', 'Filter by level (ERROR/WARN/INFO)')
  .action(async (file, options) => {
    if (!fs.existsSync(file)) {
      console.log(chalk.red(`❌ File not found: ${file}`));
      return;
    }

    const lines = fs.readFileSync(file, 'utf8').split('\n');
    const start = Math.max(0, lines.length - parseInt(options.lines));
    let filtered = lines.slice(start);

    if (options.level) {
      const regex = new RegExp(options.level, 'i');
      filtered = filtered.filter(line => regex.test(line));
    }

    filtered.forEach(line => {
      if (line.includes('ERROR')) console.log(chalk.red(line));
      else if (line.includes('WARN')) console.log(chalk.yellow(line));
      else console.log(line);
    });

    if (options.follow) {
      console.log(chalk.gray('\n👀 Following... (Ctrl+C to stop)\n'));
      let lastSize = fs.statSync(file).size;
      
      setInterval(() => {
        const stats = fs.statSync(file);
        if (stats.size > lastSize) {
          const fd = fs.openSync(file, 'r');
          const buffer = Buffer.alloc(stats.size - lastSize);
          fs.readSync(fd, buffer, 0, buffer.length, lastSize);
          fs.closeSync(fd);
          
          const newLines = buffer.toString().split('\n');
          newLines.forEach(line => {
            if (options.level && !line.includes(options.level)) return;
            if (line.includes('ERROR')) console.log(chalk.red(line));
            else if (line.includes('WARN')) console.log(chalk.yellow(line));
            else console.log(line);
          });
          
          lastSize = stats.size;
        }
      }, 1000);
    }
  });

program
  .command('stats <file>')
  .description('Show log statistics')
  .action(async (file) => {
    if (!fs.existsSync(file)) {
      console.log(chalk.red(`❌ File not found: ${file}`));
      return;
    }

    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    const stats = fs.statSync(file);

    let errors = 0, warns = 0, infos = 0;
    const ips = new Set();
    const urls = new Set();

    lines.forEach(line => {
      if (line.includes('ERROR')) errors++;
      if (line.includes('WARN')) warns++;
      if (line.includes('INFO')) infos++;
      
      const ipMatch = line.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g);
      if (ipMatch) ipMatch.forEach(ip => ips.add(ip));
      
      const urlMatch = line.match(/https?:\/\/[^\s]+/g);
      if (urlMatch) urlMatch.forEach(url => urls.add(url));
    });

    console.log(chalk.cyan('\n📊 Log Statistics:\n'));
    console.log(`File: ${file}`);
    console.log(`Size: ${formatBytes(stats.size)}`);
    console.log(`Lines: ${lines.length}`);
    console.log(chalk.red(`Errors: ${errors}`));
    console.log(chalk.yellow(`Warnings: ${warns}`));
    console.log(chalk.blue(`Info: ${infos}`));
    console.log(`Unique IPs: ${ips.size}`);
    console.log(`Unique URLs: ${urls.size}`);
    console.log();
  });

program
  .command('search <file> <pattern>')
  .description('Search for pattern in log')
  .option('-i, --ignore-case', 'Case insensitive')
  .option('-n, --lines <n>', 'Context lines', '2')
  .action(async (file, pattern, options) => {
    if (!fs.existsSync(file)) {
      console.log(chalk.red(`❌ File not found: ${file}`));
      return;
    }

    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    const regex = new RegExp(pattern, options.ignoreCase ? 'gi' : 'g');
    const context = parseInt(options.lines);

    lines.forEach((line, index) => {
      if (regex.test(line)) {
        console.log(chalk.cyan(`\nLine ${index + 1}:`));
        for (let i = Math.max(0, index - context); i <= Math.min(lines.length - 1, index + context); i++) {
          const prefix = i === index ? '>' : ' ';
          console.log(`${prefix} ${i + 1}: ${lines[i]}`);
        }
      }
    });
  });

program
  .command('tail <file>')
  .description('Show last N lines continuously')
  .option('-n, --number <n>', 'Number of lines', '10')
  .action(async (file, options) => {
    if (!fs.existsSync(file)) {
      console.log(chalk.red(`❌ File not found: ${file}`));
      return;
    }

    const lines = fs.readFileSync(file, 'utf8').split('\n');
    const n = parseInt(options.number);
    
    lines.slice(-n).forEach(line => {
      console.log(line);
    });
  });

program.parse();
