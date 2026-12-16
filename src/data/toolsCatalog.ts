import { BusinessInfo } from '../types';

export interface AIToolDefinition {
  id: string;
  slug: string;
  number: string;
  name: string;
  shortName: string;
  category: 'SEO & Discovery' | 'Scripts & Hooks' | 'Visuals' | 'Planning' | 'Business & Community';
  kind: 'text' | 'image';
  description: string;
  inputLabel: string;
  inputPlaceholder: string;
  secondaryLabel?: string;
  secondaryPlaceholder?: string;
  toneOptions?: string[];
  systemInstruction: string;
  buildPrompt: (topic: string, extra: string, tone: string, biz?: Partial<BusinessInfo>) => string;
}

function formatBusinessContext(biz?: Partial<BusinessInfo>): string {
  if (!biz || (!biz.businessName && !biz.businessCategory && !biz.targetAudience)) {
    return 'No saved business profile provided; assume a general growth-focused YouTube creator channel.';
  }
  return [
    biz.businessName ? `Channel/Business Name: ${biz.businessName}` : '',
    biz.businessCategory ? `Category: ${biz.businessCategory}` : '',
    biz.targetAudience ? `Target Audience: ${biz.targetAudience}` : '',
    biz.country || biz.language ? `Market & Language: ${[biz.country, biz.language].filter(Boolean).join(' / ')}` : '',
    biz.channelDescription ? `Channel Positioning: ${biz.channelDescription}` : '',
    biz.productsOrServices ? `Products/Services: ${biz.productsOrServices}` : '',
    biz.brandColors ? `Brand Colors: ${biz.brandColors}` : '',
    biz.contentType ? `Primary Content Format: ${biz.contentType}` : '',
    biz.marketingGoals ? `Marketing Goals: ${biz.marketingGoals}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export const AI_TOOLS: AIToolDefinition[] = [
  {
    id: 'title-generator',
    slug: 'title-generator',
    number: '01',
    name: 'AI YouTube Title Generator',
    shortName: 'Title Generator',
    category: 'SEO & Discovery',
    kind: 'text',
    description: 'Generate 10 high-CTR, search-aligned YouTube titles calibrated for curiosity, clarity, and keyword placement.',
    inputLabel: 'Video Topic or Core Subject',
    inputPlaceholder: 'e.g., How small ecommerce brands can double conversion rates with product video walkthroughs',
    secondaryLabel: 'Primary Target Keyword (Optional)',
    secondaryPlaceholder: 'e.g., ecommerce video marketing',
    toneOptions: ['High-CTR Curated', 'Direct Educational', 'Case Study Proof', 'Listicle / Breakdown'],
    systemInstruction:
      'You are a YouTube packaging strategist specializing in click-through rate and search intent. Output 10 numbered YouTube video titles under 68 characters each, grouped by angle (Search, Curiosity, Outcome) with brief rationale.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Generate 10 YouTube titles.\nTopic: ${topic}\nTarget Keyword: ${extra || 'None specified'}\nAngle/Tone: ${tone}`,
  },
  {
    id: 'description-generator',
    slug: 'description-generator',
    number: '02',
    name: 'AI YouTube Description Generator',
    shortName: 'Description Generator',
    category: 'SEO & Discovery',
    kind: 'text',
    description: 'Write structured YouTube descriptions with keyword-rich first two lines, chapter template, CTA links, and hashtags.',
    inputLabel: 'Video Title & Key Takeaways',
    inputPlaceholder: 'e.g., 5 B2B Lead Generation Systems That Actually Convert in 2026 — covering landing pages, YouTube funnels, and CRM follow-ups.',
    secondaryLabel: 'Offer or Link CTA (Optional)',
    secondaryPlaceholder: 'e.g., Free audit checklist at example.com/audit',
    toneOptions: ['Professional SaaS', 'Creator Conversational', 'Tutorial Step-by-Step'],
    systemInstruction:
      'Write a complete, publish-ready YouTube video description. Lead with a compelling 2-sentence above-the-fold hook containing primary keywords, followed by bulleted key takeaways, a timestamp placeholder block, business offer CTA, and 3-5 relevant hashtags.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Write a complete YouTube description.\nVideo Summary/Title: ${topic}\nOffer/CTA: ${extra || 'Subscribe and visit channel links'}\nTone: ${tone}`,
  },
  {
    id: 'tags-generator',
    slug: 'tags-generator',
    number: '03',
    name: 'AI YouTube Tags Generator',
    shortName: 'Tags Generator',
    category: 'SEO & Discovery',
    kind: 'text',
    description: 'Build a balanced set of long-tail, mid-tail, and branded YouTube tags within the 500-character limit.',
    inputLabel: 'Video Title or Niche Topic',
    inputPlaceholder: 'e.g., Notion project management workflow for solo consultants',
    secondaryLabel: 'Competitor or Related Topics (Optional)',
    secondaryPlaceholder: 'e.g., client portal, freelance systems, productivity',
    toneOptions: ['Long-Tail Search Focus', 'Broad Discovery Mix', 'Local / Regional Focus'],
    systemInstruction:
      'Generate a comma-separated list of 20-25 YouTube video tags staying under 480 total characters, plus a breakdown categorizing Primary Keywords, Long-Tail Questions, and Branded/Category Tags.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Generate YouTube tags.\nTopic: ${topic}\nRelated Topics: ${extra || 'N/A'}\nStrategy: ${tone}`,
  },
  {
    id: 'script-writer',
    slug: 'script-writer',
    number: '04',
    name: 'AI Video Script Writer',
    shortName: 'Video Script Writer',
    category: 'Scripts & Hooks',
    kind: 'text',
    description: 'Draft full-length retention-engineered YouTube scripts with hook, open loops, structured body, visual cues, and CTA.',
    inputLabel: 'Video Premise & Target Length',
    inputPlaceholder: 'e.g., 8-minute breakdown on how to price freelance retainer packages without losing clients',
    secondaryLabel: 'Key Points to Cover (Optional)',
    secondaryPlaceholder: 'e.g., tiered pricing, scope boundaries, renewal cadence',
    toneOptions: ['Authoritative Educator', 'Storytelling Documentary', 'Fast-Paced Analytical', 'Product Demo Walkthrough'],
    systemInstruction:
      'Write a production-ready YouTube script with clear sections: [0:00-0:30 Hook], [0:30-1:15 Context & Open Loop], [Main Teaching Sections with B-Roll/On-Screen Text cues], and [Outro & Business CTA]. Write natural spoken dialogue.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Write a full YouTube video script.\nPremise & Duration: ${topic}\nKey Points: ${extra || 'Use best-practice structure'}\nTone: ${tone}`,
  },
  {
    id: 'thumbnail-generator',
    slug: 'thumbnail-generator',
    number: '05',
    name: 'AI Thumbnail Image Generator',
    shortName: 'Thumbnail Generator',
    category: 'Visuals',
    kind: 'image',
    description: 'Create 16:9 high-contrast thumbnail backgrounds and overlay bold typography in the built-in Canvas Studio.',
    inputLabel: 'Video Title (Overlay Headline)',
    inputPlaceholder: 'e.g., 3 Pricing Mistakes Costing You Clients',
    secondaryLabel: 'Visual Scene Description',
    secondaryPlaceholder: 'e.g., Minimalist studio desk with dramatic side light, clean dark background space on the left for bold white text',
    toneOptions: ['Minimalist Editorial', 'High-Contrast Tech', 'Documentary Studio', 'Bold Business'],
    systemInstruction: 'Generate a clean, uncluttered 16:9 YouTube thumbnail background image.',
    buildPrompt: (topic, extra, tone, biz) =>
      `YouTube thumbnail background, 16:9 widescreen composition, ${tone} photography style, high contrast, uncluttered negative space for headline typography, inspired by "${topic}". Scene details: ${extra || 'modern creator studio lighting'}. Brand colors: ${biz?.brandColors || 'black, white, crimson red'}. No garbled text inside image.`,
  },
  {
    id: 'post-image-generator',
    slug: 'post-image-generator',
    number: '06',
    name: 'AI YouTube Post Image Generator',
    shortName: 'Post Image Generator',
    category: 'Visuals',
    kind: 'image',
    description: 'Design square 1:1 visual assets for YouTube Community tab updates, product launches, and channel announcements.',
    inputLabel: 'Post Headline or Announcement',
    inputPlaceholder: 'e.g., New Weekly Series Drops Every Thursday',
    secondaryLabel: 'Visual Style & Subject',
    secondaryPlaceholder: 'e.g., Clean editorial studio workspace with matte black equipment and crisp daylight',
    toneOptions: ['Clean Editorial', 'Product Spotlight', 'Studio Minimal'],
    systemInstruction: 'Generate a crisp 1:1 square graphic background for a YouTube Community post.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Square 1:1 editorial marketing visual for YouTube Community post, ${tone} aesthetic, clean composition around "${topic}". Scene: ${extra || 'modern brand studio photography'}. Brand palette: ${biz?.brandColors || 'obsidian black, crisp white, red accent'}. No distorted text.`,
  },
  {
    id: 'hashtag-generator',
    slug: 'hashtag-generator',
    number: '07',
    name: 'AI Hashtag Generator',
    shortName: 'Hashtag Generator',
    category: 'SEO & Discovery',
    kind: 'text',
    description: 'Generate targeted YouTube description hashtags and Shorts hashtags ranked by reach and niche specificity.',
    inputLabel: 'Video or Short Topic',
    inputPlaceholder: 'e.g., B2B SaaS onboarding tutorial for customer success teams',
    secondaryLabel: 'Campaign or Product Name (Optional)',
    secondaryPlaceholder: 'e.g., OnboardingPlaybook',
    toneOptions: ['Standard YouTube (3-5 Core)', 'YouTube Shorts Discovery', 'Brand & Product Launch'],
    systemInstruction:
      'Generate categorized YouTube hashtags: Top 3 Primary Video Hashtags (for above-title placement), 10 Niche Discovery Hashtags, and 5 Branded/Community Hashtags with brief guidance.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Generate YouTube hashtags.\nTopic: ${topic}\nCampaign/Product: ${extra || 'None'}\nMode: ${tone}`,
  },
  {
    id: 'channel-name-generator',
    slug: 'channel-name-generator',
    number: '08',
    name: 'AI Channel Name Generator',
    shortName: 'Channel Name Generator',
    category: 'Business & Community',
    kind: 'text',
    description: 'Brainstorm memorable, brandable YouTube channel names, @handles, and positioning taglines for your niche.',
    inputLabel: 'Channel Niche, Focus & Audience',
    inputPlaceholder: 'e.g., Practical AI automation tutorials for accounting firms and small business owners',
    secondaryLabel: 'Naming Style Preference (Optional)',
    secondaryPlaceholder: 'e.g., Short two-word brandable names, easy to spell',
    toneOptions: ['Modern Brandable', 'Authority / Studio', 'Founder-Led', 'Descriptive Search-Friendly'],
    systemInstruction:
      'Propose 12 distinct YouTube channel name concepts. For each, include: Channel Name, Suggested @Handle, 1-sentence Positioning Tagline, and Why It Works for the target audience.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Generate YouTube channel names and handles.\nNiche/Focus: ${topic}\nPreferences: ${extra || 'Memorable and authoritative'}\nStyle: ${tone}`,
  },
  {
    id: 'video-ideas-generator',
    slug: 'video-ideas-generator',
    number: '09',
    name: 'AI Video Ideas Generator',
    shortName: 'Video Ideas Generator',
    category: 'Planning',
    kind: 'text',
    description: 'Produce 10 high-potential video concepts mapped to search demand, viewer pain points, and product conversion.',
    inputLabel: 'Channel Theme or Business Goal',
    inputPlaceholder: 'e.g., Attracting architecture and interior design clients through behind-the-scenes project breakdowns',
    secondaryLabel: 'Audience Experience Level (Optional)',
    secondaryPlaceholder: 'e.g., Intermediate business owners',
    toneOptions: ['Evergreen Search Pillars', 'High-Share Case Studies', 'Beginner Foundations', 'Product & Offer Led'],
    systemInstruction:
      'Generate 10 actionable YouTube video ideas. For each idea provide: Working Title, Target Viewer Pain Point, Core Content Angle, Recommended Format (Tutorial/Case Study/Comparison), and Natural Offer CTA.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Generate 10 YouTube video ideas.\nTheme/Goal: ${topic}\nAudience Level: ${extra || 'Aligned with business profile'}\nFocus: ${tone}`,
  },
  {
    id: 'seo-optimizer',
    slug: 'seo-optimizer',
    number: '10',
    name: 'AI SEO Optimizer',
    shortName: 'SEO Optimizer',
    category: 'SEO & Discovery',
    kind: 'text',
    description: 'Audit and rewrite your existing title, description, and tags for stronger search ranking and browse CTR.',
    inputLabel: 'Current Video Title & Draft Description',
    inputPlaceholder: 'Paste your current title and description draft here...',
    secondaryLabel: 'Target Search Query',
    secondaryPlaceholder: 'e.g., best bookkeeping workflow for agencies',
    toneOptions: ['Search Ranking Priority', 'Browse & Suggested CTR Priority', 'Balanced Hybrid'],
    systemInstruction:
      'Perform a practical YouTube SEO audit. Provide: 1) Keyword Alignment Gaps, 2) 3 Improved Title Variations, 3) Optimized Opening Description Paragraph (first 200 characters), 4) Recommended Tag Cluster, and 5) Chapter Structure Suggestion.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Audit and optimize YouTube metadata.\nCurrent Draft:\n${topic}\n\nTarget Query: ${extra || 'Infer best query'}\nOptimization Priority: ${tone}`,
  },
  {
    id: 'content-calendar',
    slug: 'content-calendar',
    number: '11',
    name: 'AI Content Calendar',
    shortName: 'Content Calendar',
    category: 'Planning',
    kind: 'text',
    description: 'Build a structured 4-week publishing schedule balancing long-form videos, Shorts, and Community posts.',
    inputLabel: 'Monthly Campaign Theme & Cadence',
    inputPlaceholder: 'e.g., 2 long-form videos + 2 Shorts + 1 Community post per week focused on launching our Q2 CRM template',
    secondaryLabel: 'Starting Date or Month (Optional)',
    secondaryPlaceholder: 'e.g., Next Monday / 4 weeks',
    toneOptions: ['Steady Weekly Growth', 'Product Launch Sprint', 'Educational Authority Series'],
    systemInstruction:
      'Create a structured 4-week YouTube Content Calendar formatted clearly by Week and Day. Include Format (Long-Form / Short / Community), Working Title, Primary Keyword, Goal (Discovery / Nurture / Conversion), and Production Status.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Build a 4-week YouTube Content Calendar.\nTheme & Cadence: ${topic}\nTimeframe: ${extra || '4-week sprint'}\nStrategy: ${tone}`,
  },
  {
    id: 'shorts-script-writer',
    slug: 'shorts-script-writer',
    number: '12',
    name: 'AI YouTube Shorts Script Writer',
    shortName: 'Shorts Script Writer',
    category: 'Scripts & Hooks',
    kind: 'text',
    description: 'Write tight 30–60 second vertical Shorts scripts (text only) with 2-second hook, pacing beats, and loop ending.',
    inputLabel: 'Short Topic & Single Takeaway',
    inputPlaceholder: 'e.g., Why 80% of landing page hero headlines lose visitors in 3 seconds — and the 1-line fix',
    secondaryLabel: 'Target Duration & CTA (Optional)',
    secondaryPlaceholder: 'e.g., 45 seconds, pin comment CTA',
    toneOptions: ['Punchy 30s Insight', '45s Mini-Tutorial', '60s Myth vs Reality'],
    systemInstruction:
      'Write a text-only YouTube Shorts script under 140 spoken words. Format cleanly with: [0-2s Visual & Spoken Hook], [2-35s Rapid Value Beats with On-Screen Text cues], and [Final 5s Loop/Comment CTA].',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Write a YouTube Shorts text script.\nTopic: ${topic}\nDuration/CTA: ${extra || '45s with subscribe/comment CTA'}\nFormat: ${tone}`,
  },
  {
    id: 'business-promotion-post',
    slug: 'business-promotion-post',
    number: '13',
    name: 'AI Business Promotion Post Generator',
    shortName: 'Business Promotion',
    category: 'Business & Community',
    kind: 'text',
    description: 'Generate multi-channel promotional copy, YouTube sponsorship reads, and conversion CTAs tailored to your offers.',
    inputLabel: 'Product, Service, or Promotion Offer',
    inputPlaceholder: 'e.g., 20% launch offer on our Annual Financial Modeling Kit for startups',
    secondaryLabel: 'Preferred Call to Action',
    secondaryPlaceholder: 'e.g., Book Now / Shop Now / Learn More',
    toneOptions: ['Direct Conversion', 'Value-First Soft Pitch', 'YouTube Mid-Roll Sponsor Read'],
    systemInstruction:
      'Write a complete promotional kit containing: 1) 60-Second YouTube Mid-Roll Script, 2) Pinned Comment Promo Copy, 3) Community Tab Announcement, and 4) 3 High-Converting Call-to-Action variations.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Generate business promotion copy.\nOffer/Product: ${topic}\nCTA Focus: ${extra || 'Learn More'}\nStyle: ${tone}`,
  },
  {
    id: 'video-hook-generator',
    slug: 'video-hook-generator',
    number: '14',
    name: 'AI Video Hook Generator',
    shortName: 'Video Hook Generator',
    category: 'Scripts & Hooks',
    kind: 'text',
    description: 'Craft 8 scroll-stopping opening 15-second video hooks using proof, contrast, pattern interrupts, and stakes.',
    inputLabel: 'Video Title & Opening Premise',
    inputPlaceholder: 'e.g., How we cut client onboarding time from 14 days to 48 hours',
    secondaryLabel: 'Core Result or Proof Point (Optional)',
    secondaryPlaceholder: 'e.g., Tested across 24 agency accounts',
    toneOptions: ['Result-First Proof', 'Contrarian Question', 'Pain-Point Story', 'Fast Visual Demo'],
    systemInstruction:
      'Write 8 distinct opening 15-second YouTube video hooks. For each hook include: Hook Framework Name, Exact Spoken Opening Lines (30-45 words), and First-Frame Visual Direction.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Generate 8 opening video hooks.\nVideo Premise: ${topic}\nProof Point: ${extra || 'None provided'}\nStyle: ${tone}`,
  },
  {
    id: 'audience-engagement-post',
    slug: 'audience-engagement-post',
    number: '15',
    name: 'AI Audience Engagement Post Generator',
    shortName: 'Engagement Posts',
    category: 'Business & Community',
    kind: 'text',
    description: 'Create YouTube Community polls, Q&A prompts, behind-the-scenes updates, and comment triggers that boost replies.',
    inputLabel: 'Topic or Community Conversation Goal',
    inputPlaceholder: 'e.g., Ask subscribers which tutorial topic they want next week between email automation and YouTube funnels',
    secondaryLabel: 'Post Type (Optional)',
    secondaryPlaceholder: 'e.g., 4-option Poll + Pinned Question',
    toneOptions: ['Interactive Poll', 'Open Discussion Prompt', 'Behind-the-Scenes Update', 'Quiz / Challenge'],
    systemInstruction:
      'Generate 4 ready-to-publish YouTube Community engagement posts: a 4-option Poll, a Story/Question Prompt, a Pinned Video Comment Question, and a Behind-the-Scenes Teaser.',
    buildPrompt: (topic, extra, tone, biz) =>
      `Business Profile:\n${formatBusinessContext(biz)}\n\nTask: Generate YouTube audience engagement posts.\nTopic/Goal: ${topic}\nPost Format: ${extra || 'Poll and comment prompt'}\nTone: ${tone}`,
  },
];

export const DEFAULT_PLANS = [
  {
    id: 'free' as const,
    name: 'Free Plan',
    audience: 'For beginners & students',
    priceMonthly: 0,
    generationLimit: 25,
    projectLimit: 10,
    features: [
      '25 AI text generations per month',
      'Basic SEO & title/tag tools',
      'Up to 10 saved projects',
      'Browser Canvas Thumbnail Composer',
      'Manual YouTube upload workflow',
    ],
  },
  {
    id: 'pro' as const,
    name: 'Pro Plan',
    audience: 'For solo YouTubers & educators',
    priceMonthly: 19,
    generationLimit: 250,
    projectLimit: 100,
    features: [
      '250 AI generations per month',
      'AI thumbnail & community post images',
      'Advanced SEO optimizer & content calendar',
      'Up to 100 saved projects',
      'Direct YouTube OAuth publishing (when configured)',
    ],
  },
  {
    id: 'business' as const,
    name: 'Business Plan',
    audience: 'For agencies & brand channels',
    priceMonthly: 49,
    generationLimit: 2000,
    projectLimit: 1000,
    features: [
      '2,000 AI generations per month',
      'Full Business Promotion & CTA kit',
      'Unlimited-style 1,000 project workspace',
      'Replaceable custom AI provider support',
      'Priority channel analytics & export',
    ],
  },
];

export const DEFAULT_SITE_CONTENT = {
  heroHeadline: 'Run your entire YouTube business from one workspace.',
  heroSubheadline:
    'Generate search-aligned titles, full scripts, 16:9 thumbnails, promotional campaigns, and channel calendars calibrated automatically to your business profile.',
  primaryCtaLabel: 'Open AI Studio',
  announcementNote: 'Free-tier compatible AI architecture with YouTube Data API v3 OAuth readiness.',
};
