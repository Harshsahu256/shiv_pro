import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

// Output paths in public and dist directories
const publicDir = path.resolve(process.cwd(), 'public');
const distDir = path.resolve(process.cwd(), 'dist');

[publicDir, distDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const fileName = 'Dolphix_Pricing_Proposal.pdf';
const publicPath = path.join(publicDir, fileName);
const distPath = path.join(distDir, fileName);

// Initialize PDF Document (A4 size, standard 40pt margins)
const doc = new PDFDocument({
  size: 'A4',
  margin: 40,
  bufferPages: true,
  info: {
    Title: 'Dolphix - Professional Project Pricing Proposal',
    Author: 'Development & Solutions Team',
    Subject: 'Project Pricing, Hosting & Maintenance Proposal for Dolphix',
    Keywords: 'Dolphix, Pricing Proposal, App Development, Domain, Hosting, Maintenance',
  },
});

const streamPublic = fs.createWriteStream(publicPath);
doc.pipe(streamPublic);

// Theme Colors
const COLOR_PRIMARY = '#1E3A8A'; // Deep Navy Blue
const COLOR_SECONDARY = '#2563EB'; // Royal Blue
const COLOR_ACCENT = '#059669'; // Emerald Green Accent
const COLOR_DARK = '#0F172A'; // Dark Slate Text
const COLOR_MUTED = '#475569'; // Muted Slate
const COLOR_LIGHT_BG = '#F8FAFC'; // Light Background Card
const COLOR_BORDER = '#CBD5E1'; // Soft Border
const COLOR_WHITE = '#FFFFFF';

// Helper for Card Boxes
function drawCard(doc: PDFKit.PDFDocument, x: number, y: number, width: number, height: number, bgColor = COLOR_LIGHT_BG, borderColor = COLOR_BORDER) {
  doc.rect(x, y, width, height).fillAndStroke(bgColor, borderColor);
}

// Table Helper
function drawSimpleTable(
  doc: PDFKit.PDFDocument,
  headers: string[],
  rows: string[][],
  colWidths: number[],
  startX = 40
) {
  let y = doc.y;

  // Header Row
  doc.rect(startX, y, 515, 24).fill(COLOR_PRIMARY);
  let cx = startX;
  doc.fillColor(COLOR_WHITE).font('Helvetica-Bold').fontSize(9);

  headers.forEach((h, i) => {
    doc.text(h, cx + 8, y + 7, { width: colWidths[i] - 16, align: i >= colWidths.length - 2 ? 'right' : 'left' });
    cx += colWidths[i];
  });

  y += 24;

  // Data Rows
  rows.forEach((row, rIdx) => {
    const isEven = rIdx % 2 === 0;
    const bg = isEven ? '#FFFFFF' : COLOR_LIGHT_BG;
    const isTotalRow = row[0].toLowerCase().includes('total') || row[0].toLowerCase().includes('payable');

    let rowHeight = 22;
    row.forEach((cell, cIdx) => {
      const h = doc.fontSize(8.5).heightOfString(cell, { width: colWidths[cIdx] - 16 });
      if (h + 10 > rowHeight) rowHeight = h + 10;
    });

    if (isTotalRow) {
      doc.rect(startX, y, 515, rowHeight).fillAndStroke('#EFF6FF', COLOR_SECONDARY);
    } else {
      doc.rect(startX, y, 515, rowHeight).fillAndStroke(bg, COLOR_BORDER);
    }

    cx = startX;
    row.forEach((cell, cIdx) => {
      doc
        .fillColor(isTotalRow ? COLOR_PRIMARY : COLOR_DARK)
        .font(isTotalRow || cIdx === 0 ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(isTotalRow ? 9.5 : 8.5)
        .text(cell, cx + 8, y + 6, {
          width: colWidths[cIdx] - 16,
          align: cIdx >= colWidths.length - 2 && (cell.includes('₹') || cell.includes('Free')) ? 'right' : 'left',
        });
      cx += colWidths[cIdx];
    });

    y += rowHeight;
  });

  doc.y = y + 12;
}

// ==========================================
// PAGE 1: HEADER, OVERVIEW & ITEMIZATION
// ==========================================

// Top Header Banner
doc.rect(0, 0, 595, 110).fill(COLOR_PRIMARY);

doc
  .fillColor(COLOR_WHITE)
  .font('Helvetica-Bold')
  .fontSize(26)
  .text('Dolphix', 40, 30, { characterSpacing: 1.5 });

doc
  .fillColor('#93C5FD')
  .font('Helvetica-Bold')
  .fontSize(13)
  .text('PROJECT PRICING & COMMERCIAL PROPOSAL', 40, 62);

doc
  .fillColor('#E0E7FF')
  .font('Helvetica')
  .fontSize(8.5)
  .text('Approved Development Amount | Hosting & Infrastructure | Monthly Maintenance Schedule', 40, 80);

doc.y = 125;

// Client Info Box
drawCard(doc, 40, doc.y, 515, 50, COLOR_LIGHT_BG, COLOR_BORDER);
const boxY = doc.y + 8;

doc
  .fillColor(COLOR_DARK)
  .font('Helvetica-Bold')
  .fontSize(9)
  .text('Project Name:', 52, boxY)
  .text('Dolphix', 130, boxY)
  .text('Proposal Date:', 320, boxY)
  .text('October 28, 2026', 410, boxY);

doc
  .fillColor(COLOR_DARK)
  .font('Helvetica-Bold')
  .fontSize(9)
  .text('Prepared For:', 52, boxY + 18)
  .font('Helvetica')
  .text('Valued Client', 130, boxY + 18)
  .font('Helvetica-Bold')
  .text('Status:', 320, boxY + 18)
  .fillColor(COLOR_ACCENT)
  .text('Approved & Ready', 410, boxY + 18);

doc.y = boxY + 45;

// Section 1: Introduction
doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(12)
  .text('1. EXECUTIVE COMMERCIAL SUMMARY');

doc.moveTo(40, doc.y + 2).lineTo(555, doc.y + 2).strokeColor(COLOR_PRIMARY).lineWidth(1).stroke();
doc.moveDown(0.6);

doc
  .fillColor(COLOR_DARK)
  .font('Helvetica')
  .fontSize(9)
  .text(
    'This proposal outlines the clear, itemized commercial structure for the Dolphix project. The core application development amount of ₹25,000 has been approved. Below is the transparent breakdown of all one-time setup costs, domain registration, cloud server hosting, and recurring monthly maintenance charges.',
    { align: 'justify', lineGap: 3 }
  );

doc.moveDown(1);

// Section 2: Detailed Cost Breakdown
doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(12)
  .text('2. ITEMIZED PROJECT COST BREAKDOWN');

doc.moveTo(40, doc.y + 2).lineTo(555, doc.y + 2).strokeColor(COLOR_PRIMARY).lineWidth(1).stroke();
doc.moveDown(0.6);

const costRows = [
  [
    '1. App Development Cost',
    'Approved core application development & UI build fee',
    'One-Time',
    '₹25,000'
  ],
  [
    '2. Domain Registration (.in)',
    '1st year registration fee (Renewal: ₹799/yr from Year 2)',
    '1st Year',
    '₹499'
  ],
  [
    '3. Server & Cloud Hosting',
    'Recommended High-Speed Cloud VPS (1 vCPU, 2GB RAM, SSD)',
    '₹499 / mo',
    '₹5,988 / yr'
  ],
  [
    '4. Initial Deployment & Setup',
    'Domain mapping, SSL certificate, server setup & launch',
    'One-Time',
    '₹2,500'
  ],
  [
    '5. Monthly App Maintenance',
    'Server health monitoring, bug fixes, backups & technical support',
    '₹2,500 / mo',
    '₹30,000 / yr'
  ],
];

drawSimpleTable(
  doc,
  ['Expense Component', 'Description / Scope', 'Billing Frequency', 'Cost (INR)'],
  costRows,
  [150, 225, 70, 70]
);

doc.moveDown(0.5);

// Highlighted Box: Initial Payment vs Monthly Payment
doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(12)
  .text('3. PAYMENT STRUCTURE AT A GLANCE');

doc.moveTo(40, doc.y + 2).lineTo(555, doc.y + 2).strokeColor(COLOR_PRIMARY).lineWidth(1).stroke();
doc.moveDown(0.8);

const summaryY = doc.y;

// Box 1: Initial Payment Payable Upfront
doc.rect(40, summaryY, 248, 85).fillAndStroke('#FEF3C7', '#F59E0B');
doc
  .fillColor('#92400E')
  .font('Helvetica-Bold')
  .fontSize(11)
  .text('INITIAL UPFRONT PAYMENT', 52, summaryY + 10);

doc
  .fillColor('#78350F')
  .font('Helvetica')
  .fontSize(8)
  .text('• Approved Development: ₹25,000\n• Domain (1st Year): ₹499\n• Server Setup & Deployment: ₹2,500', 52, summaryY + 26, { lineGap: 2 });

doc
  .fillColor('#B45309')
  .font('Helvetica-Bold')
  .fontSize(14)
  .text('₹27,999', 52, summaryY + 62);

// Box 2: Recurring Monthly Payment
doc.rect(307, summaryY, 248, 85).fillAndStroke('#ECFDF5', '#10B981');
doc
  .fillColor('#065F46')
  .font('Helvetica-Bold')
  .fontSize(11)
  .text('RECURRING MONTHLY EXPENSE', 319, summaryY + 10);

doc
  .fillColor('#047857')
  .font('Helvetica')
  .fontSize(8)
  .text('• Cloud VPS Server Hosting: ₹499 / month\n• App Maintenance & Support: ₹2,500 / month\n• 24/7 Monitoring & Backups Included', 319, summaryY + 26, { lineGap: 2 });

doc
  .fillColor('#059669')
  .font('Helvetica-Bold')
  .fontSize(14)
  .text('₹2,999 / month', 319, summaryY + 62);

doc.y = summaryY + 100;

// ==========================================
// PAGE 2: FIRST-YEAR & SECOND-YEAR SUMMARY
// ==========================================
doc.addPage();

doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(12)
  .text('4. TOTAL FIRST-YEAR INVESTMENT SUMMARY');

doc.moveTo(40, doc.y + 2).lineTo(555, doc.y + 2).strokeColor(COLOR_PRIMARY).lineWidth(1).stroke();
doc.moveDown(0.6);

const firstYearRows = [
  ['1. App Development Fee (Approved)', 'One-Time', '₹25,000'],
  ['2. Domain Name Registration (.in)', 'First Year', '₹499'],
  ['3. Server & Cloud Hosting (12 Months @ ₹499/mo)', 'Annual Total', '₹5,988'],
  ['4. Initial Deployment & SSL Setup', 'One-Time', '₹2,500'],
  ['5. Monthly Maintenance & Support (12 Months @ ₹2,500/mo)', 'Annual Total', '₹30,000'],
  ['TOTAL FIRST-YEAR INVESTMENT FOR DOLPHIX', 'All-Inclusive Year 1', '₹63,987'],
];

drawSimpleTable(
  doc,
  ['Investment Particulars', 'Type', 'Amount (INR)'],
  firstYearRows,
  [315, 100, 100]
);

doc.moveDown(0.5);

// Section 5: Recurring Costs from 2nd Year Onwards
doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(12)
  .text('5. SECOND-YEAR RECURRING EXPENSE');

doc.moveTo(40, doc.y + 2).lineTo(555, doc.y + 2).strokeColor(COLOR_PRIMARY).lineWidth(1).stroke();
doc.moveDown(0.6);

doc
  .fillColor(COLOR_DARK)
  .font('Helvetica')
  .fontSize(9)
  .text(
    'From the second year onwards, the initial development fee (₹25,000) and deployment setup fee (₹2,500) will no longer apply. The recurring annual operating expense for Dolphix will be:',
    { lineGap: 3 }
  );

doc.moveDown(0.5);

const secondYearRows = [
  ['.in Domain Renewal Fee', 'Annual', '₹799 / year'],
  ['Cloud Server Hosting (12 Months)', 'Monthly / Annual', '₹5,988 / year'],
  ['Monthly Maintenance & Tech Support (12 Months)', 'Monthly / Annual', '₹30,000 / year'],
  ['ESTIMATED TOTAL ANNUAL RECURRING EXPENSE (YEAR 2+)', 'Annual Total', '₹36,787 / year'],
];

drawSimpleTable(
  doc,
  ['Recurring Particulars', 'Billing Cycle', 'Amount (INR)'],
  secondYearRows,
  [315, 100, 100]
);

doc.moveDown(1);

// Section 6: Payment Schedule & Terms
doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(12)
  .text('6. TERMS OF PAYMENT');

doc.moveTo(40, doc.y + 2).lineTo(555, doc.y + 2).strokeColor(COLOR_PRIMARY).lineWidth(1).stroke();
doc.moveDown(0.6);

const terms = [
  '• Initial Upfront Payment: ₹27,999 (covers ₹25,000 App Development + ₹499 Domain + ₹2,500 Deployment Setup) payable upon proposal acceptance.',
  '• Recurring Monthly Maintenance & Server Fee: ₹2,999 payable at the beginning of each billing month starting from post-launch.',
  '• Payment Methods: Billed via Bank Transfer (NEFT/RTGS/IMPS) or UPI.',
  '• Domain Ownership: The registered domain name will be registered directly under the client\'s ownership.',
];

terms.forEach((t) => {
  doc
    .fillColor(COLOR_DARK)
    .font('Helvetica')
    .fontSize(8.5)
    .text(t, { lineGap: 3 });
  doc.moveDown(0.2);
});

doc.moveDown(1.5);

// Acceptance & Sign-off Block
doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(11)
  .text('PROPOSAL ACCEPTANCE & APPROVAL');

doc.moveDown(0.5);

const sigY = doc.y;
doc.rect(40, sigY, 240, 95).stroke(COLOR_BORDER);
doc.rect(315, sigY, 240, 95).stroke(COLOR_BORDER);

doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(9.5)
  .text('CLIENT ACCEPTANCE (DOLPHIX)', 52, sigY + 10);

doc
  .fillColor(COLOR_MUTED)
  .font('Helvetica')
  .fontSize(8.5)
  .text('Signature: ___________________________', 52, sigY + 38)
  .text('Name: ____________________________', 52, sigY + 56)
  .text('Date: ____________________________', 52, sigY + 74);

doc
  .fillColor(COLOR_PRIMARY)
  .font('Helvetica-Bold')
  .fontSize(9.5)
  .text('DEVELOPMENT TEAM', 327, sigY + 10);

doc
  .fillColor(COLOR_MUTED)
  .font('Helvetica')
  .fontSize(8.5)
  .text('Signature: ___________________________', 327, sigY + 38)
  .text('Name: Lead Project Solutions', 327, sigY + 56)
  .text('Date: October 28, 2026', 327, sigY + 74);

// Footer on Page 1 and 2
const range = doc.bufferedPageRange();
for (let i = 0; i < range.count; i++) {
  doc.switchToPage(i);

  doc.moveTo(40, 815).lineTo(555, 815).strokeColor(COLOR_BORDER).lineWidth(0.5).stroke();

  doc
    .fillColor(COLOR_MUTED)
    .font('Helvetica-Bold')
    .fontSize(8)
    .text('DOLPHIX — PROJECT PRICING PROPOSAL', 40, 822);

  doc
    .fillColor(COLOR_MUTED)
    .font('Helvetica')
    .fontSize(8)
    .text(`Page ${i + 1} of ${range.count}`, 450, 822, { align: 'right', width: 105 });
}

doc.end();

// Write to dist copy after public finish
streamPublic.on('finish', () => {
  fs.copyFileSync(publicPath, distPath);
  console.log(`[Dolphix Proposal Generator] PDF successfully generated at:\n - ${publicPath}\n - ${distPath}`);
});
