import { jsPDF } from 'jspdf';
import { WaiverForm, Participant, AccompaniedByType } from './types';
import { format } from 'date-fns';

const getTermsText = (accompaniedByType: AccompaniedByType): string[] => {
  const baseTerms = [
    'All participants must follow the safety guidelines of the trampoline park.',
    'Food and drinks are not allowed inside the trampoline area.',
    'Management is not responsible for loss or damage to personal belongings.',
    'Participants enter at their own risk. Management is not responsible for injuries or accidents.',
  ];

  if (accompaniedByType !== 'individual_group') {
    baseTerms.splice(1, 0, 'Parents/Guardians are responsible for children below 5 years.');
  }

  return baseTerms;
};

const getConsentText = (accompaniedByType: AccompaniedByType): string => {
  if (accompaniedByType === 'individual_group') {
    return 'I confirm that I am voluntarily participating in LETS PLAY Trampoline activities at my own risk and accept full responsibility for any injury, loss, or damage.';
  }
  return 'I give my consent to allow my child/children to participate in LETS PLAY Trampoline activities at my own risk and accept full responsibility.';
};

export const generateWaiverPdf = async (waiver: WaiverForm): Promise<jsPDF> => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 12;

  // === Header ===
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('LETSPLAY Trampoline Park - Waiver Form', pageWidth / 2, y, { align: 'center' });
  y += 7;

  // === Booking Info Row ===
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setDrawColor(180);
  doc.setFillColor(248, 248, 248);
  doc.roundedRect(margin, y, contentWidth, 12, 1, 1, 'FD');
  y += 5;

  doc.setFont('helvetica', 'bold');
  doc.text('ID:', margin + 3, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`#${waiver.id}`, margin + 12, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Date:', margin + 55, y);
  doc.setFont('helvetica', 'normal');
  doc.text(waiver.date, margin + 65, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Submitted:', margin + 100, y);
  doc.setFont('helvetica', 'normal');
  doc.text(format(new Date(waiver.submittedAt), 'MMM d, yyyy h:mm a'), margin + 118, y);

  y += 5;
  const durationColor = waiver.duration === 30 ? 'Orange' : 'Yellow';
  doc.setFont('helvetica', 'bold');
  doc.text('Duration:', margin + 3, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`${waiver.duration} min (${durationColor})`, margin + 22, y);

  if (waiver.cardNumber) {
    doc.setFont('helvetica', 'bold');
    doc.text('Card No:', margin + 55, y);
    doc.setFont('helvetica', 'normal');
    doc.text(waiver.cardNumber, margin + 72, y);
  }

  if (waiver.cardType) {
    doc.setFont('helvetica', 'bold');
    doc.text('Card Type:', margin + 100, y);
    doc.setFont('helvetica', 'normal');
    doc.text(waiver.cardType === 'new_card' ? 'New Card' : 'Old Card', margin + 118, y);
  }

  y += 10;

  // === Contact Details ===
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  const contactLabel = waiver.accompaniedByType === 'parent' ? 'Parent' :
    waiver.accompaniedByType === 'guardian' ? 'Guardian' : 'Contact';
  doc.text(`${contactLabel} Details`, margin, y);
  y += 5;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');

  const typeLabel = waiver.accompaniedByType === 'parent' ? 'Parent' :
    waiver.accompaniedByType === 'guardian' ? 'Guardian' : 'Individual/Group';

  doc.setFont('helvetica', 'bold'); doc.text('Name:', margin, y);
  doc.setFont('helvetica', 'normal'); doc.text(waiver.guardianName, margin + 16, y);
  doc.setFont('helvetica', 'bold'); doc.text('Mobile:', margin + 70, y);
  doc.setFont('helvetica', 'normal'); doc.text(waiver.mobileNumber, margin + 86, y);
  doc.setFont('helvetica', 'bold'); doc.text('Type:', margin + 130, y);
  doc.setFont('helvetica', 'normal'); doc.text(typeLabel, margin + 142, y);
  y += 7;

  // === Participants Table ===
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  const participantsLabel = waiver.accompaniedByType === 'individual_group' ? 'Participants' : 'Kids Details';
  doc.text(participantsLabel, margin, y);
  y += 5;

  // Table headers
  const colWidths = [45, 15, 25, 30, 25, 30];
  const headers = ['Name', 'Age', 'Gender', 'Dress Color', 'Weight', 'Duration'];

  doc.setFillColor(235, 235, 235);
  doc.rect(margin, y - 3, contentWidth, 6, 'F');

  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  let xPos = margin + 2;
  headers.forEach((header, i) => {
    doc.text(header, xPos, y);
    xPos += colWidths[i];
  });
  y += 5;

  // Table rows
  doc.setFont('helvetica', 'normal');
  (waiver.participants as Participant[]).forEach((p, index) => {
    if (index % 2 === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(margin, y - 3, contentWidth, 5, 'F');
    }
    xPos = margin + 2;
    doc.text(p.name || '-', xPos, y); xPos += colWidths[0];
    doc.text(String(p.age || '-'), xPos, y); xPos += colWidths[1];
    doc.text(p.gender ? p.gender.charAt(0).toUpperCase() + p.gender.slice(1) : '-', xPos, y); xPos += colWidths[2];
    doc.text(p.dressColor || '-', xPos, y); xPos += colWidths[3];
    doc.text(String(p.weight || '-'), xPos, y); xPos += colWidths[4];
    const pDurColor = p.duration === 30 ? '🟠 30m' : '🟡 60m';
    doc.text(pDurColor, xPos, y);
    y += 5;
  });

  y += 4;

  // === Terms (compact) ===
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('Terms & Conditions', margin, y);
  y += 4;

  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  const terms = getTermsText(waiver.accompaniedByType);
  terms.forEach((term, index) => {
    doc.text(`${index + 1}. ${term}`, margin, y);
    y += 3.5;
  });

  y += 2;

  // === Consent (compact) ===
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text('Consent:', margin, y);
  y += 3.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  const consentText = getConsentText(waiver.accompaniedByType);
  const consentLines = doc.splitTextToSize(consentText, contentWidth);
  consentLines.forEach((line: string) => {
    doc.text(line, margin, y);
    y += 3.5;
  });

  y += 2;
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text('Terms Accepted:', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(waiver.termsAccepted ? 'Yes ✓' : 'No', margin + 30, y);
  y += 6;

  // === Signature ===
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('Signature', margin, y);
  y += 2;

  doc.setDrawColor(200);
  const sigHeight = Math.min(25, 280 - y - 10); // Fit remaining space
  doc.rect(margin, y, 60, sigHeight);

  if (waiver.signature && waiver.signature.startsWith('data:image')) {
    try {
      doc.addImage(waiver.signature, 'PNG', margin + 1, y + 1, 58, sigHeight - 2);
    } catch {
      doc.setFontSize(6);
      doc.text('Signature on file', margin + 5, y + sigHeight / 2);
    }
  } else {
    doc.setFontSize(6);
    doc.text('Signature on file', margin + 5, y + sigHeight / 2);
  }

  // Footer
  y = 287;
  doc.setFontSize(6);
  doc.setTextColor(128, 128, 128);
  doc.text(`Generated: ${format(new Date(), 'MMM d, yyyy h:mm a')}`, margin, y);
  doc.text('LETSPLAY Trampoline Park', pageWidth - margin, y, { align: 'right' });
  doc.setTextColor(0, 0, 0);

  return doc;
};

// Convenience: generate and download single waiver PDF
export const downloadWaiverPdf = async (waiver: WaiverForm): Promise<void> => {
  const doc = await generateWaiverPdf(waiver);
  const fileName = `waiver-${waiver.id}-${format(new Date(waiver.submittedAt), 'yyyy-MM-dd')}.pdf`;
  doc.save(fileName);
};

// Bulk download: all waivers combined into one PDF
export const downloadBulkWaiversPdf = async (
  waivers: WaiverForm[],
  label: string
): Promise<void> => {
  if (waivers.length === 0) return;

  // Generate first waiver's PDF as base document
  const doc = await generateWaiverPdf(waivers[0]);

  // Append remaining waivers each on a new page
  for (let i = 1; i < waivers.length; i++) {
    doc.addPage();
    // Generate a temp PDF and copy its content
    const tempDoc = await generateWaiverPdf(waivers[i]);
    const pageData = tempDoc.output('arraybuffer');
    // Instead of complex merging, just regenerate on the existing doc
    // We'll use a simpler approach: build all in one doc
    break; // We'll use a different approach below
  }

  // Better approach: build all pages in one doc
  const combinedDoc = new jsPDF();
  for (let i = 0; i < waivers.length; i++) {
    if (i > 0) combinedDoc.addPage();
    await renderWaiverPage(combinedDoc, waivers[i]);
  }

  combinedDoc.save(`Waivers_${label}.pdf`);
};

// Render a single waiver onto the current page of a doc
const renderWaiverPage = async (doc: jsPDF, waiver: WaiverForm): Promise<void> => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 12;

  doc.setTextColor(0, 0, 0);

  // Header
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('LETSPLAY Trampoline Park - Waiver Form', pageWidth / 2, y, { align: 'center' });
  y += 7;

  // Booking Info
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setDrawColor(180);
  doc.setFillColor(248, 248, 248);
  doc.roundedRect(margin, y, contentWidth, 12, 1, 1, 'FD');
  y += 5;

  doc.setFont('helvetica', 'bold'); doc.text('ID:', margin + 3, y);
  doc.setFont('helvetica', 'normal'); doc.text(`#${waiver.id}`, margin + 12, y);
  doc.setFont('helvetica', 'bold'); doc.text('Date:', margin + 55, y);
  doc.setFont('helvetica', 'normal'); doc.text(waiver.date, margin + 65, y);
  doc.setFont('helvetica', 'bold'); doc.text('Submitted:', margin + 100, y);
  doc.setFont('helvetica', 'normal'); doc.text(format(new Date(waiver.submittedAt), 'MMM d, yyyy h:mm a'), margin + 118, y);

  y += 5;
  const durationColor = waiver.duration === 30 ? 'Orange' : 'Yellow';
  doc.setFont('helvetica', 'bold'); doc.text('Duration:', margin + 3, y);
  doc.setFont('helvetica', 'normal'); doc.text(`${waiver.duration} min (${durationColor})`, margin + 22, y);

  if (waiver.cardNumber) {
    doc.setFont('helvetica', 'bold'); doc.text('Card No:', margin + 55, y);
    doc.setFont('helvetica', 'normal'); doc.text(waiver.cardNumber, margin + 72, y);
  }
  if (waiver.cardType) {
    doc.setFont('helvetica', 'bold'); doc.text('Card Type:', margin + 100, y);
    doc.setFont('helvetica', 'normal'); doc.text(waiver.cardType === 'new_card' ? 'New Card' : 'Old Card', margin + 118, y);
  }

  y += 10;

  // Contact
  doc.setFontSize(9); doc.setFont('helvetica', 'bold');
  const contactLabel = waiver.accompaniedByType === 'parent' ? 'Parent' :
    waiver.accompaniedByType === 'guardian' ? 'Guardian' : 'Contact';
  doc.text(`${contactLabel} Details`, margin, y);
  y += 5;

  doc.setFontSize(8);
  const typeLabel = waiver.accompaniedByType === 'parent' ? 'Parent' :
    waiver.accompaniedByType === 'guardian' ? 'Guardian' : 'Individual/Group';

  doc.setFont('helvetica', 'bold'); doc.text('Name:', margin, y);
  doc.setFont('helvetica', 'normal'); doc.text(waiver.guardianName, margin + 16, y);
  doc.setFont('helvetica', 'bold'); doc.text('Mobile:', margin + 70, y);
  doc.setFont('helvetica', 'normal'); doc.text(waiver.mobileNumber, margin + 86, y);
  doc.setFont('helvetica', 'bold'); doc.text('Type:', margin + 130, y);
  doc.setFont('helvetica', 'normal'); doc.text(typeLabel, margin + 142, y);
  y += 7;

  // Participants Table
  doc.setFontSize(9); doc.setFont('helvetica', 'bold');
  const participantsLabel = waiver.accompaniedByType === 'individual_group' ? 'Participants' : 'Kids Details';
  doc.text(participantsLabel, margin, y);
  y += 5;

  const colWidths = [45, 15, 25, 30, 25, 30];
  const headers = ['Name', 'Age', 'Gender', 'Dress Color', 'Weight', 'Duration'];
  doc.setFillColor(235, 235, 235);
  doc.rect(margin, y - 3, contentWidth, 6, 'F');
  doc.setFontSize(7); doc.setFont('helvetica', 'bold');
  let xPos = margin + 2;
  headers.forEach((header, i) => { doc.text(header, xPos, y); xPos += colWidths[i]; });
  y += 5;

  doc.setFont('helvetica', 'normal');
  (waiver.participants as Participant[]).forEach((p, index) => {
    if (index % 2 === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(margin, y - 3, contentWidth, 5, 'F');
    }
    xPos = margin + 2;
    doc.text(p.name || '-', xPos, y); xPos += colWidths[0];
    doc.text(String(p.age || '-'), xPos, y); xPos += colWidths[1];
    doc.text(p.gender ? p.gender.charAt(0).toUpperCase() + p.gender.slice(1) : '-', xPos, y); xPos += colWidths[2];
    doc.text(p.dressColor || '-', xPos, y); xPos += colWidths[3];
    doc.text(String(p.weight || '-'), xPos, y); xPos += colWidths[4];
    doc.text(p.duration === 30 ? '30m' : '60m', xPos, y);
    y += 5;
  });

  y += 4;

  // Terms
  doc.setFontSize(8); doc.setFont('helvetica', 'bold');
  doc.text('Terms & Conditions', margin, y); y += 4;
  doc.setFontSize(6.5); doc.setFont('helvetica', 'normal');
  const terms = getTermsText(waiver.accompaniedByType);
  terms.forEach((term, idx) => { doc.text(`${idx + 1}. ${term}`, margin, y); y += 3.5; });
  y += 2;

  // Consent
  doc.setFontSize(7); doc.setFont('helvetica', 'bold');
  doc.text('Consent:', margin, y); y += 3.5;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5);
  const consentLines = doc.splitTextToSize(getConsentText(waiver.accompaniedByType), contentWidth);
  consentLines.forEach((line: string) => { doc.text(line, margin, y); y += 3.5; });

  y += 2;
  doc.setFontSize(7); doc.setFont('helvetica', 'bold');
  doc.text('Terms Accepted:', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(waiver.termsAccepted ? 'Yes ✓' : 'No', margin + 30, y);
  y += 6;

  // Signature
  doc.setFontSize(8); doc.setFont('helvetica', 'bold');
  doc.text('Signature', margin, y); y += 2;
  doc.setDrawColor(200);
  const sigHeight = Math.min(25, 280 - y - 10);
  doc.rect(margin, y, 60, sigHeight);

  if (waiver.signature && waiver.signature.startsWith('data:image')) {
    try { doc.addImage(waiver.signature, 'PNG', margin + 1, y + 1, 58, sigHeight - 2); } catch { /* skip */ }
  } else {
    doc.setFontSize(6); doc.text('Signature on file', margin + 5, y + sigHeight / 2);
  }

  // Footer
  doc.setFontSize(6); doc.setTextColor(128, 128, 128);
  doc.text(`Generated: ${format(new Date(), 'MMM d, yyyy h:mm a')}`, margin, 287);
  doc.text('LETSPLAY Trampoline Park', pageWidth - margin, 287, { align: 'right' });
  doc.setTextColor(0, 0, 0);
};
