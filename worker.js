/**
 * Cloudflare Worker for measuring upload speed
 * This worker receives data uploads and calculates the upload speed
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: corsHeaders,
      });
    }

    // Root endpoint - provide usage instructions
    if (url.pathname === '/' && request.method === 'GET') {
      return new Response(
        JSON.stringify({
          message: 'Upload Speed Test API',
          endpoints: {
            '/upload': 'POST - Upload data to measure speed',
            '/ping': 'GET - Check if server is reachable',
          },
          usage: 'Send POST request to /upload with binary data in body',
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders,
          },
        }
      );
    }

    // Ping endpoint for latency testing
    if (url.pathname === '/ping' && request.method === 'GET') {
      return new Response(
        JSON.stringify({
          status: 'ok',
          timestamp: Date.now(),
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders,
          },
        }
      );
    }

    // Upload endpoint - measure upload speed
    if (url.pathname === '/upload' && request.method === 'POST') {
      try {
        const startTime = Date.now();

        // Read the entire body
        const body = await request.arrayBuffer();
        const endTime = Date.now();

        // Calculate upload metrics
        const sizeBytes = body.byteLength;
        const durationMs = endTime - startTime;
        const durationSeconds = durationMs / 1000;

        // Calculate speeds in different units
        const speedBytesPerSecond = sizeBytes / durationSeconds;
        const speedKbps = (speedBytesPerSecond * 8) / 1024; // Kilobits per second
        const speedMbps = speedKbps / 1024; // Megabits per second
        const speedMBps = speedBytesPerSecond / (1024 * 1024); // Megabytes per second

        const result = {
          success: true,
          upload: {
            sizeBytes,
            sizeKB: (sizeBytes / 1024).toFixed(2),
            sizeMB: (sizeBytes / (1024 * 1024)).toFixed(2),
          },
          duration: {
            milliseconds: durationMs,
            seconds: durationSeconds.toFixed(3),
          },
          speed: {
            bytesPerSecond: Math.round(speedBytesPerSecond),
            kilobitsPerSecond: speedKbps.toFixed(2),
            megabitsPerSecond: speedMbps.toFixed(2),
            megabytesPerSecond: speedMBps.toFixed(2),
          },
          timestamp: new Date().toISOString(),
        };

        return new Response(JSON.stringify(result, null, 2), {
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders,
          },
        });
      } catch (error) {
        return new Response(
          JSON.stringify({
            success: false,
            error: error.message,
          }),
          {
            status: 500,
            headers: {
              'Content-Type': 'application/json',
              ...corsHeaders,
            },
          }
        );
      }
    }

    // 404 for other routes
    return new Response('Not Found', {
      status: 404,
      headers: corsHeaders,
    });
  },
};
