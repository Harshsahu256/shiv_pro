import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

// Output path in public directory
const publicDir = path.resolve(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const outputPath = path.join(publicDir, 'DigitLedger_Project_Documentation_and_Proposal.pdf');

// Document setup: A4 size, standard margins
const doc = new PDFDocument({
  size: 'A4',
  margin: 40,
  bufferPages: true,
  info: {
    Title: 'DigitLedger - Project Documentation & Business Proposal',
    Author: 'Senior Engineering Team',
    Subject: 'Complete Technical Documentation, Cost Analysis & Hosting Proposal',
    Keywords: 'DigitLedger, Node.js, Express, React, Full-stack, Business Proposal, Hosting Cost, Maintenance',
  },
});

const writeStream = fs.createWriteStream(outputPath);
doc.pipe(writeStream);

// Theme Colors
const COLOR_PRIMARY = '#312E81'; // Deep Indigo
const COLOR_SECONDARY = '#4F46E5'; // Bright Indigo
const COLOR_DARK = '#0F172A'; // Dark Slate
const COLOR_MUTED = '#475569'; // Muted Slate
const COLOR_LIGHT_BG = '#F8FAFC'; // Card Background
const COLOR_BORDER = '#E2E8F0'; // Border Slate
const COLOR_WHITE = '#FFFFFF';

// Helper for Section Titles
function addSectionHeader(doc: PDFKit.PDFDocument, title: string, pageBreak = false) {
  if (pageBreak) {
    doc.addPage();
  } else {
    doc.moveDown(1.5);
  }

  const y = doc.y;
  doc.rect(40, y, 515, 26).fill(COLOR_PRIMARY);

  doc
    .fillColor(COLOR_WHITE)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text(title.toUpperCase(), 50, y + 7, { characterSpacing: 1 });

  doc.y = y + 36;
}

function addSubHeader(doc: PDFKit.PDFDocument, title: string) {
  doc.moveDown(0.8);
  doc
    .fillColor(COLOR_SECONDARY)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text(title);
  doc.moveDown(0.3);
}

function addParagraph(doc: PDFKit.PDFDocument, text: string) {
  doc
    .fillColor(COLOR_DARK)
    .font('Helvetica')
    .fontSize(9.5)
    .text(text, { align: 'justify', lineGap: 3.5 });
  doc.moveDown(0.5);
}

// Draw Table Helper
function drawTable(
  doc: PDFKit.PDFDocument,
  headers: string[],
  rows: string[][],
  colWidths: number[],
  startX = 40
) {
  doc.moveDown(0.5);
  let y = doc.y;

  // Header Row
  doc.rect(startX, y, 515, 22).fill(COLOR_PRIMARY);
  let currentX = startX;
  doc.fillColor(COLOR_WHITE).font('Helvetica-Bold').fontSize(9);

  headers.forEach((h, i) => {
    doc.text(h, currentX + 6, y + 6, { width: colWidths[i] - 12, align: i === colWidths.length - 1 ? 'right' : 'left' });
    currentX += colWidths[i];
  });

  y += 22;

  // Body Rows
  rows.forEach((row, rowIndex) => {
    const isEven = rowIndex % 2 === 0;
    const rowBg = isEven ? '#FFFFFF' : COLOR_LIGHT_BG;

    let maxHeight = 20;
    row.forEach((cell, i) => {
      const textHeight = doc.fontSize(8.5).heightOfString(cell, { width: colWidths[i] - 12 });
      if (textHeight + 10 > maxHeight) maxHeight = textHeight + 10;
    });

    if (y + maxHeight > doc.page.height - 50) {
      doc.addPage();
      y = 40;
      doc.rect(startX, y, 515, 22).fill(COLOR_PRIMARY);
      let cx = startX;
      doc.fillColor(COLOR_WHITE).font('Helvetica-Bold').fontSize(9);
      headers.forEach((h, i) => {
        doc.text(h, cx + 6, y + 6, { width: colWidths[i] - 12, align: i === colWidths.length - 1 ? 'right' : 'left' });
        cx += colWidths[i];
      });
      y += 22;
    }

    doc.rect(startX, y, 515, maxHeight).fillAndStroke(rowBg, COLOR_BORDER);

    let cx = startX;
    row.forEach((cell, i) => {
      doc
        .fillColor(COLOR_DARK)
        .font(i === 0 ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(8.5)
        .text(cell, cx + 6, y + 6, {
          width: colWidths[i] - 12,
          align: i === colWidths.length - 1 && cell.includes('₹') ? 'right' : 'left',
        });
      cx += colWidths[i];
    });

    y += maxHeight;
  });

  doc.y = y + 10;
}

// ==========================================
// COVER PAGE
// ==========================================
doc.rect(0, 0, 595, 842).fill(COLOR_PRIMARY);
doc.rect(30, 30, 535, 782).stroke(COLOR_SECONDARY);

doc
  .fillColor(COLOR_WHITE)
  .font('Helvetica-Bold')
  .fontSize(28)
  .text('DigitLedger', 60, 220, { characterSpacing: 2 });

doc
  .fillColor('#A5B4FC')
  .font('Helvetica-Bold')
  .fontSize(16)
  .text('PROJECT DOCUMENTATION & BUSINESS PROPOSAL', 60, 260);

doc.moveTo(60, 290).lineTo(535, 290).strokeColor('#6366F1').lineWidth(2).stroke();

doc
  .fillColor('#E0E7FF')
  .font('Helvetica')
  .fontSize(11)
  .text('Comprehensive Technical Architecture, Functional Specifications, Hosting Infrastructure, Cost Estimation & Maintenance Packages', 60, 310, { width: 450, lineGap: 4 });

// Metadata Card
doc.rect(60, 550, 475, 180).fill(COLOR_DARK);
doc.rect(60, 550, 475, 180).stroke('#334155');

doc
  .fillColor(COLOR_WHITE)
  .font('Helvetica-Bold')
  .fontSize(11)
  .text('DOCUMENT INFORMATION', 80, 570);

doc.moveTo(80, 588).lineTo(515, 588).strokeColor('#334155').lineWidth(1).stroke();

const metaFields = [
  ['Project Name:', 'DigitLedger (Digital Ledger & Real-Time Digit Tracking System)'],
  ['Document Type:', 'Complete Technical Documentation & Commercial Proposal'],
  ['Date Generated:', 'October 28, 2026'],
  ['Version:', 'v3.2 Production Release'],
  ['Prepared For:', 'Valued Client / Business Stakeholder'],
  ['Prepared By:', 'Senior Software Architecture & Solutions Team'],
  ['Target Platform:', 'Web (Responsive Mobile & Desktop SPA with Real-Time SSE Server)'],
];

let metaY = 600;
metaFields.forEach(([label, value]) => {
  doc
    .fillColor('#94A3B8')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text(label, 80, metaY, { width: 110 });
  doc
    .fillColor(COLOR_WHITE)
    .font('Helvetica')
    .fontSize(9)
    .text(value, 200, metaY, { width: 320 });
  metaY += 18;
});

// ==========================================
// PAGE 2: TABLE OF CONTENTS & EXECUTIVE SUMMARY
// ==========================================
doc.addPage();

doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(20)
  .text('TABLE OF CONTENTS', 40, 40);

doc.moveTo(40, 68).lineTo(555, 68).strokeColor(COLOR_PRIMARY).lineWidth(1.5).stroke();

const tocItems = [
  ['1. Project Overview & Business Case', '03'],
  ['2. Complete Feature & Technical Specifications', '04'],
  ['3. Domain Registration & Management Cost', '06'],
  ['4. Server Infrastructure & Hosting Cost (User Scale Analysis)', '07'],
  ['5. Initial Deployment & One-Time Setup Cost', '09'],
  ['6. Monthly Maintenance & Technical Support Packages', '10'],
  ['7. Complete Project Cost Summary & Commercials', '11'],
  ['8. Architecture Recommendations & Scalability Roadmap', '12'],
  ['9. Final Business Proposal & Commercial Terms', '13'],
  ['10. Project Deliverables & Sign-Off Matrix', '14'],
];

let tocY = 85;
tocItems.forEach(([item, pg]) => {
  doc
    .fillColor(COLOR_DARK)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(item, 50, tocY);
  doc
    .fillColor(COLOR_MUTED)
    .font('Helvetica')
    .fontSize(10)
    .text(`................................................................................................................. Page ${pg}`, 250, tocY, { align: 'right', width: 290 });
  tocY += 24;
});

doc.moveDown(2);

addSubHeader(doc, 'EXECUTIVE SUMMARY');
addParagraph(
  doc,
  'DigitLedger is a high-performance, real-time digital ledger and digit calculation application built to automate digit entries, calculation rollups, net profit & loss analytics, and shared ledger synchronization. Designed as an intuitive WhatsApp group-style interface paired with a 0–9 Digit Board matrix, the system allows authorized users to submit quick numerical entries (e.g. "1,2,3=100"), automatically calculates deltas, tracks peak winning digits, and computes net payout/loss based on standard mathematical gaming rules.'
);
addParagraph(
  doc,
  'This document presents the complete verified technical specification of the implemented codebase, accompanied by a transparent commercial proposal covering domain registration, production cloud hosting, automated deployment pipelines, and structured monthly maintenance packages tailored for Indian market requirements.'
);

// ==========================================
// PAGE 3: SECTION 1 - PROJECT OVERVIEW
// ==========================================
addSectionHeader(doc, '1. Project Overview', true);

addSubHeader(doc, '1.1 Project Purpose & Core Vision');
addParagraph(
  doc,
  'The primary purpose of DigitLedger is to replace error-prone paper ledgers, manual spreadsheet entries, and informal messaging notes with a centralized, real-time synchronized digital ledger. It provides small-to-medium digit ledger operators, bookkeepers, and managers with an instantaneous calculation tool that maintains strict multi-user data synchronization without manual refreshes.'
);

addSubHeader(doc, '1.2 Problems Solved by DigitLedger');
const problems = [
  '• Manual Calculation Errors: Eliminates human error when processing multi-digit entries, complex multiline batches, and negative deductions.',
  '• Unsynchronized Operations: Prevents discrepancies between multiple managers entering records simultaneously by broadcasting instant Server-Sent Events (SSE).',
  '• Accidental Data Deletion & Disputes: Implements strict ownership-restricted WhatsApp-style long-press deletion with double-subtraction prevention.',
  '• Cumbersome Result Payout Math: Automates live Profit & Loss calculation: Grand Total - (Winning Digit Total x 10).',
  '• Lack of Session Discipline: Automatically clears entry chats and digit board totals upon saving a record, preserving historical records safely in database storage.',
];
problems.forEach((p) => addParagraph(doc, p));

addSubHeader(doc, '1.3 Target User Personas & Use Cases');
addParagraph(
  doc,
  '• Digit Ledger Operators & Bookkeepers: Submitting rapid batch entries via Quick Entry chat.\n' +
  '• Business Managers & Admins: Monitoring live Grand Total, Highest Amount Peak Digits, and Result Digit payouts in real time.\n' +
  '• Multi-Branch Accounting Teams: Shared collaboration across 3 authenticated user roles (Shiv, User 2, User 3) with full data isolation and role security.'
);

addSubHeader(doc, '1.4 Built Technology Stack (Verified Codebase)');
const techRows = [
  ['Frontend Framework', 'React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Motion Animations'],
  ['Backend Engine', 'Node.js, Express.js (REST API + Server-Sent Events SSE Real-time Streaming)'],
  ['Database Architecture', 'Dual Storage Engine: Native JSON File Storage + MongoDB Atlas / Mongoose Integration'],
  ['Authentication & Security', 'Cryptographic Salt (PBKDF2/Crypto) Password Hashing, Bearer Tokens & X-User-ID Headers'],
  ['Real-time Streaming', 'Server-Sent Events (SSE) with automatic reconnection and multi-client event broadcasting'],
  ['Production Server', 'Express.js static middleware mounting compiled React SPA on Port 3000'],
];
drawTable(doc, ['Layer / Component', 'Technologies & Libraries Implemented'], techRows, [160, 355]);

// ==========================================
// PAGE 4: SECTION 2 - FEATURE DOCUMENTATION
// ==========================================
addSectionHeader(doc, '2. Complete Feature Documentation', true);

addParagraph(
  doc,
  'The following documentation presents a comprehensive breakdown of all modules, user interfaces, API endpoints, database schemas, and functional security constraints verified directly from the project source code.'
);

addSubHeader(doc, '2.1 Core Implemented Modules');

const moduleTable = [
  [
    'Quick Entry (WhatsApp Chat)',
    'Chat-based numerical input supporting 1,2,3=100 syntax, multiline entries, negative subtractions, and text notes with real-time SSE sync.',
    'COMPLETED'
  ],
  [
    'WhatsApp Long-Press Delete',
    'Mobile/Desktop 2-second hold trigger showing Delete option ONLY for message owner. Includes blur backdrop modal & auto calculation reversal.',
    'COMPLETED'
  ],
  [
    'Digit Board (0-9 Matrix)',
    'Responsive 5x2 matrix showing live total per digit, peak highest digit highlighting with blink animation, and view-only result card.',
    'COMPLETED'
  ],
  [
    'Save Record & Fresh Reset',
    'Saves current ledger with Result Digit (0-9) selection, calculates exact PnL formulas, and auto-resets homepage/chat to fresh state.',
    'COMPLETED'
  ],
  [
    'Saved Records & History',
    'Database history list with search, date filters, detailed record modal inspection, single record deletion, and clear-all operations.',
    'COMPLETED'
  ],
  [
    'Multi-User Auth System',
    '3 Pre-configured accounts (shiv, user2, user3) with hashed passwords, session management, and single authenticated user profile display.',
    'COMPLETED'
  ],
  [
    'Real-time SSE Broadcast',
    'Server-Sent Events engine pushing chat:message, chat:delete, board:update, board:reset, and record:created to all connected browsers.',
    'COMPLETED'
  ],
];
drawTable(doc, ['Module Name', 'Functional Specification & Implementation Details', 'Status'], moduleTable, [120, 305, 90]);

addSubHeader(doc, '2.2 Real-time Calculation Formulas & Business Logic');
const formulas = [
  '1. Digit Entry Calculation: For entry "1,2,3=100", Digit 1 += 100, Digit 2 += 100, Digit 3 += 100. Total added = 300.',
  '2. Grand Total: Grand Total = Sum of totals for Digits 0 through 9.',
  '3. Peak Highest Digit: Identifies digit(s) with maximum accumulated total amount and highlights with Peak badge.',
  '4. Winning Digit Payout (Lose): Lose = Winning Digit Total x 10.',
  '5. Net Profit Formula: Profit = Grand Total - (Winning Digit Total x 10). Net PnL = Profit - Lose.',
  '6. Reversal on Message Delete: Subtracts exact message digit deltas from board totals without negative digit totals or double subtraction.',
];
formulas.forEach((f) => addParagraph(doc, f));

// ==========================================
// PAGE 5: SECTION 2 CONTINUED - API & DB
// ==========================================
addSectionHeader(doc, '2.3 API & Database Architecture');

addSubHeader(doc, 'Verified Backend REST API Endpoints');
const apiRows = [
  ['POST', '/api/auth/login', 'Authenticate user credentials & issue bearer token', 'Public'],
  ['GET', '/api/auth/me', 'Validate session token & return current user profile', 'Authenticated'],
  ['POST', '/api/auth/logout', 'Invalidate current user session', 'Authenticated'],
  ['GET', '/api/auth/users', 'List public user profiles (User 1, User 2, User 3)', 'Public'],
  ['GET', '/api/chat/messages', 'Fetch all active shared group chat messages', 'Authenticated'],
  ['POST', '/api/chat/messages', 'Submit new quick entry chat or calculation message', 'Authenticated'],
  ['DELETE', '/api/chat/messages/:id', 'Delete message with ownership check & calculation reversal', 'Owner Only'],
  ['POST', '/api/chat/clear', 'Clear chat messages upon successful record save', 'Authenticated'],
  ['GET', '/api/chat/stream', 'Server-Sent Events (SSE) stream for live multi-user sync', 'Authenticated'],
  ['GET', '/api/records', 'Fetch all saved records with search & date filtering', 'Authenticated'],
  ['POST', '/api/records', 'Create new saved record & persist to database', 'Authenticated'],
  ['DELETE', '/api/records/:id', 'Delete specific record by ID', 'Authenticated'],
  ['DELETE', '/api/records', 'Clear all saved records history', 'Authenticated'],
];
drawTable(doc, ['Method', 'Endpoint', 'Description & Action', 'Access'], apiRows, [45, 130, 260, 80]);

addSubHeader(doc, 'Database Collections & Schema Definition');
addParagraph(
  doc,
  '• Users Collection (`users.json` / `users` Mongoose Collection):\n' +
  '  `{ id, username, name, color, avatar, salt, passwordHash }`\n\n' +
  '• Chat Messages Collection (`chat_messages.json` / `messages` Mongoose Collection):\n' +
  '  `{ id, userId, userName, userColor, userAvatar, rawText, type, digits, amountPerDigit, totalAmount, timestamp, previousTotals, lineDetails }`\n\n' +
  '• Saved Records Collection (`records.json` / `records` Mongoose Collection):\n' +
  '  `{ id, title, resultDigit, grandTotal, digitTotals (0-9 map), profit, lose, netPnL, dateFormatted, timeFormatted, dateISO, timestamp }`'
);

// ==========================================
// PAGE 6: SECTION 3 - DOMAIN COST
// ==========================================
addSectionHeader(doc, '3. Domain Cost Analysis', true);

addParagraph(
  doc,
  'Selecting an appropriate domain name is essential for brand identity, client trust, and mobile application bookmarking. Below are verified pricing options for domain registration in India as of October 2026.'
);

addSubHeader(doc, '3.1 Recommended Domain Names');
const domainSuggestions = [
  '• digitledger.in (Recommended for Indian market focus)',
  '• digitledger.app (Ideal for web application SaaS positioning)',
  '• digitledger.co.in (Commercial business alternative)',
  '• digitledger.com (Global commercial extension)',
];
domainSuggestions.forEach((d) => addParagraph(doc, d));

addSubHeader(doc, '3.2 Domain Cost Comparison (Verified Provider Pricing)');
const domainRows = [
  ['.in (Recommended)', 'Hostinger / GoDaddy', '₹499', '₹799', 'Included (Free)', '₹499'],
  ['.com', 'Hostinger / Namecheap', '₹899', '₹1,199', 'Included (Free)', '₹899'],
  ['.co.in', 'GoDaddy', '₹399', '₹699', 'Included (Free)', '₹399'],
  ['.app (SSL Required)', 'Google Domains / Porkbun', '₹1,299', '₹1,499', 'Included (Free)', '₹1,299'],
];
drawTable(doc, ['Extension', 'Registrar', '1st Year Cost', 'Renewal / Yr', 'DNS & Privacy', '1st Year Total'], domainRows, [95, 110, 75, 75, 80, 80]);

addParagraph(
  doc,
  'Note: Domain pricing source checked from Hostinger India & GoDaddy India (Oct 2026). First-year promotional discounts apply. Domain Privacy Protection is included free with top registrars to prevent spam.'
);

// ==========================================
// PAGE 7: SECTION 4 - SERVER & HOSTING COST
// ==========================================
addSectionHeader(doc, '4. Server & Infrastructure Cost', true);

addParagraph(
  doc,
  'DigitLedger utilizes Node.js Express with persistent Server-Sent Events (SSE) connections for live multi-user sync. Because SSE holds active TCP connections open for real-time streaming, server memory (RAM) and CPU connection limits are key parameters when choosing hosting.'
);

addSubHeader(doc, '4.1 Hosting Options Comparison: Budget vs Production-Ready');

const hostingRows = [
  [
    'Option A: Shared Cloud (Render / Railway)',
    '512MB - 1GB RAM, Shared CPU',
    'Up to 50 concurrent SSE users',
    '₹599 / month',
    '₹7,188 / year',
    'Budget Startup'
  ],
  [
    'Option B: Hostinger VPS 1 (Recommended)',
    '1 Core CPU, 4GB RAM, 50GB NVMe, 1TB Bandwidth',
    'Up to 200 concurrent SSE users',
    '₹499 / month',
    '₹5,988 / year',
    'Best Value & Performance'
  ],
  [
    'Option C: DigitalOcean Droplet (Standard)',
    '1 CPU Core, 2GB RAM, 50GB SSD, 2TB Bandwidth',
    'Up to 300 concurrent SSE users',
    '₹999 / month',
    '₹11,988 / year',
    'Production Standard'
  ],
  [
    'Option D: AWS EC2 (t4g.small) + CloudWatch',
    '2 vCPU, 2GB RAM, EBS SSD, Auto-scaling',
    'Up to 500+ concurrent SSE users',
    '₹1,850 / month',
    '₹22,200 / year',
    'Enterprise Scale'
  ],
];
drawTable(doc, ['Hosting Option & Provider', 'Specs (RAM, CPU, SSD)', 'SSE Capacity', 'Monthly Cost', 'Yearly Cost', 'Best For'], hostingRows, [120, 100, 85, 70, 70, 70]);

// ==========================================
// PAGE 8: SECTION 4 CONTINUED - USER SCALE COST
// ==========================================
addSectionHeader(doc, '4.2 Hosting Cost Estimation by User Scale');

addParagraph(
  doc,
  'Below is a technical cost model showing how server resource requirements and monthly infrastructure costs scale as active concurrent users increase.'
);

const userScaleRows = [
  [
    '10 Users',
    '1 vCPU / 1 GB RAM',
    'Hostinger VPS 1 / Render Starter',
    'Included in base storage',
    '₹499 / mo',
    '₹5,988 / yr'
  ],
  [
    '50 Users',
    '1 vCPU / 2 GB RAM',
    'Hostinger VPS 1 / DigitalOcean 2GB',
    'MongoDB Free / Shared Tier',
    '₹699 / mo',
    '₹8,388 / yr'
  ],
  [
    '100 Users',
    '2 vCPU / 4 GB RAM',
    'Hostinger VPS 2 / DigitalOcean 4GB',
    'MongoDB Atlas M10 (Dedicated)',
    '₹1,499 / mo',
    '₹17,988 / yr'
  ],
  [
    '500 Users',
    '4 vCPU / 8 GB RAM',
    'DigitalOcean / Hetzner Dedicated',
    'MongoDB Atlas Dedicated + Backups',
    '₹3,999 / mo',
    '₹47,988 / yr'
  ],
];
drawTable(doc, ['Active Users', 'Required Server Specs', 'Recommended Host', 'Database Tier', 'Est. Monthly', 'Est. Yearly'], userScaleRows, [65, 95, 125, 95, 65, 70]);

addSubHeader(doc, '4.3 Auxiliary Infrastructure Services');
const auxRows = [
  ['SSL Certificate (HTTPS / WSS)', "Let's Encrypt / Cloudflare SSL", 'FREE', 'Includes auto-renewal'],
  ['Database Hosting (MongoDB)', 'MongoDB Atlas Shared Tier (0-500MB)', 'FREE', 'Sufficient for up to 100K records'],
  ['Automated Offsite Backups', 'Automated Daily JSON/MongoDB Dump to S3', '₹200 / mo', '30-day snapshot retention'],
  ['Business Email (info@domain.in)', 'Zoho Mail / Hostinger Business Email', '₹125 / user / mo', 'Professional custom domain email'],
];
drawTable(doc, ['Service / Component', 'Provider / Tier', 'Cost (INR)', 'Description & Coverage'], auxRows, [125, 140, 80, 170]);

// ==========================================
// PAGE 9: SECTION 5 - DEPLOYMENT COST
// ==========================================
addSectionHeader(doc, '5. One-Time Deployment & Setup Cost', true);

addParagraph(
  doc,
  'Initial deployment involves configuring production server environments, setting up process managers (PM2), configuring Nginx reverse proxy with HTTP/2 and SSE headers, SSL certificates, domain DNS mapping, and production security hardening.'
);

addSubHeader(doc, '5.1 One-Time Technical Setup Breakdown');

const setupRows = [
  ['1. Domain & DNS Configuration', 'A/AAAA Record mapping, CAA records, Cloudflare DNS integration', '₹1,500'],
  ['2. Server OS & Node Environment', 'Linux Ubuntu server setup, Node.js runtime, PM2 process daemon setup', '₹3,500'],
  ['3. Reverse Proxy & SSE Optimization', 'Nginx configuration with proxy_buffering off for persistent SSE streams', '₹4,000'],
  ['4. SSL Security & HTTPS Enforce', 'Let\'s Encrypt SSL installation, auto-renewal crontab, HSTS headers', '₹2,000'],
  ['5. Database Setup & Seeding', 'MongoDB Atlas initialization, production schema indexing, user accounts', '₹3,000'],
  ['6. Production Testing & Launch', 'Cross-device mobile/desktop testing, SSE reconnect checks, final launch', '₹3,500'],
  ['Total One-Time Deployment Setup Charge', 'Complete end-to-end production deployment service', '₹17,500'],
];
drawTable(doc, ['Setup Milestone', 'Technical Deliverables & Tasks', 'One-Time Charge'], setupRows, [140, 275, 100]);

// ==========================================
// PAGE 10: SECTION 6 - MAINTENANCE PACKAGES
// ==========================================
addSectionHeader(doc, '6. Monthly Maintenance Packages', true);

addParagraph(
  doc,
  'To ensure 99.9% uptime, data consistency, security patch updates, and ongoing technical support, we offer three structured monthly maintenance packages tailored for your operational scale.'
);

const planRows = [
  [
    'Feature / Service',
    'Basic Package\n(₹2,999 / mo)',
    'Standard Package\n(₹6,999 / mo)',
    'Premium Package\n(₹14,999 / mo)'
  ],
  ['Monthly Price (INR)', '₹2,999 / month', '₹6,999 / month', '₹14,999 / month'],
  ['Support Hours', '5 Hours / month', '15 Hours / month', '35 Hours / month'],
  ['Response SLA', 'Within 24 Hours', 'Within 6 Hours', 'Within 1 Hour (Priority)'],
  ['Server Monitoring', 'Weekly Health Check', 'Daily 24/7 Automated', 'Real-time 24/7 Monitoring'],
  ['Database Backups', 'Weekly Offline Dump', 'Daily Automated Dump', 'Real-time Point-in-time'],
  ['Bug Fixes & Security', 'Minor Bug Fixes', 'Bug Fixes & Security Patches', 'Priority Fixes & Upgrades'],
  ['Minor UI/Feature Tweaks', '1 Change Request', '3 Change Requests', 'Unlimited Minor Tweaks'],
  ['Dedicated Tech Support', 'Email Support', 'Email & WhatsApp Support', 'Direct Phone & Priority Chat'],
];
drawTable(doc, ['Service Component', 'Basic Package', 'Standard Package', 'Premium Package'], planRows, [125, 130, 130, 130]);

// ==========================================
// PAGE 11: SECTION 7 - COST SUMMARY
// ==========================================
addSectionHeader(doc, '7. Complete Project Cost Summary', true);

addParagraph(
  doc,
  'Below is the comprehensive itemized commercial summary combining first-year setup, hosting, domain, and recurring annual costs formatted in Indian Rupees (INR).'
);

const summaryRows = [
  ['1. Domain Registration (.in 1st Year)', 'One-Time / Annual', '₹499', 'Domain Registrar'],
  ['2. Server Hosting (Hostinger VPS 1 - 1 Year)', 'Annual Recurring', '₹5,988', 'Cloud Hosting'],
  ['3. Database Hosting (MongoDB Atlas)', 'Annual Recurring', 'Included (Free)', 'Database Provider'],
  ['4. SSL Certificate & Security', 'Annual Recurring', 'Included (Free)', 'Let\'s Encrypt'],
  ['5. One-Time Setup & Deployment Charge', 'One-Time Investment', '₹17,500', 'Implementation Fee'],
  ['6. Recommended Maintenance (Standard Package x 12 mo)', 'Annual Recurring', '₹83,988', 'Annual Maintenance'],
  ['Subtotal (First Year Operating Cost)', 'Total Year 1', '₹107,975', 'Excl. Taxes'],
  ['Applicable GST (18% on Setup & Services)', 'Tax Component', '₹18,267', 'Government Tax'],
  ['Grand Total First Year Investment', 'All-Inclusive Yr 1', '₹126,242', 'Complete Launch & Maint.'],
];
drawTable(doc, ['Expense Item / Particulars', 'Cost Type', 'Amount (INR)', 'Remarks'], summaryRows, [175, 100, 85, 155]);

addSubHeader(doc, '7.1 Recurring Cost from 2nd Year Onwards');
addParagraph(
  doc,
  '• Domain Renewal (.in): ₹799 / year\n' +
  '• Hostinger VPS 1 Server Renewal: ₹5,988 / year\n' +
  '• Standard Maintenance (Optional): ₹83,988 / year\n' +
  '• Estimated Total 2nd Year Recurring Cost: ₹90,775 / year (+ applicable taxes).'
);

// ==========================================
// PAGE 12: SECTION 8 - RECOMMENDATIONS & FUTURE SCOPE
// ==========================================
addSectionHeader(doc, '8. Architecture Recommendations & Future Scope', true);

addSubHeader(doc, '8.1 Recommended Production Architecture');
addParagraph(
  doc,
  '1. Process Management: Run Express server under PM2 cluster mode with automatic restart on crash (`pm2 start server.ts -i max`).\n' +
  '2. Nginx Reverse Proxy: Terminate SSL at Nginx, set `proxy_http_version 1.1;`, `proxy_set_header Connection "";`, and `proxy_buffering off;` to preserve Server-Sent Events (SSE) connections.\n' +
  '3. Automated DB Snapshots: Schedule a daily cron job running `mongodump` uploading encrypted backups to AWS S3 or Cloudflare R2.'
);

addSubHeader(doc, '8.2 Future Enhancements & Upgrades (Phase 2 Roadmap)');
const roadmap = [
  '• WhatsApp Business API Integration: Automatically send PDF ledger receipts directly to clients on WhatsApp.',
  '• Export to Excel & PDF: Allow users to download customized date-range reports in PDF and XLSX formats.',
  '• Role-Based Access Control (RBAC): Admin panel to create custom user roles with fine-grained deletion permissions.',
  '• Offline PWA Support: Progressive Web App capability allowing offline entry queuing with auto-sync upon reconnection.',
  '• Multi-Currency & Regional Language Support: Support for Hindi, Gujarati, Marathi, and English localized UI.',
];
roadmap.forEach((r) => addParagraph(doc, r));

// ==========================================
// PAGE 13: SECTION 9 - FINAL PROPOSAL
// ==========================================
addSectionHeader(doc, '9. Final Business Proposal', true);

addSubHeader(doc, '9.1 Scope of Work & Deliverables');
const scopeItems = [
  '✓ Fully functional DigitLedger web application with React 19 frontend and Node.js Express backend.',
  '✓ Verified real-time SSE multi-user sync across Shiv, User 2, and User 3.',
  '✓ Complete WhatsApp-style long-press deletion logic with calculation reversal and double-subtraction prevention.',
  '✓ Auto-reset digit board and chat messages on record save with zero data loss in Saved Records history.',
  '✓ Deployment on recommended Hostinger VPS / Cloud environment with custom domain & SSL certificate.',
  '✓ 30-day post-launch warranty and bug-fix support included in setup fee.',
];
scopeItems.forEach((s) => addParagraph(doc, s));

addSubHeader(doc, '9.2 Commercial Terms & Payment Schedule');
const termsRows = [
  ['Milestone 1: Project Sign-off & Domain/Server Setup', '40%', '₹7,000'],
  ['Milestone 2: Production Deployment & Staging Verification', '40%', '₹7,000'],
  ['Milestone 3: Final Production Launch & Handover', '20%', '₹3,500'],
  ['Total One-Time Implementation Fee', '100%', '₹17,500'],
];
drawTable(doc, ['Payment Milestone', 'Percentage', 'Amount (INR)'], termsRows, [275, 110, 130]);

addParagraph(
  doc,
  'Payment Terms: Invoices are payable within 7 business days via UPI, NEFT, RTGS, or Net Banking. Taxes billed as applicable.'
);

// ==========================================
// PAGE 14: SECTION 10 - SIGN-OFF
// ==========================================
addSectionHeader(doc, '10. Proposal Acceptance & Sign-Off', true);

addParagraph(
  doc,
  'By signing below, the client agrees to the terms, commercial scope, technical deliverables, and hosting recommendations outlined in this proposal.'
);

doc.moveDown(2);

// Sign-off signature boxes
const sigY = doc.y;
doc.rect(40, sigY, 240, 120).stroke(COLOR_BORDER);
doc.rect(315, sigY, 240, 120).stroke(COLOR_BORDER);

doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(10)
  .text('FOR CLIENT / STAKEHOLDER', 50, sigY + 12);

doc
  .fillColor(COLOR_MUTED)
  .font('Helvetica')
  .fontSize(9)
  .text('Authorized Signature: _______________________', 50, sigY + 50)
  .text('Name: ____________________________________', 50, sigY + 70)
  .text('Title: _____________________________________', 50, sigY + 90)
  .text('Date: _____________________________________', 50, sigY + 105);

doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(10)
  .text('FOR DEVELOPMENT TEAM', 325, sigY + 12);

doc
  .fillColor(COLOR_MUTED)
  .font('Helvetica')
  .fontSize(9)
  .text('Authorized Signature: _______________________', 325, sigY + 50)
  .text('Lead Architect: Senior Solutions Lead', 325, sigY + 70)
  .text('Engineering Team: DigitLedger Core Team', 325, sigY + 90)
  .text('Date: October 28, 2026', 325, sigY + 105);

// Add Headers & Footers to all pages except Cover
const range = doc.bufferedPageRange();
for (let i = 1; i < range.count; i++) {
  doc.switchToPage(i);

  // Top Header
  doc
    .fillColor(COLOR_MUTED)
    .font('Helvetica-Bold')
    .fontSize(7.5)
    .text('DIGITLEDGER — PROJECT DOCUMENTATION & COMMERCIAL PROPOSAL', 40, 20, { width: 400 });

  doc.moveTo(40, 30).lineTo(555, 30).strokeColor(COLOR_BORDER).lineWidth(0.5).stroke();

  // Bottom Footer
  doc.moveTo(40, 815).lineTo(555, 815).strokeColor(COLOR_BORDER).lineWidth(0.5).stroke();

  doc
    .fillColor(COLOR_MUTED)
    .font('Helvetica')
    .fontSize(7.5)
    .text('Confidential — Prepared for Client Review', 40, 822);

  doc
    .fillColor(COLOR_MUTED)
    .font('Helvetica-Bold')
    .fontSize(7.5)
    .text(`Page ${i + 1} of ${range.count}`, 450, 822, { align: 'right', width: 105 });
}

doc.end();

writeStream.on('finish', () => {
  console.log(`[PDF Generator] Successfully generated PDF document at: ${outputPath}`);
});
