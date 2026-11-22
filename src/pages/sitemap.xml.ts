import type { APIRoute } from 'astro';
import { fetchPublishedJobs } from '@/lib/supabase';
import { ARTICLES } from '@/lib/articles';
import { NURSING_ROLES, ALLIED_HEALTH_ROLES, LIGHT_INDUSTRIAL_SECTORS, EDUCATION_SPECIALTIES } from '@/data/roles';

export const GET: APIRoute = async () => {
  const baseUrl = 'https://usamont.com';
  const today = new Date().toISOString().split('T')[0];

  // Core canonical indexable routes (all with trailing slashes)
  const coreStaticRoutes = [
    { url: '/', priority: '1.0', changefreq: 'daily' },
    
    // Industry Landing Pages
    { url: '/industries/', priority: '0.95', changefreq: 'weekly' },
    { url: '/education-staffing/', priority: '0.95', changefreq: 'weekly' },
    { url: '/healthcare-staffing/', priority: '0.95', changefreq: 'weekly' },
    { url: '/healthcare-staffing/nursing-staffing/', priority: '0.9', changefreq: 'weekly' },
    { url: '/healthcare-staffing/allied-health-staffing/', priority: '0.9', changefreq: 'weekly' },
    { url: '/light-industrial-staffing/', priority: '0.95', changefreq: 'weekly' },
    
    // General Business & Conversion Pages
    { url: '/request-staff/', priority: '0.9', changefreq: 'weekly' },
    { url: '/careers/', priority: '0.85', changefreq: 'weekly' },
    { url: '/jobs/', priority: '0.9', changefreq: 'daily' },
    { url: '/how-it-works/', priority: '0.8', changefreq: 'monthly' },
    { url: '/about/', priority: '0.8', changefreq: 'monthly' },
    { url: '/resources/', priority: '0.8', changefreq: 'weekly' },
    { url: '/contact/', priority: '0.7', changefreq: 'monthly' },
    
    // Legacy / Specialized Education Pages
    { url: '/schools-districts/', priority: '0.85', changefreq: 'weekly' },
    { url: '/staffing-solutions/', priority: '0.85', changefreq: 'weekly' },
    { url: '/special-education-staffing/', priority: '0.85', changefreq: 'weekly' },
    { url: '/therapy-staffing/', priority: '0.85', changefreq: 'weekly' },
    { url: '/behavioral-staffing/', priority: '0.85', changefreq: 'weekly' },
    { url: '/school-psychology-staffing/', priority: '0.85', changefreq: 'weekly' },
    { url: '/classroom-support-staffing/', priority: '0.85', changefreq: 'weekly' },

    // Legal & Governance Pages
    { url: '/privacy-policy/', priority: '0.3', changefreq: 'yearly' },
    { url: '/terms-and-conditions/', priority: '0.3', changefreq: 'yearly' },
    { url: '/disclaimer/', priority: '0.3', changefreq: 'yearly' }
  ];

  // 17 Nursing Role Routes
  const nursingRoutes = Object.keys(NURSING_ROLES).map(slug => ({
    url: `/healthcare-staffing/nursing-staffing/${slug}/`,
    priority: '0.85',
    changefreq: 'weekly'
  }));

  // 14 Allied Health Role Routes
  const alliedRoutes = Object.keys(ALLIED_HEALTH_ROLES).map(slug => ({
    url: `/healthcare-staffing/allied-health-staffing/${slug}/`,
    priority: '0.85',
    changefreq: 'weekly'
  }));

  // 5 Light Industrial Sector Routes
  const industrialRoutes = Object.keys(LIGHT_INDUSTRIAL_SECTORS).map(slug => ({
    url: `/light-industrial-staffing/${slug}/`,
    priority: '0.85',
    changefreq: 'weekly'
  }));

  // 7 Education Specialty Routes
  const educationSpecialtyRoutes = Object.keys(EDUCATION_SPECIALTIES).map(slug => ({
    url: `/education-staffing/${slug}/`,
    priority: '0.85',
    changefreq: 'weekly'
  }));

  // Dynamic active job vacancies (public canonical URLs)
  const jobs = await fetchPublishedJobs();
  const jobRoutes = (jobs || []).map(j => ({
    url: `/jobs/${j.slug}/`,
    priority: '0.85',
    changefreq: 'weekly',
    lastmod: j.created_at ? j.created_at.split('T')[0] : today
  }));

  // Dynamic published authoritative articles
  const articleRoutes = ARTICLES.map(a => ({
    url: `/resources/${a.slug}/`,
    priority: '0.75',
    changefreq: 'monthly',
    lastmod: a.publishedAt || today
  }));

  const allRoutes = [
    ...coreStaticRoutes,
    ...nursingRoutes,
    ...alliedRoutes,
    ...industrialRoutes,
    ...educationSpecialtyRoutes,
    ...jobRoutes,
    ...articleRoutes
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allRoutes.map(item => `  <url>
    <loc>${baseUrl}${item.url}</loc>
    <lastmod>${'lastmod' in item && item.lastmod ? item.lastmod : today}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`).join('\n')}
</urlset>`.trim();

  return new Response(sitemap, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  });
};
