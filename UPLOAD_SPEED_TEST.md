# Upload Speed Test - Cloudflare Wrangler Setup

This setup allows you to measure the upload speed to a Cloudflare Worker endpoint.

## Overview

The Cloudflare Worker receives POST requests with data and measures:
- Upload size (bytes, KB, MB)
- Upload duration (milliseconds, seconds)
- Upload speed (bytes/sec, Kbps, Mbps, MB/s)

## Prerequisites

1. [Cloudflare account](https://dash.cloudflare.com/sign-up)
2. [Node.js](https://nodejs.org/) installed (version 16.13.0 or later recommended)
3. [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)

## Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Login to Cloudflare

```bash
npx wrangler login
```

This will open a browser window to authenticate with your Cloudflare account.

## Development

### Run Locally

Test the worker locally before deploying:

```bash
npm run wrangler:dev
```

The worker will be available at `http://localhost:8787`

## Deployment

### Deploy to Staging

```bash
npm run wrangler:deploy:staging
```

### Deploy to Production

```bash
npm run wrangler:deploy:production
```

### Quick Deploy (Default)

```bash
npm run wrangler:deploy
```

After deployment, Wrangler will provide a URL like:
`https://upload-speed-test.<your-subdomain>.workers.dev`

## API Endpoints

### GET /
Returns API information and available endpoints.

```bash
curl https://your-worker.workers.dev/
```

### GET /ping
Health check endpoint that returns current timestamp.

```bash
curl https://your-worker.workers.dev/ping
```

### POST /upload
Upload data to measure speed. Send any binary data in the request body.

```bash
# Upload 10MB of random data
dd if=/dev/urandom bs=1M count=10 | curl -X POST \
  -H "Content-Type: application/octet-stream" \
  --data-binary @- \
  https://your-worker.workers.dev/upload
```

## Testing Upload Speed

### Using curl

**Small test (1 MB):**
```bash
dd if=/dev/zero bs=1M count=1 | curl -X POST \
  -H "Content-Type: application/octet-stream" \
  --data-binary @- \
  https://your-worker.workers.dev/upload
```

**Medium test (10 MB):**
```bash
dd if=/dev/zero bs=1M count=10 | curl -X POST \
  -H "Content-Type: application/octet-stream" \
  --data-binary @- \
  https://your-worker.workers.dev/upload
```

**Large test (100 MB):**
```bash
dd if=/dev/zero bs=1M count=100 | curl -X POST \
  -H "Content-Type: application/octet-stream" \
  --data-binary @- \
  https://your-worker.workers.dev/upload
```

### Using the test script

A Node.js test script is provided for easier testing:

```bash
node test-upload.js https://your-worker.workers.dev/upload 10
```

Arguments:
- First argument: Worker URL (default: http://localhost:8787/upload)
- Second argument: Size in MB to upload (default: 10)

Examples:
```bash
# Test with 1 MB
node test-upload.js https://your-worker.workers.dev/upload 1

# Test with 50 MB
node test-upload.js https://your-worker.workers.dev/upload 50

# Test locally with 10 MB (default)
node test-upload.js http://localhost:8787/upload
```

### Sample Response

```json
{
  "success": true,
  "upload": {
    "sizeBytes": 10485760,
    "sizeKB": "10240.00",
    "sizeMB": "10.00"
  },
  "duration": {
    "milliseconds": 1250,
    "seconds": "1.250"
  },
  "speed": {
    "bytesPerSecond": 8388608,
    "kilobitsPerSecond": "65536.00",
    "megabitsPerSecond": "64.00",
    "megabytesPerSecond": "8.00"
  },
  "timestamp": "2025-11-14T12:34:56.789Z"
}
```

## Configuration

Edit `wrangler.toml` to customize:

- **name**: Worker name
- **compatibility_date**: Cloudflare Workers compatibility date
- **routes**: Custom domain routes (optional)
- **env**: Environment-specific configurations

## Custom Domain (Optional)

To use a custom domain instead of `workers.dev`:

1. Add your domain to Cloudflare
2. Update `wrangler.toml`:

```toml
[env.production]
name = "upload-speed-test"
routes = [
  { pattern = "upload-test.yourdomain.com/*", zone_name = "yourdomain.com" }
]
```

3. Deploy: `npm run wrangler:deploy:production`

## Troubleshooting

### Authentication Issues
```bash
npx wrangler logout
npx wrangler login
```

### View Logs
```bash
npx wrangler tail
```

### Check Deployment Status
```bash
npx wrangler deployments list
```

## Limitations

- Cloudflare Workers have a request size limit (default 100 MB for paid plans, 10 MB for free)
- CPU time is limited per request
- For very large uploads, consider using R2 or another storage service

## Files

- `worker.js` - Cloudflare Worker code
- `wrangler.toml` - Wrangler configuration
- `test-upload.js` - Node.js test client
- `UPLOAD_SPEED_TEST.md` - This file

## Resources

- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [Wrangler Documentation](https://developers.cloudflare.com/workers/wrangler/)
- [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/)
