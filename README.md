# Log Analyzer

Analyze log files with filtering and statistics.

## Setup

```bash
npm install
```

## Usage

```bash
# View last 50 lines
logan view app.log

# Follow log
logan view app.log -f

# Filter by level
logan view app.log -l ERROR

# Statistics
logan stats app.log

# Search pattern
logan search app.log "timeout" -i

# Tail
logan tail app.log -n 20
```

## License

MIT
