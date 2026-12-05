// Shared parts of the PDF exports.

// The built-in PDF fonts have no naira sign.
export const pdfMoney = (value) => `NGN ${value.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Loaded on demand: the PDF library is large and most visits never use it.
export const loadPdf = async (options) => {
  const [{ default: JsPdf }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const pdf = new JsPdf(options);

  // Draws a table with the `right` columns aligned right, and returns where it ended.
  const table = (settings, right = []) => {
    autoTable(pdf, {
      styles: { fontSize: 8 },
      headStyles: { fillColor: [15, 23, 42] },
      ...settings,
      didParseCell: ({ column, cell }) => {
        if (right.includes(column.index)) cell.styles.halign = "right";
      },
    });
    return pdf.lastAutoTable.finalY;
  };

  return { pdf, table };
};

export const numberPages = (pdf) => {
  const total = pdf.getNumberOfPages();
  const { width, height } = { width: pdf.internal.pageSize.getWidth(), height: pdf.internal.pageSize.getHeight() };

  for (let page = 1; page <= total; page += 1) {
    pdf.setPage(page);
    pdf.setFontSize(8);
    pdf.text(`Page ${page} of ${total}`, width - 14, height - 8, { align: "right" });
  }
};
