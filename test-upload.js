#!/usr/bin/env node

/**
 * Upload Speed Test Client
 *
 * Usage:
 *   node test-upload.js [url] [size_in_mb]
 *
 * Examples:
 *   node test-upload.js
 *   node test-upload.js http://localhost:8787/upload 10
 *   node test-upload.js https://your-worker.workers.dev/upload 50
 */

const https = require('https');
const http = require('http');

// Parse command line arguments
const args = process.argv.slice(2);
const url = args[0] || 'http://localhost:8787/upload';
const sizeMB = parseInt(args[1]) || 10;

// Calculate size in bytes
const sizeBytes = sizeMB * 1024 * 1024;

console.log('Upload Speed Test');
console.log('=================');
console.log(`Target URL: ${url}`);
console.log(`Upload Size: ${sizeMB} MB (${sizeBytes.toLocaleString()} bytes)`);
console.log('');

// Create random data buffer
console.log('Generating test data...');
const data = Buffer.alloc(sizeBytes);
// Fill with random data (optional, zeros are faster to generate)
// for (let i = 0; i < sizeBytes; i += 1024) {
//   data.writeUInt32BE(Math.random() * 0xFFFFFFFF, i);
// }

console.log('Starting upload...');
console.log('');

const startTime = Date.now();

// Parse URL
const urlObj = new URL(url);
const isHttps = urlObj.protocol === 'https:';
const client = isHttps ? https : http;

const options = {
  hostname: urlObj.hostname,
  port: urlObj.port || (isHttps ? 443 : 80),
  path: urlObj.pathname,
  method: 'POST',
  headers: {
    'Content-Type': 'application/octet-stream',
    'Content-Length': sizeBytes,
  },
};

const req = client.request(options, (res) => {
  const clientEndTime = Date.now();
  const clientDuration = clientEndTime - startTime;

  let responseData = '';

  res.on('data', (chunk) => {
    responseData += chunk;
  });

  res.on('end', () => {
    console.log('Upload completed!');
    console.log('');

    // Client-side measurements
    console.log('Client-side Measurements:');
    console.log('------------------------');
    console.log(`Total Time: ${clientDuration} ms (${(clientDuration / 1000).toFixed(3)} seconds)`);

    const clientSpeedBps = sizeBytes / (clientDuration / 1000);
    const clientSpeedKbps = (clientSpeedBps * 8) / 1024;
    const clientSpeedMbps = clientSpeedKbps / 1024;
    const clientSpeedMBps = clientSpeedBps / (1024 * 1024);

    console.log(`Speed: ${clientSpeedMbps.toFixed(2)} Mbps`);
    console.log(`Speed: ${clientSpeedMBps.toFixed(2)} MB/s`);
    console.log(`Speed: ${clientSpeedKbps.toFixed(2)} Kbps`);
    console.log(`Speed: ${Math.round(clientSpeedBps).toLocaleString()} bytes/s`);
    console.log('');

    // Server-side measurements
    if (res.statusCode === 200) {
      try {
        const result = JSON.parse(responseData);

        console.log('Server-side Measurements:');
        console.log('------------------------');
        console.log(`Received Size: ${result.upload.sizeMB} MB (${result.upload.sizeKB} KB)`);
        console.log(`Processing Time: ${result.duration.milliseconds} ms (${result.duration.seconds} seconds)`);
        console.log(`Speed: ${result.speed.megabitsPerSecond} Mbps`);
        console.log(`Speed: ${result.speed.megabytesPerSecond} MB/s`);
        console.log(`Speed: ${result.speed.kilobitsPerSecond} Kbps`);
        console.log(`Speed: ${parseInt(result.speed.bytesPerSecond).toLocaleString()} bytes/s`);
        console.log('');
        console.log(`Timestamp: ${result.timestamp}`);
      } catch (e) {
        console.log('Server Response:');
        console.log(responseData);
      }
    } else {
      console.log(`Error: Server returned status ${res.statusCode}`);
      console.log('Response:', responseData);
    }
  });
});

req.on('error', (error) => {
  console.error('Upload failed:');
  console.error(error.message);
  process.exit(1);
});

// Write data in chunks to avoid memory issues
const chunkSize = 64 * 1024; // 64 KB chunks
let offset = 0;

function writeChunk() {
  while (offset < sizeBytes) {
    const end = Math.min(offset + chunkSize, sizeBytes);
    const chunk = data.slice(offset, end);

    const canContinue = req.write(chunk);
    offset = end;

    if (!canContinue) {
      // Wait for drain event
      req.once('drain', writeChunk);
      return;
    }
  }

  // All data written
  req.end();
}

writeChunk();
