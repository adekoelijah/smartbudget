import { loadPdf, numberPages, pdfMoney } from "../../utils/pdf";
import { formatDay, summarize } from "../dashboard/dashboardView";

export const downloadPdf = async (filename, list, scope) => {
  const { pdf, table } = await loadPdf({ orientation: "landscape" });
  const summary = summarize(list);

  pdf.setFontSize(18);
  pdf.text("SmartBudget transactions", 14, 18);
  pdf.setFontSize(9);
  const header = pdf.splitTextToSize(`${scope}. Generated ${new Date().toLocaleString("en-NG")}.`, 265);
  pdf.text(header, 14, 25);
  const top = 25 + header.length * 5;
  pdf.text(`Money in: ${pdfMoney(summary.income)}    Money out: ${pdfMoney(summary.expense)}    Net: ${pdfMoney(summary.net)}`, 14, top);

  table(
    {
      startY: top + 5,
      head: [["Date", "Title", "Category", "Type", "Amount", "Note"]],
      body: list.map((item) => [formatDay(item.day), item.title, item.category, item.type, pdfMoney(item.amount), item.note]),
      columnStyles: { 1: { cellWidth: 60 }, 5: { cellWidth: 75 } },
    },
    [4]
  );

  numberPages(pdf);
  pdf.save(filename);
};
