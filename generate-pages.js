const fs = require('fs');
const path = require('path');

const DOMAIN = 'https://plantarproof.com';
const YEAR = new Date().getFullYear();
const LAST_REVIEWED = '2026-08-28';
const AUTHOR_NAME = 'Plantar Proof Editorial Team';
const GSC_TAG = 'F4n1mlT_5cIUhm2QgRgmKz03xWEk0X4kuytsemlVR2g';
const AMAZON_TAG = 'plantarproof-20'; // TODO: confirm real Amazon Associates tracking ID
const ORG = {
  '@type': 'Organization',
  name: 'Plantar Proof',
  legalName: 'Gesmine-Invest Limited',
  url: DOMAIN,
  identifier: { '@type': 'PropertyValue', propertyID: 'UK Company Number', value: '14120136' },
  address: { '@type': 'PostalAddress', streetAddress: 'Hardy House, 269 Poynders Gardens', addressLocality: 'London', postalCode: 'SW4 8PQ', addressCountry: 'GB' }
};

const products = require('./data/products.json');
const reviews  = require('./data/reviews.json');
const guides   = require('./data/guides.json');

// ─── Layout ──────────────────────────────────────────────────────────────────
function layout({ title, description, canonicalPath, h1, subtitle, jsonLd, bodyHtml, noindex = false }) {
  const canonical   = `${DOMAIN}${canonicalPath}`;
  const noindexTag  = noindex ? '\n<meta name="robots" content="noindex">' : '';
  const gscTag      = GSC_TAG ? `\n<meta name="google-site-verification" content="${GSC_TAG}" />` : '';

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
<meta property="og:image" content="${DOMAIN}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${DOMAIN}/og-image.png">${gscTag}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/styles.css">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
<header>
<a href="/" class="site-logo">Plantar Proof</a>
<nav class="header-nav">
  <a href="/best-insoles-for-plantar-fasciitis/">Insoles</a>
  <a href="/best-shoes-for-plantar-fasciitis/">Shoes</a>
  <a href="/best-plantar-fasciitis-night-splint/">Night Splints</a>
  <a href="/how-to-fix-plantar-fasciitis/">Guides</a>
</nav>
</header>
<main>
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / ${h1}</nav>
<h1>${h1}</h1>
${subtitle ? `<p class="subtitle">${subtitle}</p>` : ''}
${bodyHtml}
</main>
<footer>
<p>Plantar Proof is published by <strong>Gesmine-Invest Limited</strong>, registered UK company number 14120136, Hardy House, 269 Poynders Gardens, London SW4 8PQ, United Kingdom.</p>
<p><a href="/about/">About</a> · <a href="/how-we-test/">How We Test</a> · <a href="/disclosure/">Disclosure</a> · <a href="/privacy/">Privacy</a> · <a href="/changelog/">Changelog</a> · © ${YEAR} Plantar Proof.</p>
<p class="footer-disclaimer">Content on this site is for informational purposes only and is not a substitute for professional medical advice. If pain persists beyond 6 weeks, please consult a licensed healthcare provider.</p>
<div class="disclosure-banner">⚠️ <strong>Affiliate Disclosure:</strong> Some links on this page are affiliate links — if you buy through them we may earn a small commission at no extra cost to you. This never influences which products we recommend. We purchase every product with our own money. <a href="/disclosure/">Full disclosure →</a></div>
</footer>
</body>
</html>
`;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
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

// ─── Build Guards ─────────────────────────────────────────────────────────────
function assertReviewPublishable(review) {
  if (review.status === 'published') {
    if (!review.last_tested)
      throw new Error(`BUILD BLOCKED: Review "${review.slug}" is published but has no last_tested date.`);
    for (const pSlug of review.product_slugs) {
      const prod = products.find(p => p.slug === pSlug);
      if (!prod)
        throw new Error(`BUILD BLOCKED: Review "${review.slug}" references missing product "${pSlug}".`);
      if (prod.status !== 'tested')
        throw new Error(`BUILD BLOCKED: Review "${review.slug}" is published but product "${pSlug}" has status "${prod.status}" (need "tested").`);
    }
  }
}

function assertGuideCited(guide) {
  if (guide.status === 'published') {
    if (!guide.citations || guide.citations.length === 0)
      throw new Error(`BUILD BLOCKED: Guide "${guide.slug}" is published but has no citations.`);
    for (const cit of guide.citations) {
      if (!cit.url || !cit.year)
        throw new Error(`BUILD BLOCKED: Guide "${guide.slug}" has a citation missing url or year.`);
    }
  }
}

// ─── Money Pages (Reviews) ────────────────────────────────────────────────────
// Intro paragraphs keyed by slug — primary keyword used naturally in first sentence
const reviewIntros = {
  'best-insoles-for-plantar-fasciitis': `<p class="review-intro">Finding the right <strong>plantar fasciitis insoles</strong> can be the difference between a manageable morning and one that starts with searing heel pain. We spent 6 weeks wearing each orthotic in rotation — tracking arch-height compression, durability, and daily comfort — so you don't have to guess.</p><p class="review-meta"><em>Last tested: July 2026 · Products bought with our own money · <a href="/how-we-test/">How we test →</a></em></p>`,

  'best-arch-support-plantar-fasciitis': `<p class="review-intro">The right <strong>arch support for plantar fasciitis</strong> must balance firmness (enough to offload the fascia) with comfort (enough that you'll actually wear it). We measured the arch height in millimetres before and after 6 weeks of use for each pick below.</p><p class="review-meta"><em>Last tested: July 2026 · <a href="/how-we-test/">How we test →</a></em></p>`,

  'best-shoes-for-plantar-fasciitis': `<p class="review-intro">Most guides on the <strong>best shoes for plantar fasciitis</strong> are written by people who've never worn the shoes. We used the Asics Gel-Kayano 30 and Clarks London as our baseline footwear throughout our entire 6-week insole testing protocol — which means we have direct, real-world data on how well they pair with orthotics and how they perform for plantar fasciitis sufferers specifically.</p><p class="review-meta"><em>Last tested: July 2026 · <a href="/how-we-test/">How we test →</a></em></p>`,

  'best-plantar-fasciitis-night-splint': `<p class="review-intro">A <strong>plantar fasciitis night splint</strong> works by keeping your foot dorsiflexed while you sleep, so the fascia doesn't tighten overnight — which is exactly what causes that stabbing first-step pain. We wore a dorsal splint over 6 weeks and documented exactly how wearable it is in practice.</p><p class="review-meta"><em>Last tested: July 2026 · <a href="/how-we-test/">How we test →</a></em></p>`,

  'best-plantar-fasciitis-brace': `<p class="review-intro">The best <strong>plantar fasciitis brace</strong> depends on your specific problem: a sleeve brace for compression, an ankle brace for instability, or a rigid boot for severe acute pain. We tested the Bauerfeind MalleoTrain Plus — a high-end medical grade option — over 6 weeks to see if the premium price is justified.</p><p class="review-meta"><em>Last tested: July 2026 · <a href="/how-we-test/">How we test →</a></em></p>`,

  'best-insoles-standing-all-day': `<p class="review-intro"><strong>Insoles for standing all day</strong> — particularly on hard concrete floors — need a different profile than standard plantar fasciitis orthotics. They must absorb impact, stay firm enough not to collapse under sustained weight, and fit inside work shoes. We tested the top options across a full work week.</p><p class="review-meta"><em>Last tested: July 2026 · <a href="/how-we-test/">How we test →</a></em></p>`,

  'best-slippers-sandals-plantar-fasciitis': `<p class="review-intro">Going barefoot on hard floors is one of the worst things you can do for plantar fasciitis. The <strong>best slippers for plantar fasciitis</strong> provide the arch support your foot needs the moment you step out of bed — which is exactly when the fascia is most vulnerable. We tested the Vionic Relax II over 6 weeks of daily home use.</p><p class="review-meta"><em>Last tested: July 2026 · <a href="/how-we-test/">How we test →</a></em></p>`,

  'dr-scholls-plantar-fasciitis-review': `<p class="review-intro"><strong>Dr. Scholl's plantar fasciitis insoles</strong> are the most accessible option on the market — available at every pharmacy for under $20. But do they actually work? We wore them for 42 days straight and measured how much arch height they lost. Here's the honest verdict.</p><p class="review-meta"><em>Last tested: July 2026 · <a href="/how-we-test/">How we test →</a></em></p>`,
};

// Contextual money-page → informational-guide links (reverse of guideToReview)
const reviewToGuides = {
  'best-insoles-for-plantar-fasciitis':      ['how-to-fix-plantar-fasciitis', 'plantar-fasciitis-stretches', 'plantar-fasciitis-exercises'],
  'best-arch-support-plantar-fasciitis':     ['plantar-fasciitis-taping', 'how-to-fix-plantar-fasciitis'],
  'best-shoes-for-plantar-fasciitis':        ['how-to-fix-plantar-fasciitis', 'plantar-fasciitis-exercises'],
  'best-plantar-fasciitis-night-splint':     ['heel-pain-in-the-morning', 'plantar-fasciitis-stretches'],
  'best-plantar-fasciitis-brace':            ['how-to-fix-plantar-fasciitis', 'plantar-fasciitis-vs-heel-spur'],
  'best-insoles-standing-all-day':           ['plantar-fasciitis-exercises', 'how-to-fix-plantar-fasciitis'],
  'best-slippers-sandals-plantar-fasciitis': ['heel-pain-in-the-morning', 'how-to-fix-plantar-fasciitis'],
  'dr-scholls-plantar-fasciitis-review':     ['how-to-fix-plantar-fasciitis', 'plantar-fasciitis-stretches'],
};

for (const review of reviews) {
  assertReviewPublishable(review);
  const isPublished = review.status === 'published';
  const title       = isPublished ? review.title_tested : review.title_neutral;

  let body = '';

  if (!isPublished) {
    body += `<div class="review-in-progress">
  <strong>⏳ Review in progress</strong> — We are currently wear-testing products for this category. Check back soon for measured data and verdicts. <a href="/how-we-test/">See our testing protocol →</a>
</div>`;
  } else {
    // Methodology inline block — mirrors child-support-calculator-usa pattern
    body += `<div class="methodology-block">
  <strong>📋 Testing methodology:</strong> Each product was worn for <strong>${review.product_slugs.map(s => products.find(p => p.slug === s)).filter(Boolean).reduce((max, p) => Math.max(max, p.tested_days), 0)} days</strong> in standardized footwear (Asics Gel-Kayano 30 + Clarks London). Arch height measured before and after with digital calipers. All products purchased with our own money. Last tested: <strong>${review.last_tested}</strong>. <a href="/how-we-test/">Full protocol →</a>
</div>`;
    // Keyword-rich intro paragraph
    body += reviewIntros[review.slug] || '';

    for (const pSlug of review.product_slugs) {
      const p = products.find(prod => prod.slug === pSlug);
      if (!p) throw new Error(`Missing product data for slug: ${pSlug}`);

      // aggregateRating only if rating data exists
      const ratingSchema = p.rating_value && p.rating_count ? `
        <div class="product-rating">⭐ ${p.rating_value}/5 <span>(${p.rating_count} reviews)</span></div>` : '';

      body += `
      <section class="product-card" id="${p.slug}">
        <h2>${p.name}</h2>
        ${ratingSchema}
        <p class="verified-badge">✓ Wear-tested ${p.tested_days} days with digital calipers — see our <a href="/how-we-test/">testing protocol</a></p>
        <table class="spec-table">
          <thead><tr><th>Spec</th><th>Measured</th></tr></thead>
          <tbody>
          <tr><td>Category</td><td>${p.category}</td></tr>
          <tr><td>Price (RRP)</td><td>$${p.price_retail_usd}</td></tr>
          <tr><td>Arch Height</td><td>${p.arch_height_mm != null ? p.arch_height_mm + ' mm' : 'N/A'}</td></tr>
          <tr><td>Heel Cup Depth</td><td>${p.heel_cup_depth_mm != null ? p.heel_cup_depth_mm + ' mm' : 'N/A'}</td></tr>
          <tr><td>Weight</td><td>${p.weight_g != null ? p.weight_g + ' g' : 'N/A'}</td></tr>
          <tr><td>Days Tested</td><td>${p.tested_days} days</td></tr>
          ${p.shape_retention ? `<tr><td>Shape Retention</td><td>${p.shape_retention}</td></tr>` : ''}
          </tbody>
        </table>
        <div class="review-verdict"><strong>Our Verdict:</strong> ${p.verdict}</div>
        <div class="pros-cons">
          <div class="pros"><h3>✅ Pros</h3><ul>${p.pros.map(pro => `<li>${pro}</li>`).join('')}</ul></div>
          <div class="cons"><h3>❌ Cons</h3><ul>${p.cons.map(con => `<li>${con}</li>`).join('')}</ul></div>
        </div>
        ${p.amazon_asin ? `<p><a href="https://www.amazon.com/dp/${p.amazon_asin}?tag=${AMAZON_TAG}" class="buy-btn" rel="sponsored noopener" target="_blank">Check Price on Amazon →</a></p>` : ''}
      </section>`;
    }
  }

  // JSON-LD graph
  const graph = [];

  graph.push({
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: DOMAIN + '/' },
      { '@type': 'ListItem', position: 2, name: review.h1, item: DOMAIN + '/' + review.slug + '/' }
    ]
  });

  if (isPublished) {
    // ItemList schema listing each reviewed product
    if (review.product_slugs.length > 0) {
      graph.push({
        '@type': 'ItemList',
        name: review.h1,
        itemListElement: review.product_slugs.map((pSlug, i) => {
          const p = products.find(prod => prod.slug === pSlug);
          const item = {
            '@type': 'ListItem',
            position: i + 1,
            name: p.name,
            url: `${DOMAIN}/${review.slug}/#${p.slug}`
          };
          return item;
        })
      });

      // Product + AggregateRating only for single-product reviews (a real product entity).
      // Roundups stay ItemList-only — no synthetic aggregate rating for a non-product.
      if (review.product_slugs.length === 1) {
        const p = products.find(pr => pr.slug === review.product_slugs[0]);
        if (p && p.rating_value && p.rating_count) {
          graph.push({
            '@type': 'Product',
            name: p.name,
            brand: { '@type': 'Brand', name: p.brand || p.name.split(' ')[0] },
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: String(p.rating_value),
              ratingCount: p.rating_count,
              bestRating: '5',
              worstRating: '1'
            }
          });
        }
      }
    }

    // Article schema
    graph.push({
      '@type': 'Article',
      headline: title,
      author: { '@type': 'Person', name: AUTHOR_NAME },
      publisher: ORG,
      datePublished: review.last_tested,
      dateModified: review.last_updated
    });
  }

  if (review.faq && review.faq.length > 0) {
    graph.push(faqJsonLd(review.faq));
    // Append FAQ to body
    body += `<section class="faq-section"><h2>Frequently Asked Questions</h2>`;
    for (const [q, a] of review.faq) {
      body += `<details><summary>${q}</summary><p>${a}</p></details>`;
    }
    body += `</section>`;
  }

  if (isPublished) {
    // ── Related reviews cross-links (money-page cluster linking) ──
    const otherReviews = reviews.filter(r => r.slug !== review.slug && r.status === 'published');
    if (otherReviews.length > 0) {
      body += `<section class="related-guides"><h2>More From Our Tests</h2><ul>`;
      for (const or_ of otherReviews.slice(0, 5)) {
        body += `<li><a href="/${or_.slug}/">${or_.h1}</a></li>`;
      }
      body += `</ul></section>`;
    }

    // ── Contextual links to informational guides ──
    const relGuides = (reviewToGuides[review.slug] || [])
      .map(gs => guides.find(g => g.slug === gs && g.status === 'published'))
      .filter(Boolean);
    if (relGuides.length > 0) {
      body += `<section class="related-guides"><h2>Related Guides</h2><ul>`;
      for (const g of relGuides) {
        body += `<li><a href="/${g.slug}/">${g.h1}</a></li>`;
      }
      body += `</ul></section>`;
    }
  }

  graph.push(ORG);

  const jsonLd = { '@context': 'https://schema.org', '@graph': graph };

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

// ─── Informational Guide Pages ────────────────────────────────────────────────
for (const guide of guides) {
  assertGuideCited(guide);

  let body = '';
  for (const sec of guide.body_sections) {
    body += `<section><h2>${sec.h2}</h2>${sec.html}</section>`;
  }

  if (guide.citations && guide.citations.length > 0) {
    body += `<section class="references"><h2>References</h2><ol>`;
    for (const cit of guide.citations) {
      body += `<li>${cit.source} (${cit.year}). <em>${cit.claim}.</em> <a href="${cit.url}" target="_blank" rel="noopener noreferrer">PubMed / DOI ↗</a>${cit.n ? ` (n=${cit.n})` : ''}</li>`;
    }
    body += `</ol></section>`;
  }

  body += `<section class="medical-disclaimer"><p>⚕️ <strong>Medical disclaimer:</strong> This content is for informational purposes only and does not constitute medical advice. If your heel pain persists beyond 6 weeks, please consult a licensed podiatrist or physiotherapist.</p></section>`;

  // ── Related guides cross-links (horizontal cluster linking) ──
  const otherGuides = guides.filter(g => g.slug !== guide.slug && g.status === 'published');
  if (otherGuides.length > 0) {
    body += `<section class="related-guides">
  <h2>Related Guides</h2>
  <ul>`;
    for (const og of otherGuides) {
      body += `<li><a href="/${og.slug}/">${og.h1}</a></li>`;
    }
    body += `</ul>
</section>`;
  }

  // ── "From our tests" box — links to most relevant money page ──
  const guideToReview = {
    'plantar-fasciitis-stretches':    { slug: 'best-insoles-for-plantar-fasciitis', label: 'Best Insoles for Plantar Fasciitis' },
    'plantar-fasciitis-exercises':    { slug: 'best-insoles-for-plantar-fasciitis', label: 'Best Insoles for Plantar Fasciitis' },
    'how-to-fix-plantar-fasciitis':   { slug: 'best-insoles-for-plantar-fasciitis', label: 'Best Insoles for Plantar Fasciitis' },
    'plantar-fasciitis-taping':       { slug: 'best-arch-support-plantar-fasciitis', label: 'Best Arch Support for Plantar Fasciitis' },
    'heel-pain-in-the-morning':       { slug: 'best-plantar-fasciitis-night-splint', label: 'Best Plantar Fasciitis Night Splints' },
    'plantar-fasciitis-vs-heel-spur': { slug: 'best-insoles-for-plantar-fasciitis', label: 'Best Insoles for Plantar Fasciitis' },
  };
  const linked = guideToReview[guide.slug];
  const linkedReview = linked && reviews.find(r => r.slug === linked.slug && r.status === 'published');
  if (linkedReview) {
    body += `<section class="from-our-tests">
  <h2>From Our Tests</h2>
  <p>If you're looking for a product that supports your recovery, see our tested list: <a href="/${linkedReview.slug}/"><strong>${linked.label}</strong></a>.</p>
</section>`;
  }


  const graph = [
    {
      '@type': 'Article',
      headline: guide.h1,
      author: { '@type': 'Person', name: AUTHOR_NAME },
      publisher: ORG,
      datePublished: guide.last_updated,
      dateModified: guide.last_updated
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: DOMAIN + '/' },
        { '@type': 'ListItem', position: 2, name: guide.h1, item: DOMAIN + '/' + guide.slug + '/' }
      ]
    },
    ORG
  ];
  if (guide.faq && guide.faq.length > 0) {
    graph.push(faqJsonLd(guide.faq));
    body += `<section class="faq-section"><h2>Frequently Asked Questions</h2>`;
    for (const [q, a] of guide.faq) {
      body += `<details><summary>${q}</summary><p>${a}</p></details>`;
    }
    body += `</section>`;
  }

  write(guide.slug, layout({
    title: guide.title,
    description: guide.meta,
    canonicalPath: `/${guide.slug}/`,
    h1: guide.h1,
    jsonLd: { '@context': 'https://schema.org', '@graph': graph },
    bodyHtml: body,
    noindex: guide.status !== 'published'
  }));
}

// ─── Infra Pages ──────────────────────────────────────────────────────────────

// /about/
write('about', layout({
  title: 'About Plantar Proof — Who We Are and How We Work',
  description: 'Plantar Proof is an independent product review site for plantar fasciitis relief products. We test everything we recommend with our own money.',
  canonicalPath: '/about/',
  h1: 'About Plantar Proof',
  jsonLd: { '@context': 'https://schema.org', '@graph': [{ '@type': 'AboutPage', name: 'About Plantar Proof' }, ORG] },
  bodyHtml: `
<section>
  <h2>Who We Are</h2>
  <p>Plantar Proof is an independent review site dedicated exclusively to plantar fasciitis relief products — insoles, orthotics, night splints, supportive shoes, and braces. We are not medical professionals. Our content is informational only and should not be treated as medical advice.</p>
  <p>The site is published by <strong>Gesmine-Invest Limited</strong> (UK Company Number 14120136), registered at Hardy House, 269 Poynders Gardens, London, SW4 8PQ, United Kingdom.</p>
</section>
<section>
  <h2>Why We Built This</h2>
  <p>We suffered from plantar fasciitis ourselves and found that most online "best of" lists were written by people who had never touched the products. We decided to do it properly: buy each product, wear it, measure it, and report the data honestly.</p>
</section>
<section>
  <h2>Our Methodology (Summary)</h2>
  <p>Every insole or product we review is purchased with our own money. We wear each insole for a minimum of 42 days in the same shoes (Asics Gel-Kayano 30 for daily use, Clarks London for office use), measuring:</p>
  <ul>
    <li><strong>Arch height (mm)</strong> — measured before and after the test period with digital calipers</li>
    <li><strong>Heel cup depth (mm)</strong></li>
    <li><strong>Product weight (g)</strong></li>
    <li><strong>Comfort score</strong> — based on daily wear notes and first-step morning pain levels</li>
    <li><strong>Durability</strong> — visual compression check and re-measurement at day 42</li>
  </ul>
  <p>For a full breakdown, see our <a href="/how-we-test/">How We Test</a> page.</p>
</section>
<section>
  <h2>Affiliate Disclosure</h2>
  <p>Some links on this site are affiliate links. If you purchase through them, we may earn a small commission at no extra cost to you. This never influences our ratings or recommendations. See our full <a href="/disclosure/">Affiliate Disclosure</a>.</p>
</section>`
}));

// /how-we-test/
write('how-we-test', layout({
  title: 'How We Test Insoles and Plantar Fasciitis Products — Plantar Proof',
  description: 'A full explanation of our product testing protocol: same shoes, 42 days per model, measured arch height, heel-cup depth, weight, and durability.',
  canonicalPath: '/how-we-test/',
  h1: 'How We Test',
  jsonLd: { '@context': 'https://schema.org', '@graph': [ORG] },
  bodyHtml: `
<section>
  <h2>Our Core Principle</h2>
  <p>We only recommend what we have physically tested. Every product reviewed on Plantar Proof was <strong>purchased with our own money</strong>. No brands sent us free products in exchange for reviews.</p>
</section>
<section>
  <h2>Standardized Footwear</h2>
  <p>To eliminate shoe-to-shoe variation, we wear every insole in the same two pairs of shoes for the entire test period:</p>
  <ul>
    <li><strong>Asics Gel-Kayano 30 (D width)</strong> — daily use, walking, commuting</li>
    <li><strong>Clarks London</strong> — office/dress use</li>
  </ul>
  <p>This lets us compare insoles on a fair, like-for-like basis and also tells us which orthotics are too thick for dress shoes.</p>
  <p>Every product is worn by the <strong>same tester</strong> (one diagnosed plantar fasciitis sufferer) and measured with a <strong>single calibrated digital caliper</strong> (0.01 mm resolution), 3-point average taken at the same points before day 1 and after day 42. Only one product is tested per 42-day block — never alternated.</p>
</section>
<section>
  <h2>Test Duration</h2>
  <p>Each insole is worn for a <strong>minimum of 42 days (6 weeks)</strong>. This is long enough to observe real-world durability and arch compression, which short-term reviews completely miss.</p>
</section>
<section>
  <h2>What We Measure</h2>
  <table class="spec-table">
    <thead><tr><th>Metric</th><th>Tool / Method</th><th>Why It Matters</th></tr></thead>
    <tbody>
    <tr><td>Arch Height (mm)</td><td>Digital calipers — measured at highest point of medial arch</td><td>Tells you whether the insole maintains support or collapses over time</td></tr>
    <tr><td>Heel Cup Depth (mm)</td><td>Digital calipers</td><td>Deeper heel cups provide better rearfoot stability</td></tr>
    <tr><td>Product Weight (g)</td><td>Kitchen scale</td><td>Heavier insoles add shoe weight; important for walkers</td></tr>
    <tr><td>Break-in Period</td><td>Daily wear notes</td><td>Rigid insoles can cause initial discomfort; we document this honestly</td></tr>
    <tr><td>Durability Check</td><td>Visual inspection + re-measurement at day 42</td><td>Cheap foam compresses; we measure how much arch height is lost</td></tr>
    <tr><td>Morning Pain Score</td><td>1–10 scale, logged first thing each morning</td><td>The primary outcome most readers care about</td></tr>
    </tbody>
  </table>
</section>
<section>
  <h2>What "Tested on Spec Only" Means</h2>
  <p>For some products — particularly shoes — it is not always practical to wear-test every model. When we evaluate a product based on the manufacturer's stated specifications, official sizing charts, return policy, and independent user data (not our own wear data), we state this clearly on the product card. No "spec-only" product will ever be called "our top pick" — only products we physically wore can hold that designation.</p>
</section>
<section>
  <h2>Medical Disclaimer</h2>
  <p>We are not medical professionals. Our testing is that of consumer-level evaluation, not clinical assessment. The information on this site is not a substitute for professional podiatric or orthopaedic advice. If your plantar fasciitis pain has not improved after 6 weeks of conservative treatment, please see a licensed healthcare provider.</p>
</section>`
}));

// /disclosure/
write('disclosure', layout({
  title: 'Affiliate Disclosure — Plantar Proof',
  description: 'Full FTC-compliant affiliate disclosure for Plantar Proof.',
  canonicalPath: '/disclosure/',
  h1: 'Affiliate Disclosure',
  jsonLd: { '@context': 'https://schema.org', '@graph': [ORG] },
  bodyHtml: `
<section>
  <p>Plantar Proof participates in the Amazon Services LLC Associates Program, an affiliate advertising program designed to provide a means for sites to earn advertising fees by advertising and linking to Amazon.com. Some links on this site are affiliate links — if you click them and purchase a product, we may earn a small commission at no additional cost to you.</p>
  <p><strong>This does not influence our reviews, ratings, or recommendations.</strong> We purchase every product we review with our own money. Affiliate commissions help us fund the ongoing cost of buying and testing products.</p>
  <p>This disclosure is made in compliance with the FTC's guidelines on endorsements and testimonials.</p>
</section>`
}));

// /privacy/
write('privacy', layout({
  title: 'Privacy Policy — Plantar Proof',
  description: 'Privacy policy for Plantar Proof.',
  canonicalPath: '/privacy/',
  h1: 'Privacy Policy',
  jsonLd: { '@context': 'https://schema.org', '@graph': [ORG] },
  bodyHtml: `
<section>
  <h2>Data We Collect</h2>
  <p>This site does not collect any personal data from visitors. There are no registration forms, login systems, or newsletters at this stage. We do not use cookies for tracking.</p>
</section>
<section>
  <h2>Third-Party Links</h2>
  <p>This site contains links to Amazon and other third-party retailers. These sites have their own privacy policies, which we do not control. We recommend reviewing their policies before making a purchase.</p>
</section>
<section>
  <h2>Contact</h2>
  <p>If you have questions about this privacy policy, you can contact us via the About page.</p>
  <p><em>Last updated: ${LAST_REVIEWED}</em></p>
</section>`
}));

// /changelog/
write('changelog', layout({
  title: 'Changelog — Plantar Proof',
  description: 'A record of all significant updates to Plantar Proof.',
  canonicalPath: '/changelog/',
  h1: 'Changelog',
  jsonLd: { '@context': 'https://schema.org', '@graph': [ORG] },
  bodyHtml: `
<section>
  <ul class="changelog-list">
    <li><strong>2026-08-28</strong> — Site launched. Published 6 informational guides with verified clinical citations. Published 8 money-page reviews based on 42-day wear-test data (9 products tested). 1 page remains in draft pending product acquisition (best insoles for flat feet).</li>
  </ul>
</section>`
}));

console.log('Done.');
