import type { APIRoute } from 'astro';

export const GET: APIRoute = async () => {
  const robots = `
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /job-portal/
Disallow: /api/
Disallow: /apply/

Sitemap: https://usamont.com/sitemap.xml
`.trim();

  return new Response(robots, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400'
    }
  });
};
