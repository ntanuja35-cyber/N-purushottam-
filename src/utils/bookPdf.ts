import { jsPDF } from 'jspdf';
import { APBookSpec } from '../data/apBooksCatalog';

export interface BookPdfChapterGuide {
  chapterNumber: number;
  chapterTitle: string;
  learningObjectives: string[];
  coreConcepts: string[];
  keyFormulasOrRules: string[];
  practiceQuestions: string[];
}

/**
 * jsPDF built-in Helvetica font renders standard Latin-1 characters cleanly.
 * Replace non-Latin-1 scripts or unsupported symbols cleanly so PDF text never corrupts.
 */
function toPdfSafeText(input: string): string {
  return input
    .replace(/[•●◆▪]/g, '-')
    .replace(/[→⇒]/g, '->')
    .replace(/[←⇐]/g, '<-')
    .replace(/[↔⇌]/g, '<->')
    .replace(/[×]/g, 'x')
    .replace(/[÷]/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[₹]/g, 'Rs. ')
    .replace(/[²]/g, '^2')
    .replace(/[³]/g, '^3')
    .replace(/[₁]/g, '1')
    .replace(/[₂]/g, '2')
    .replace(/[₃]/g, '3')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export function buildChapterStudyGuide(
  book: APBookSpec,
  chapterTitle: string,
  chapterIndex: number
): BookPdfChapterGuide {
  const subj = (book.subjectTag || book.bookLanguage || 'General').toLowerCase();
  const isCompet =
    book.board === 'IIT-JEE' ||
    book.board === 'NEET' ||
    book.board === 'AP EAMCET' ||
    book.tierId === 'upsc';

  const learningObjectives = [
    `Understand foundational definitions, laws, and vocabulary introduced in "${chapterTitle}".`,
    `Connect ${book.board} concepts with real-world applications and multi-step textbook exercises.`,
    isCompet
      ? `Solve high-speed numerical, assertion-reason, and competitive application problems from ${chapterTitle}.`
      : `Write clear step-by-step answers, diagrams, and summaries aligned to ${book.board} exam rubrics.`,
  ];

  let coreConcepts: string[] = [
    `Chapter Foundation: Identify key principles, terms, and classifications in ${chapterTitle}.`,
    `Conceptual Links: Trace cause-and-effect relationships, structured rules, and core textbook examples.`,
    `Exam Mastery: Review common misconceptions, exception cases, and structured long/short answer outlines.`,
  ];

  let keyFormulasOrRules: string[] = [
    `Always read the problem stem carefully, note given units/conditions, and recall the governing principle from ${chapterTitle}.`,
    `Verify final answers using dimensional checks, reverse substitution, or textual evidence.`,
  ];

  if (subj.includes('math')) {
    coreConcepts = [
      `Definitions & Theorems: Master standard identities, number/algebraic properties, and geometric postulates in ${chapterTitle}.`,
      `Algorithmic Method: Break each problem into Given -> Formula/Theorem -> Stepwise Simplification -> Final Check.`,
      `Graphical & Spatial Interpretation: Visualize coordinate geometry, mensuration nets, or algebraic curves cleanly.`,
    ];
    keyFormulasOrRules = [
      `Standard Identities: Verify algebraic signs (+/-), LCM/HCF rules, and domain constraints before solving.`,
      `Units & Mensuration: Express perimeter in units, area in sq. units, and volume in cubic units.`,
      `Competitive Shortcut: Check boundary values (x = 0, 1) and symmetry to eliminate wrong MCQ options quickly.`,
    ];
  } else if (subj.includes('phys')) {
    coreConcepts = [
      `Physical Laws & Derivations: State fundamental laws (Newton, Ohm, Gauss, Conservation laws) for ${chapterTitle}.`,
      `Vector & Sign Conventions: Track direction vectors, coordinate axes, and free-body/circuit diagrams before calculating.`,
      `Graphs & Experimental Error: Interpret slope (dy/dx) and area under curves (integral y dx) cleanly.`,
    ];
    keyFormulasOrRules = [
      `SI Units Check: Ensure mass (kg), length (m), time (s), current (A), and potential (V) match before substitution.`,
      `Ray Optics & Circuits: Follow Cartesian sign convention for mirrors/lenses and Kirchhoff junction/loop rules.`,
    ];
  } else if (subj.includes('chem')) {
    coreConcepts = [
      `Structure & Bonding: Relate atomic configuration, hybridization, and intermolecular forces to chemical behavior in ${chapterTitle}.`,
      `Stoichiometry & Equilibrium: Balance chemical equations strictly by atom count and oxidation state.`,
      `Mechanism & Functional Groups: Track nucleophiles, electrophiles, IUPAC naming, and reaction conditions.`,
    ];
    keyFormulasOrRules = [
      `Mole Concept: n = Mass / Molar Mass = Volume(STP) / 22.4 L = Particles / N_A.`,
      `Periodic Trends: Across a period atomic radius decreases while ionization enthalpy generally increases.`,
    ];
  } else if (subj.includes('bio') || subj.includes('evs') || subj.includes('science')) {
    coreConcepts = [
      `Structure & Function: Map organelles, tissues, plant/animal organs, and environmental systems covered in ${chapterTitle}.`,
      `Biological Processes: Trace step-by-step pathways (nutrition, respiration, transport, genetics, ecological cycles).`,
      `Labeled Diagrams & Observations: Practice neat anatomical diagrams and real-life health/environment habits.`,
    ];
    keyFormulasOrRules = [
      `Keywords Check: Highlight scientific terms, enzyme names, trophic levels (10% energy law), and taxonomic ranks.`,
      `NCERT/SCERT Diagrams: Label parts horizontally on one side with clear directional arrows.`,
    ];
  } else if (
    subj.includes('telugu') ||
    subj.includes('hindi') ||
    subj.includes('english') ||
    subj.includes('sanskrit') ||
    subj.includes('urdu') ||
    subj.includes('tamil') ||
    subj.includes('kannada') ||
    subj.includes('odia')
  ) {
    coreConcepts = [
      `Textual Comprehension: Understand prose central theme, poet's message, and character motivations in ${chapterTitle}.`,
      `Grammar & Vocabulary: Practice sandhi/samasa, tenses, voice, parts of speech, idioms, and synonyms/antonyms.`,
      `Creative Writing & Discourses: Structure formal/informal letters, paragraphs, annotations, and essays accurately.`,
    ];
    keyFormulasOrRules = [
      `Annotation Format: Mention Lesson Name, Author/Poet, Context, Explanation, and Moral/Critical Comment.`,
      `Grammar Precision: Verify subject-verb concord, vibhakti/karak markers, and punctuation.`,
    ];
  } else if (subj.includes('social') || subj.includes('polity') || subj.includes('history') || subj.includes('econ') || subj.includes('geo')) {
    coreConcepts = [
      `Chronology & Spatial Context: Link historical timelines, geographical landforms/rivers, and civic institutions in ${chapterTitle}.`,
      `Constitutional & Economic Linkages: Understand rights, governance tiers, GDP sectors, and public policy impacts.`,
      `Map Pointing & Data Analysis: Locate key Indian states, AP districts, rivers, resources, and historical sites.`,
    ];
    keyFormulasOrRules = [
      `Answer Framing: Structure essays using Historical/Geographical Background -> Key Features -> Impact -> Conclusion.`,
      `Constitutional Articles: Cite exact Articles, Amendments, and Acts accurately where applicable.`,
    ];
  }

  const practiceQuestions = [
    `Q1 (Concept Check): Explain the core theme and fundamental principle of "${chapterTitle}" in your own words with one concrete example.`,
    `Q2 (Short Application): List 3 key rules, terms, or formulas from "${chapterTitle}" and show how they are applied.`,
    isCompet
      ? `Q3 (Competitive Drill): Construct and solve a multi-concept problem integrating "${chapterTitle}" with previous chapters.`
      : `Q3 (Exam Readiness): Prepare a concise 5-point revision summary and diagram outline for "${chapterTitle}".`,
  ];

  return {
    chapterNumber: chapterIndex + 1,
    chapterTitle,
    learningObjectives,
    coreConcepts,
    keyFormulasOrRules,
    practiceQuestions,
  };
}

export interface AiChapterEnrichment {
  headline?: string;
  summary?: string;
  keyPoints?: string[];
  examTip?: string;
}

export function downloadBookPdf(
  book: APBookSpec,
  tierLabel: string,
  aiEnrichments?: Record<number, AiChapterEnrichment>
) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 46;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 54) {
      doc.addPage();
      y = margin;
    }
  };

  const addWrappedParagraph = (
    text: string,
    opts?: { fontSize?: number; bold?: boolean; color?: [number, number, number]; indent?: number; lineHeight?: number }
  ) => {
    const safe = toPdfSafeText(text);
    if (!safe) return;
    const fontSize = opts?.fontSize ?? 10.5;
    const indent = opts?.indent ?? 0;
    const lineHeight = opts?.lineHeight ?? fontSize * 1.45;
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    if (opts?.color) {
      doc.setTextColor(...opts.color);
    } else {
      doc.setTextColor(30, 41, 59);
    }

    const lines = doc.splitTextToSize(safe, maxWidth - indent) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight + 4);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
  };

  // --- COVER PAGE ---
  doc.setFillColor(29, 78, 216); // Royal blue banner
  doc.rect(0, 0, pageWidth, 160, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(191, 219, 254);
  doc.text(toPdfSafeText(`STUDYFLOW DIGITAL TEXTBOOK EDITION · ${book.board.toUpperCase()}`), margin, 52);

  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(toPdfSafeText(book.title), maxWidth) as string[];
  doc.text(titleLines, margin, 84);

  y = 195;
  addWrappedParagraph(`Course / Level: ${tierLabel}`, { fontSize: 11.5, bold: true, color: [15, 23, 42] });
  addWrappedParagraph(`Board / Track: ${book.board} · Category: ${book.category}`, { fontSize: 10.5, color: [71, 85, 105] });
  addWrappedParagraph(`Subject / Language: ${book.subjectTag || book.bookLanguage}`, { fontSize: 10.5, color: [71, 85, 105] });
  addWrappedParagraph(`Available Mediums: ${book.mediums.join(', ')}`, { fontSize: 10.5, color: [71, 85, 105] });

  y += 14;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  addWrappedParagraph('TABLE OF CONTENTS & CHAPTER INDEX', { fontSize: 12, bold: true, color: [29, 78, 216] });
  y += 6;

  book.chapters.forEach((chap, idx) => {
    addWrappedParagraph(`${String(idx + 1).padStart(2, '0')}. ${chap}`, {
      fontSize: 10.5,
      indent: 8,
      color: [30, 41, 59],
    });
    y += 2;
  });

  // --- CHAPTER PAGES ---
  book.chapters.forEach((chap, idx) => {
    doc.addPage();
    y = margin;

    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y - 14, maxWidth, 44, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(29, 78, 216);
    doc.text(toPdfSafeText(`${book.board} · CHAPTER ${idx + 1} OF ${book.chapters.length}`), margin + 12, y + 2);
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    const chapHead = doc.splitTextToSize(toPdfSafeText(chap), maxWidth - 24) as string[];
    doc.text(chapHead[0] || toPdfSafeText(chap), margin + 12, y + 20);
    y += 46;

    const guide = buildChapterStudyGuide(book, chap, idx);

    addWrappedParagraph('1. Learning Objectives', { fontSize: 11.5, bold: true, color: [15, 23, 42] });
    y += 2;
    guide.learningObjectives.forEach((item) => {
      addWrappedParagraph(`- ${item}`, { fontSize: 10, indent: 10 });
    });
    y += 10;

    addWrappedParagraph('2. Core Concepts & Explanation', { fontSize: 11.5, bold: true, color: [15, 23, 42] });
    y += 2;
    guide.coreConcepts.forEach((item) => {
      addWrappedParagraph(`- ${item}`, { fontSize: 10, indent: 10 });
    });
    y += 10;

    addWrappedParagraph('3. Key Formulas, Grammar Rules & Exam Checklist', { fontSize: 11.5, bold: true, color: [15, 23, 42] });
    y += 2;
    guide.keyFormulasOrRules.forEach((item) => {
      addWrappedParagraph(`- ${item}`, { fontSize: 10, indent: 10 });
    });
    y += 10;

    const aiExtra = aiEnrichments?.[idx];
    if (aiExtra && (aiExtra.summary || aiExtra.keyPoints?.length)) {
      addWrappedParagraph('4. AI Tutor Deep-Dive Notes', { fontSize: 11.5, bold: true, color: [29, 78, 216] });
      y += 2;
      if (aiExtra.headline) {
        addWrappedParagraph(aiExtra.headline, { fontSize: 10.5, bold: true, indent: 10 });
      }
      if (aiExtra.summary) {
        addWrappedParagraph(aiExtra.summary, { fontSize: 10, indent: 10 });
      }
      if (Array.isArray(aiExtra.keyPoints)) {
        aiExtra.keyPoints.forEach((pt) => {
          addWrappedParagraph(`- ${pt}`, { fontSize: 10, indent: 12 });
        });
      }
      if (aiExtra.examTip) {
        addWrappedParagraph(`Exam Tip: ${aiExtra.examTip}`, { fontSize: 10, bold: true, indent: 10, color: [5, 150, 105] });
      }
      y += 10;
    }

    addWrappedParagraph(aiExtra ? '5. Textbook Practice Questions' : '4. Textbook Practice Questions', {
      fontSize: 11.5,
      bold: true,
      color: [15, 23, 42],
    });
    y += 2;
    guide.practiceQuestions.forEach((q) => {
      addWrappedParagraph(q, { fontSize: 10, indent: 10 });
      y += 2;
    });
  });

  // Add page numbers footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      toPdfSafeText(`StudyFlow Textbook Archive · ${book.board} · Page ${i} of ${totalPages}`),
      margin,
      pageHeight - 24
    );
  }

  const fileSlug = book.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  doc.save(`${fileSlug || 'textbook'}.pdf`);
}

export function downloadNotePdf(note: {
  title: string;
  subject: string;
  metaLabel?: string;
  cues?: string;
  body: string;
  summary?: string;
}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 46;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 50) {
      doc.addPage();
      y = margin;
    }
  };

  const writeLines = (
    text: string,
    opts?: { fontSize?: number; bold?: boolean; color?: [number, number, number]; indent?: number }
  ) => {
    const safe = toPdfSafeText(text);
    if (!safe) return;
    const fontSize = opts?.fontSize ?? 10.5;
    const indent = opts?.indent ?? 0;
    const lineHeight = fontSize * 1.45;
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...(opts?.color ?? [30, 41, 59]));

    for (const para of safe.split('\n')) {
      if (!para.trim()) {
        y += 6;
        continue;
      }
      const lines = doc.splitTextToSize(para, maxWidth - indent) as string[];
      for (const line of lines) {
        ensureSpace(lineHeight + 3);
        doc.text(line, margin + indent, y);
        y += lineHeight;
      }
    }
  };

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(125, 211, 252);
  doc.text(toPdfSafeText(`STUDYFLOW NOTES · ${note.metaLabel || note.subject}`), margin, 32);
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  const titleHead = doc.splitTextToSize(toPdfSafeText(note.title || 'Study Note'), maxWidth) as string[];
  doc.text(titleHead[0] || 'Study Note', margin, 56);

  y = 112;
  writeLines(`Subject: ${note.subject}`, { fontSize: 10.5, bold: true, color: [71, 85, 105] });
  y += 10;

  if (note.cues?.trim()) {
    writeLines('Cue Questions & Revision Prompts', { fontSize: 11.5, bold: true, color: [29, 78, 216] });
    y += 4;
    writeLines(note.cues, { fontSize: 10, indent: 8 });
    y += 12;
  }

  writeLines('Detailed Study Notes', { fontSize: 11.5, bold: true, color: [15, 23, 42] });
  y += 4;
  writeLines(note.body, { fontSize: 10.5, indent: 4 });

  if (note.summary?.trim()) {
    y += 14;
    writeLines('Key Takeaway Summary', { fontSize: 11.5, bold: true, color: [5, 150, 105] });
    y += 4;
    writeLines(note.summary, { fontSize: 10.5, indent: 8 });
  }

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(toPdfSafeText(`StudyFlow Notes · Page ${i} of ${totalPages}`), margin, pageHeight - 24);
  }

  const slug = (note.title || 'study-note')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  doc.save(`${slug || 'study-note'}.pdf`);
}

export function downloadCertificatePdf(cert: {
  courseTitle: string;
  recipientName: string;
  studyId: string;
  scorePercent: number;
  issuedAtLabel: string;
  id: string;
}) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Outer Royal Blue Border & Gold Accent Frame
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, w, h, 'F');
  doc.setDrawColor(29, 78, 216);
  doc.setLineWidth(8);
  doc.rect(24, 24, w - 48, h - 48);
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(2);
  doc.rect(38, 38, w - 76, h - 76);

  // Header Seal
  doc.setFillColor(29, 78, 216);
  doc.rect(38, 38, w - 76, 86, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(191, 219, 254);
  doc.text('STUDYFLOW ACADEMY · OFFICIAL ACADEMIC CREDENTIAL', w / 2, 70, { align: 'center' });
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text('CERTIFICATE OF COURSE COMPLETION', w / 2, 102, { align: 'center' });

  // Body
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(71, 85, 105);
  doc.text('THIS CERTIFIES THAT', w / 2, 178, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(15, 23, 42);
  doc.text(toPdfSafeText(cert.recipientName || 'Student Scholar'), w / 2, 224, { align: 'center' });

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1.5);
  doc.line(w / 2 - 180, 240, w / 2 + 180, 240);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(51, 65, 85);
  doc.text(
    toPdfSafeText(`Study User ID: ${cert.studyId} · Verified Achievement`),
    w / 2,
    266,
    { align: 'center' }
  );

  doc.setFontSize(13);
  doc.text('has successfully completed all syllabus requirements & mastery assessments for', w / 2, 304, {
    align: 'center',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(29, 78, 216);
  const courseLines = doc.splitTextToSize(toPdfSafeText(cert.courseTitle), w - 180) as string[];
  doc.text(courseLines.slice(0, 2), w / 2, 342, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(5, 150, 105);
  doc.text(
    toPdfSafeText(`Assessment Score: ${cert.scorePercent}% · Distinction Verified`),
    w / 2,
    404,
    { align: 'center' }
  );

  // Signature & Issue Date Footer
  doc.setDrawColor(148, 163, 184);
  doc.line(100, h - 102, 290, h - 102);
  doc.line(w - 290, h - 102, w - 100, h - 102);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(toPdfSafeText(cert.issuedAtLabel), 195, h - 112, { align: 'center' });
  doc.text('Professor Maya · StudyFlow Director', w - 195, h - 112, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Date Issued', 195, h - 86, { align: 'center' });
  doc.text(`Certificate ID: ${toPdfSafeText(cert.id)}`, w - 195, h - 86, { align: 'center' });

  const slug = cert.courseTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
  doc.save(`certificate-${slug || 'course'}.pdf`);
}

