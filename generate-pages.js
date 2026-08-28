const fs = require('fs');
const path = require('path');

const DOMAIN = 'https://theinsolelab.com';
const YEAR = new Date().getFullYear();
const LAST_REVIEWED = '2026-08-28';
const GSC_TAG = '';
const ORG = {
  '@type': 'Organization',
  name: 'Gesmine-Invest Limited',
  legalName: 'Gesmine-Invest Limited',
  url: DOMAIN,
  identifier: { '@type': 'PropertyValue', propertyID: 'UK Company Number', value: '14120136' },
  address: { '@type': 'PostalAddress', streetAddress: 'Hardy House, 269 Poynders Gardens', addressLocality: 'London', postalCode: 'SW4 8PQ', addressCountry: 'GB' }
};

const products = require('./data/products.json');
const reviews = require('./data/reviews.json');
const guides = require('./data/guides.json');

function layout({ title, description, canonicalPath, h1, subtitle, jsonLd, bodyHtml, noindex = false }) {
  const canonical = `${DOMAIN}${canonicalPath}`;
  const noindexTag = noindex ? '\n<meta name="robots" content="noindex">' : '';
  const gscTag = GSC_TAG ? `\n<meta name="google-site-verification" content="${GSC_TAG}" />` : '';
  
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${canonical}">${noindexTag}
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta name="twitter:card" content="summary_large_image">${gscTag}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="stylesheet" href="/assets/styles.css">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
<div class="disclosure-banner">Some links on this page are affiliate links — if you buy through them we may earn a commission at no extra cost to you. It never changes which product we recommend. We buy the products we test with our own money.</div>
<header>
<a href="/">The Insole Lab</a>
<nav class="header-nav">
  <a href="/best-insoles-for-plantar-fasciitis/">Insoles</a>
  <a href="/best-shoes-for-plantar-fasciitis/">Shoes</a>
  <a href="/how-to-fix-plantar-fasciitis/">Guides</a>
</nav>
</header>
<main>
<nav class="crumbs"><a href="/">Home</a> / ${h1}</nav>
<h1>${h1}</h1>
${subtitle ? `<p class="subtitle">${subtitle}</p>` : ''}
${bodyHtml}
</main>
<footer>
<p>The Insole Lab is published by Gesmine-Invest Limited, registered UK company number 14120136, registered office at Hardy House, 269 Poynders Gardens, London, United Kingdom, SW4 8PQ.</p>
<p><a href="/about/">About</a> · <a href="/how-we-test/">How We Test</a> · <a href="/disclosure/">Disclosure</a> · <a href="/privacy/">Privacy</a> · <a href="/changelog/">Changelog</a> · &copy; ${YEAR} The Insole Lab.</p>
</footer>
</body>
</html>
`;
}

function faqJsonLd(items) {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a }
    }))
  };
}

function write(dir, html) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  console.log('wrote', dir);
}

function assertReviewPublishable(review) {
  if (review.status === 'published') {
    if (!review.last_tested) {
      throw new Error(`BUILD BLOCKED: Review ${review.slug} is marked published but has no last_tested date.`);
    }
    for (const pSlug of review.product_slugs) {
      const prod = products.find(p => p.slug === pSlug);
      if (!prod) throw new Error(`BUILD BLOCKED: Review ${review.slug} references missing product ${pSlug}.`);
      if (prod.status !== 'tested') {
        throw new Error(`BUILD BLOCKED: Review ${review.slug} is published but product ${pSlug} is not status: tested.`);
      }
    }
  }
}

function assertGuideCited(guide) {
  if (guide.status === 'published') {
    if (!guide.citations || guide.citations.length === 0) {
      throw new Error(`BUILD BLOCKED: Guide ${guide.slug} is published but has no citations.`);
    }
    for (const cit of guide.citations) {
      if (!cit.url || !cit.year) {
        throw new Error(`BUILD BLOCKED: Guide ${guide.slug} citation missing url or year.`);
      }
    }
  }
}

// Generate reviews (money pages)
for (const review of reviews) {
  assertReviewPublishable(review);
  const isPublished = review.status === 'published';
  const title = isPublished ? review.title_tested : review.title_neutral;
  
  let body = '';
  if (!isPublished) {
    body += `<div class="review-in-progress">Review in progress — we're currently testing these. Check back soon.</div>`;
  } else {
    for (const pSlug of review.product_slugs) {
      const p = products.find(prod => prod.slug === pSlug);
      body += `
      <section class="product-card" id="${p.slug}">
        <h2>${p.name}</h2>
        <table class="spec-table">
          <tr><th>Category</th><td>${p.category}</td></tr>
          <tr><th>Price</th><td>$${p.price_retail_usd}</td></tr>
          <tr><th>Arch Height</th><td>${p.arch_height_mm ? p.arch_height_mm + ' mm' : 'N/A'}</td></tr>
          <tr><th>Heel Cup Depth</th><td>${p.heel_cup_depth_mm ? p.heel_cup_depth_mm + ' mm' : 'N/A'}</td></tr>
          <tr><th>Weight</th><td>${p.weight_g ? p.weight_g + ' g' : 'N/A'}</td></tr>
          <tr><th>Days Tested</th><td>${p.tested_days}</td></tr>
        </table>
        <div class="review-verdict">${p.verdict}</div>
        <div class="pros-cons">
          <div class="pros"><h3>Pros</h3><ul>${p.pros.map(pro => `<li>${pro}</li>`).join('')}</ul></div>
          <div class="cons"><h3>Cons</h3><ul>${p.cons.map(con => `<li>${con}</li>`).join('')}</ul></div>
        </div>
      </section>`;
    }
  }
  
  const graph = [];
  
  if (isPublished) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: DOMAIN + '/' },
        { '@type': 'ListItem', position: 2, name: review.h1, item: DOMAIN + '/' + review.slug + '/' }
      ]
    });
    // Add Product, Review schemas here when fully implemented
  }
  
  const jsonLd = { '@context': 'https://schema.org', '@graph': [
    ...graph,
    ORG
  ]};

  write(review.slug, layout({
    title,
    description: review.meta,
    canonicalPath: `/${review.slug}/`,
    h1: review.h1,
    jsonLd,
    bodyHtml: body,
    noindex: !isPublished
  }));
}

// Generate guides (informational pages)
for (const guide of guides) {
  assertGuideCited(guide);
  
  let body = '';
  for (const sec of guide.body_sections) {
    body += `<section><h2>${sec.h2}</h2>${sec.html}</section>`;
  }
  
  if (guide.citations && guide.citations.length > 0) {
    body += `<section><h2>References</h2><ol class="references">`;
    for (const cit of guide.citations) {
      body += `<li>${cit.source} (${cit.year}). ${cit.claim}. <a href="${cit.url}" target="_blank" rel="noopener">PubMed / DOI</a>${cit.n ? ` (n=${cit.n})` : ''}</li>`;
    }
    body += `</ol></section>`;
  }
  
  const graph = [
    {
      '@type': 'Article',
      headline: guide.h1,
      author: { '@type': 'Person', name: 'Site Owner' },
      publisher: ORG,
      datePublished: guide.last_updated,
      dateModified: guide.last_updated
    },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: DOMAIN + '/' },
      { '@type': 'ListItem', position: 2, name: guide.h1, item: DOMAIN + '/' + guide.slug + '/' }
    ]},
    ORG
  ];
  if (guide.faq && guide.faq.length > 0) {
    graph.push(faqJsonLd(guide.faq));
  }

  const jsonLd = { '@context': 'https://schema.org', '@graph': graph };

  write(guide.slug, layout({
    title: guide.title,
    description: guide.meta,
    canonicalPath: `/${guide.slug}/`,
    h1: guide.h1,
    jsonLd,
    bodyHtml: body,
    noindex: guide.status !== 'published'
  }));
}

// Infra pages
write('about', layout({
  title: 'About The Insole Lab',
  description: 'Our methodology, who we are, and how we test.',
  canonicalPath: '/about/',
  h1: 'About',
  jsonLd: { '@context': 'https://schema.org', '@graph': [{ '@type': 'AboutPage' }, ORG] },
  bodyHtml: '<section><p>The Insole Lab is published by Gesmine-Invest Limited. We test and review plantar fasciitis relief products. Site is run by a real person testing real products. We are not medical professionals and our content is not medical advice.</p></section>'
}));

write('how-we-test', layout({
  title: 'How We Test — The Insole Lab',
  description: 'Our testing methodology for insoles and foot care products.',
  canonicalPath: '/how-we-test/',
  h1: 'How We Test',
  jsonLd: { '@context': 'https://schema.org', '@graph': [ORG] },
  bodyHtml: '<section><p>We buy the products we test with our own money. We wear each product for a set period, measure arch height, durometer, heel-cup depth, and weight. "Tested on spec only" means we evaluated the manufacturer\'s stated specifications and return policy without wearing it.</p></section>'
}));

write('disclosure', layout({
  title: 'Affiliate Disclosure — The Insole Lab',
  description: 'Our FTC affiliate disclosure.',
  canonicalPath: '/disclosure/',
  h1: 'Affiliate Disclosure',
  jsonLd: { '@context': 'https://schema.org', '@graph': [ORG] },
  bodyHtml: '<section><p>Some links on this site are affiliate links. We may earn a commission if you click them and make a purchase, at no additional cost to you. This does not impact our reviews.</p></section>'
}));

write('privacy', layout({
  title: 'Privacy Policy — The Insole Lab',
  description: 'Our privacy policy.',
  canonicalPath: '/privacy/',
  h1: 'Privacy Policy',
  jsonLd: { '@context': 'https://schema.org', '@graph': [ORG] },
  bodyHtml: '<section><p>We do not collect personal data from browsers. If you contact us, we use your info only to reply.</p></section>'
}));

write('changelog', layout({
  title: 'Changelog — The Insole Lab',
  description: 'Site updates and changes.',
  canonicalPath: '/changelog/',
  h1: 'Changelog',
  jsonLd: { '@context': 'https://schema.org', '@graph': [ORG] },
  bodyHtml: '<section><ul><li><strong>2026-08-28</strong> — Site scaffolded and initial informational guides published.</li></ul></section>'
}));

console.log('Done.');
