
const PDFDocument = require('pdfkit');

const generateOfferLetter = (offer, res) => {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 50
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename=offer-letter-${offer._id}.pdf`
  );

  doc.pipe(res);

  // Company heading
  doc
    .fontSize(24)
    .font('Helvetica-Bold')
    .text('HIRECONNECT', { align: 'center' });

  doc.moveDown(0.5);

  doc
    .fontSize(18)
    .text('EMPLOYMENT OFFER LETTER', { align: 'center' });

  doc.moveDown(2);

  // Date
  doc
    .fontSize(11)
    .font('Helvetica')
    .text(`Date: ${new Date().toLocaleDateString('en-IN')}`);

  doc.moveDown(2);

  // Candidate details
  doc.text(`Dear ${offer.candidate},`);

  doc.moveDown();

  doc.text(
    `We are pleased to offer you the position of ${offer.position} at HireConnect.`
  );

  doc.moveDown();

  doc.text('Your offer details are as follows:');

  doc.moveDown();

  doc.font('Helvetica-Bold').text('Position: ', { continued: true });
  doc.font('Helvetica').text(offer.position);

  doc.font('Helvetica-Bold').text('Offered Salary: ', { continued: true });
  doc.font('Helvetica').text(`INR ${offer.salary.toLocaleString('en-IN')}`);

  doc.font('Helvetica-Bold').text('Joining Date: ', { continued: true });
  doc.font('Helvetica').text(
    new Date(offer.joiningDate).toLocaleDateString('en-IN')
  );

  doc.moveDown(2);

  doc.text(
    'We look forward to welcoming you. Please confirm your acceptance of this offer.'
  );

  doc.moveDown(2);

  doc.text('Best Regards,');

  doc.moveDown();

  doc.font('Helvetica-Bold').text('HR Department');
  doc.font('Helvetica').text('HireConnect');

  doc.end();
};

module.exports = generateOfferLetter;
