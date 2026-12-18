import { useMemo, useState, useEffect, useRef } from "react";
import {
  CalendarRange,
  ChartNoAxesCombined,
  FileImage,
  FileText,
  Printer,
  X,
} from "lucide-react";
import { formatAmount } from "../utils/money.js";
import {
  useMonthlyReportQuery,
  useYearlyReportQuery,
} from "../services/api.js";

const monthName = (month) =>
  new Date(2000, month - 1, 1).toLocaleDateString("en", { month: "long" });
const plainAmount = (value) => formatAmount(value);
const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
const generatedAt = () =>
  new Date().toLocaleString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
const transactionTitle = (item) =>
  item.sourceNote?.title || item.category || "Transaction";
const transactionDetails = (item) => item.description || "-";
const paymentLabel = (item) => item.paymentMethod || "Cash";

export default function SummaryCenter({ transactions = [] }) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const [mode, setMode] = useState("monthly");
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [preview, setPreview] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [monthlyPage, setMonthlyPage] = useState(1);
  const a4PagesRef = useRef(null);
  const [previewScale, setPreviewScale] = useState(1);
  const monthlyPageSize = 10;
  useEffect(
    () => () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    },
    [pdfPreviewUrl],
  );
  useEffect(() => {
    if (!preview) return undefined;
    const host = a4PagesRef.current;
    if (!host) return undefined;
    const updateScale = () => {
      const available = Math.max(280, host.clientWidth - 24);
      setPreviewScale(Math.min(1, available / 794));
    };
    updateScale();
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScale)
        : null;
    observer?.observe(host);
    window.addEventListener("resize", updateScale);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [preview]);
  const { data: yearData } = useYearlyReportQuery(year);
  const { data: monthData } = useMonthlyReportQuery({ year, month });
  const yearly = yearData?.report || {};
  const monthly = monthData?.report || {};
  const years = useMemo(() => {
    const found = transactions
      .map((item) => new Date(item.date).getFullYear())
      .filter((value) => Number.isFinite(value));
    const first = found.length ? Math.min(...found) : currentYear;
    return Array.from(
      { length: Math.max(1, currentYear - first + 1) },
      (_, index) => currentYear - index,
    );
  }, [transactions, currentYear]);
  const selected = mode === "monthly" ? monthly : yearly;
  const title =
    mode === "monthly"
      ? `${monthName(month)} ${year}`
      : `${year} Annual Summary`;
  const income = Number(selected.income || 0);
  const expense = Number(selected.expense || 0);
  const balance = Number(selected.balance ?? income - expense);
  const monthlyTransactions = useMemo(
    () =>
      [...(monthly.transactions || [])].sort((a, b) => {
        const createdA = new Date(a.createdAt || a.date || 0).getTime();
        const createdB = new Date(b.createdAt || b.date || 0).getTime();
        if (createdB !== createdA) return createdB - createdA;
        return String(b._id || "").localeCompare(String(a._id || ""));
      }),
    [monthly.transactions],
  );
  const monthlyPageCount = Math.max(
    1,
    Math.ceil(monthlyTransactions.length / monthlyPageSize),
  );
  const paginatedMonthlyTransactions = monthlyTransactions.slice(
    (monthlyPage - 1) * monthlyPageSize,
    monthlyPage * monthlyPageSize,
  );
  useEffect(() => {
    setMonthlyPage(1);
  }, [year, month]);
  useEffect(() => {
    if (monthlyPage > monthlyPageCount) setMonthlyPage(monthlyPageCount);
  }, [monthlyPage, monthlyPageCount]);

  const reportRows =
    mode === "monthly"
      ? monthlyTransactions.map((item, index) => [
          String(index + 1),
          formatDate(item.date),
          item.type === "income" ? "Income" : "Expense",
          transactionTitle(item),
          transactionDetails(item),
          paymentLabel(item),
          plainAmount(item.amount),
        ])
      : Array.from({ length: 12 }, (_, index) => {
          const value = index + 1;
          const item = yearly.monthly?.[value] || { income: 0, expense: 0 };
          return [
            monthName(value),
            plainAmount(item.income),
            plainAmount(item.expense),
            plainAmount(item.income - item.expense),
          ];
        });
  const rowChunks = (() => {
    if (mode !== "monthly") return [reportRows];
    const chunks = [];
    for (let index = 0; index < reportRows.length; index += 30)
      chunks.push(reportRows.slice(index, index + 30));
    return chunks.length ? chunks : [[]];
  })();

  function renderReportCanvases() {
    const pageWidth = 794;
    const pageHeight = 1123;
    const scale = 2;
    const pages = [];
    const drawText = (
      ctx,
      text,
      x,
      y,
      font = "12px Arial",
      color = "#222222",
      align = "left",
    ) => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(String(text ?? ""), x, y);
    };
    const wrap = (ctx, text, maxWidth, font = "9px Arial") => {
      ctx.font = font;
      const words = String(text ?? "").split(/\s+/);
      const lines = [];
      let line = "";
      words.forEach((word) => {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > maxWidth) {
          lines.push(line);
          line = word;
        } else line = next;
      });
      if (line) lines.push(line);
      return lines.length ? lines : [""];
    };

    rowChunks.forEach((rows, pageIndex) => {
      const canvas = document.createElement("canvas");
      canvas.width = pageWidth * scale;
      canvas.height = pageHeight * scale;
      const ctx = canvas.getContext("2d");
      ctx.scale(scale, scale);
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, pageWidth, pageHeight);
      // Draw the exact wallet mark used by /logo.svg so Preview, PNG and PDF match.
      const walletPath = new Path2D(
        "M22,14.5859a2.5038,2.5038,0,0,0-2-2.4494V10.5859a2.5026,2.5026,0,0,0-2.5-2.5h-.793L12.2676,3.6465a2.5027,2.5027,0,0,0-3.5352,0L4.27,8.1093A2.4944,2.4944,0,0,0,2,10.5859v8a2.5026,2.5026,0,0,0,2.5,2.5h13a2.5026,2.5026,0,0,0,2.5-2.5V17.0353A2.5037,2.5037,0,0,0,22,14.5859ZM9.44,4.3535a1.5012,1.5012,0,0,1,2.121,0L15.293,8.0859H5.707ZM17.5,20.0859H4.5a1.5016,1.5016,0,0,1-1.5-1.5v-8a1.5017,1.5017,0,0,1,1.5-1.5h13a1.5017,1.5017,0,0,1,1.5,1.5v1.5H17.5a2.5,2.5,0,0,0,0,5H19v1.5A1.5016,1.5016,0,0,1,17.5,20.0859Zm2-4h-2a1.5,1.5,0,0,1,0-3h2a1.5,1.5,0,1,1,0,3Z",
      );
      ctx.save();
      ctx.translate(56, 48);
      ctx.scale(29 / 24, 29 / 24);
      ctx.fillStyle = "#90D5FF";
      ctx.fill(walletPath);
      ctx.restore();
      drawText(ctx, "MoneyFlow", 94, 76, "bold 27px Arial", "#111111");
      drawText(
        ctx,
        "PERSONAL FINANCE",
        738,
        75,
        "bold 10px Arial",
        "#333333",
        "right",
      );
      ctx.fillStyle = "#111111";
      ctx.fillRect(56, 93, 682, 2);
      let y = 132;
      if (pageIndex === 0) {
        drawText(ctx, "FINANCIAL SUMMARY", 56, y, "bold 10px Arial", "#333333");
        drawText(ctx, title, 56, y + 39, "bold 28px Arial", "#111111");
        drawText(
          ctx,
          "Income, expenses and net balance for the selected period.",
          56,
          y + 63,
          "12px Arial",
          "#333333",
        );
        y += 88;
        const totals = [
          ["Total income", income],
          ["Total expenses", expense],
          ["Net balance", balance],
        ];
        const gap = 10;
        const cardW = (682 - gap * 2) / 3;
        totals.forEach(([label, amount], index) => {
          const x = 56 + index * (cardW + gap);
          ctx.fillStyle = "#F5F5F5";
          ctx.strokeStyle = "#BDBDBD";
          ctx.lineWidth = 1;
          ctx.fillRect(x, y, cardW, 48);
          ctx.strokeRect(x, y, cardW, 48);
          drawText(ctx, label, x + 11, y + 17, "10px Arial", "#333333");
          drawText(
            ctx,
            `BDT ${plainAmount(amount)}`,
            x + 11,
            y + 36,
            "bold 12px Arial",
            "#111111",
          );
        });
        y += 67;
      }
      const headers =
        mode === "monthly"
          ? [
              "No.",
              "Date",
              "Type",
              "Title",
              "Details",
              "Payment method",
              "Amount (BDT)",
            ]
          : ["Month", "Income", "Expenses", "Net"];
      const widths =
        mode === "monthly"
          ? [34, 78, 62, 130, 170, 90, 118]
          : [170.5, 170.5, 170.5, 170.5];
      if (pageIndex === 0) {
        drawText(
          ctx,
          mode === "monthly" ? "Income & expense details" : "Monthly breakdown",
          56,
          y + 1,
          "bold 15px Arial",
          "#111111",
        );
        y += 17;
      }
      ctx.fillStyle = "#EEEEEE";
      ctx.fillRect(56, y, 682, 25);
      let x = 56;
      headers.forEach((header, index) => {
        if (mode === "monthly") {
          const isAmount = index === headers.length - 1;
          drawText(ctx, header, isAmount ? x + widths[index] - 7 : x + 6, y + 16, "bold 9px Arial", "#111111", isAmount ? "right" : "left");
        } else {
          drawText(ctx, header, x + widths[index] / 2, y + 16, "bold 9px Arial", "#111111", "center");
        }
        x += widths[index];
      });
      y += 25;
      const footerY = pageHeight - 112;
      const WRAPPED_COLUMNS = [3, 4];
      const preparedRows = rows.map((row) => ({
        row,
        wrapped: row.map((cell, index) =>
          mode === "monthly" && WRAPPED_COLUMNS.includes(index)
            ? wrap(ctx, cell, widths[index] - 14, "9px Arial")
            : null,
        ),
      }));
      const minimumHeights = preparedRows.map(({ wrapped }) =>
        mode === "monthly"
          ? Math.max(
              18,
              Math.max(
                ...wrapped.map((lines) => (lines ? lines.length : 0)),
              ) *
                10 +
                6,
            )
          : 25,
      );
      const minimumTotal = minimumHeights.reduce(
        (sum, value) => sum + value,
        0,
      );
      const availableRowsHeight = Math.max(minimumTotal, footerY - y - 10);
      // Fill a full 30-row page (and the yearly overview), but keep a short
      // continuation page anchored at the top instead of vertically centering it.
      const shouldStretchRows = mode !== "monthly" || rows.length === 30;
      const extraPerRow =
        preparedRows.length && shouldStretchRows
          ? Math.max(
              0,
              (availableRowsHeight - minimumTotal) / preparedRows.length,
            )
          : 0;
      preparedRows.forEach(({ row, wrapped }, rowIndex) => {
        const rowHeight = minimumHeights[rowIndex] + extraPerRow;
        ctx.strokeStyle = "#D0D0D0";
        ctx.beginPath();
        ctx.moveTo(56, y + rowHeight);
        ctx.lineTo(738, y + rowHeight);
        ctx.stroke();
        x = 56;
        row.forEach((cell, index) => {
          const lines = wrapped[index];
          if (lines) {
            const lineHeight = 10;
            const textBlockHeight = lines.length * lineHeight;
            const firstBaseline =
              y + Math.max(12, (rowHeight - textBlockHeight) / 2 + 9);
            lines.forEach((line, lineIndex) =>
              drawText(
                ctx,
                line,
                x + 6,
                firstBaseline + lineIndex * lineHeight,
                "9px Arial",
                "#222222",
                "left",
              ),
            );
          } else {
            const isAmount = mode === "monthly" && index === row.length - 1;
            drawText(
              ctx,
              cell,
              isAmount ? x + widths[index] - 7 : mode === "monthly" ? x + 6 : x + widths[index] / 2,
              y + rowHeight / 2 + 3,
              "9px Arial",
              "#222222",
              isAmount ? "right" : mode === "monthly" ? "left" : "center",
            );
          }
          x += widths[index];
        });
        y += rowHeight;
      });
      if (rowChunks.length > 1) {
        drawText(
          ctx,
          `${pageIndex + 1} / ${rowChunks.length}`,
          pageWidth / 2,
          pageHeight - 48,
          "bold 10px Arial",
          "#555555",
          "center",
        );
      }
      if (pageIndex === rowChunks.length - 1) {
        ctx.fillStyle = "#111111";
        ctx.fillRect(56, footerY, 682, 2);
        drawText(
          ctx,
          "Summation",
          56,
          footerY + 23,
          "bold 11px Arial",
          "#111111",
        );
        drawText(
          ctx,
          `Income − Expenses = BDT ${plainAmount(balance)}`,
          738,
          footerY + 23,
          "bold 11px Arial",
          "#111111",
          "right",
        );
        ctx.fillStyle = "#D0D0D0";
        ctx.fillRect(56, footerY + 39, 682, 1);
        drawText(
          ctx,
          `Generated by MoneyFlow · ${generatedAt()}`,
          56,
          footerY + 61,
          "9px Arial",
          "#444444",
        );
        drawText(
          ctx,
          "Developed by: Abdur Rab",
          738,
          footerY + 61,
          "bold 9px Arial",
          "#222222",
          "right",
        );
      }
      pages.push(canvas);
    });
    return pages;
  }

  function makePdfBlob(canvases) {
    const encoder = new TextEncoder();
    const chunks = [];
    const offsets = [0];
    let length = 0;
    const append = (part) => {
      const bytes = typeof part === "string" ? encoder.encode(part) : part;
      chunks.push(bytes);
      length += bytes.length;
    };
    const pageCount = canvases.length;
    const objectCount = 2 + pageCount * 3;
    append("%PDF-1.4\n%MoneyFlow\n");
    const object = (id, body) => {
      offsets[id] = length;
      append(`${id} 0 obj\n`);
      append(body);
      append("\nendobj\n");
    };
    object(1, "<< /Type /Catalog /Pages 2 0 R >>");
    const kids = canvases.map((_, index) => `${3 + index * 3} 0 R`).join(" ");
    object(2, `<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>`);
    canvases.forEach((canvas, index) => {
      const pageId = 3 + index * 3;
      const imageId = pageId + 1;
      const contentId = pageId + 2;
      const dataUrl = canvas.toDataURL("image/jpeg", 0.96);
      const binary = atob(dataUrl.split(",")[1]);
      const imageBytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1)
        imageBytes[i] = binary.charCodeAt(i);
      object(
        pageId,
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`,
      );
      offsets[imageId] = length;
      append(
        `${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\nstream\n`,
      );
      append(imageBytes);
      append("\nendstream\nendobj\n");
      const stream = "q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ";
      object(
        contentId,
        `<< /Length ${encoder.encode(stream).length} >>\nstream\n${stream}\nendstream`,
      );
    });
    const xrefOffset = length;
    append(`xref\n0 ${objectCount + 1}\n0000000000 65535 f \n`);
    for (let id = 1; id <= objectCount; id += 1)
      append(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
    append(
      `trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
    );
    return new Blob(chunks, { type: "application/pdf" });
  }

  async function exportPdf() {
    setPdfBusy(true);
    try {
      const canvases = renderReportCanvases();
      const blob = makePdfBlob(canvases);
      const url = URL.createObjectURL(blob);
      setPdfPreviewUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return url;
      });
    } catch (error) {
      console.error("Could not generate PDF:", error);
      window.alert("PDF export failed. Please try again.");
    } finally {
      setPdfBusy(false);
    }
  }

  function downloadPdf() {
    if (!pdfPreviewUrl) return;
    const link = document.createElement("a");
    link.href = pdfPreviewUrl;
    link.download = `MoneyFlow-${mode}-${year}${mode === "monthly" ? `-${String(month).padStart(2, "0")}` : ""}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function downloadImage() {
    try {
      const pages = renderReportCanvases();
      const baseName = `MoneyFlow-${mode}-${year}${mode === "monthly" ? `-${String(month).padStart(2, "0")}` : ""}`;
      for (let index = 0; index < pages.length; index += 1) {
        const page = pages[index];
        const blob = await new Promise((resolve, reject) =>
          page.toBlob(
            (value) =>
              value
                ? resolve(value)
                : reject(new Error(`Could not create page ${index + 1}.`)),
            "image/png",
          ),
        );
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${baseName}-Page-${index + 1}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        await new Promise((resolve) => window.setTimeout(resolve, 180));
        window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
    } catch (error) {
      console.error("Could not export report image:", error);
      window.alert("Image export failed. Please try again.");
    }
  }

  return (
    <section className="!m-0 !mt-0 !min-w-0 !border-0 !bg-[#292E38] !p-5 !shadow-none max-[680px]:!p-4" id="summaries">
      <div className="financial-summary-heading !flex !min-w-0 !items-center !justify-between !gap-3">
        <div className="!flex !min-w-0 !items-center !gap-2.5">
          <span className="mf-icon-tile mf-icon-blue !grid !h-9 !w-9 !shrink-0 !place-items-center !bg-[#323845]"><ChartNoAxesCombined size={17} /></span>
          <div>
          <h3 className="!m-0 !mb-[3px] !text-base !font-semibold !leading-[1.45] !text-[#D8DEE9]">Financial summaries</h3>
          <p className="!m-0 !text-xs !leading-[1.6] !text-[#A0A9B8]">
            Review income, spending and balance by month or year.
          </p>
          </div>
        </div>
      </div>
      <div className="summary-mode-tabs !my-4 !grid !grid-cols-2 !gap-2 !border-b !border-[#414957] !pb-3">
        <button
          className={`!inline-flex !items-center !gap-2 !border !px-3.5 !py-2 !text-xs !font-semibold !transition-colors ${mode === "monthly" ? "active !border-[#90D5FF] !bg-[#90D5FF] !text-[#22262E]" : "!border-[#414957] !bg-[#323845] !text-[#A0A9B8] hover:!text-[#D8DEE9]"}`}
          onClick={() => setMode("monthly")}
        >
          <CalendarRange size={15} /> Monthly
        </button>
        <button
          className={`!inline-flex !items-center !gap-2 !border !px-3.5 !py-2 !text-xs !font-semibold !transition-colors ${mode === "yearly" ? "active !border-[#90D5FF] !bg-[#90D5FF] !text-[#22262E]" : "!border-[#414957] !bg-[#323845] !text-[#A0A9B8] hover:!text-[#D8DEE9]"}`}
          onClick={() => setMode("yearly")}
        >
          <ChartNoAxesCombined size={15} /> Yearly
        </button>
      </div>
      {mode === "monthly" ? (
        <div className="!grid !grid-cols-2 !gap-1 max-[680px]:!grid-cols-1">
          <div className="!flex !min-w-0 !flex-col !gap-2">
            <span className="!text-[10px] !font-semibold !tracking-[0.08em] !text-[#A0A9B8]">RUNNING MONTH</span>
            <button
              className={`!flex !w-full !flex-col !items-start !gap-1 !border !px-3.5 !py-3 !text-left ${year === currentYear && month === now.getMonth() + 1 ? "selected !border-[#90D5FF] !bg-[#90D5FF]/10" : "!border-[#414957] !bg-[#323845]"}`}
              onClick={() => {
                setYear(currentYear);
                setMonth(now.getMonth() + 1);
              }}
            >
              <strong className="!text-sm !font-semibold !text-[#D8DEE9]">
                {monthName(now.getMonth() + 1)} {currentYear}
              </strong>
              <span className="!text-xs !text-[#A0A9B8]">Current month summary</span>
            </button>
          </div>
          <div className="!flex !min-w-0 !flex-col !gap-2">
            <span className="!text-[10px] !font-semibold !tracking-[0.08em] !text-[#A0A9B8]">OTHER MONTHS</span>
            <div className="!grid !grid-cols-2 !gap-2 max-[420px]:!grid-cols-1">
              <label className="!flex !min-w-0 !flex-col !gap-1.5 !text-xs !text-[#A0A9B8]">
                Year
                <select className="!min-h-[40px] !w-full !border !border-[#4A5361] !bg-[#323845] !px-2.5 !text-xs !text-[#D8DEE9]"
                  value={year}
                  onChange={(event) => setYear(Number(event.target.value))}
                >
                  {years.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <label className="!flex !min-w-0 !flex-col !gap-1.5 !text-xs !text-[#A0A9B8]">
                Month
                <select className="!min-h-[40px] !w-full !border !border-[#4A5361] !bg-[#323845] !px-2.5 !text-xs !text-[#D8DEE9]"
                  value={month}
                  onChange={(event) => setMonth(Number(event.target.value))}
                >
                  {Array.from({ length: 12 }, (_, index) => index + 1).map(
                    (value) => (
                      <option key={value} value={value}>
                        {monthName(value)}
                      </option>
                    ),
                  )}
                </select>
              </label>
            </div>
          </div>
        </div>
      ) : (
        <div className="!grid !grid-cols-2 !gap-1 max-[680px]:!grid-cols-1">
          <div className="!flex !min-w-0 !flex-col !gap-2">
            <span className="!text-[10px] !font-semibold !tracking-[0.08em] !text-[#A0A9B8]">RUNNING YEAR</span>
            <button
              className={`!flex !w-full !flex-col !items-start !gap-1 !border !px-3.5 !py-3 !text-left ${year === currentYear ? "selected !border-[#90D5FF] !bg-[#90D5FF]/10" : "!border-[#414957] !bg-[#323845]"}`}
              onClick={() => setYear(currentYear)}
            >
              <strong className="!text-sm !font-semibold !text-[#D8DEE9]">{currentYear}</strong>
              <span className="!text-xs !text-[#A0A9B8]">Current financial year</span>
            </button>
          </div>
          <div className="!flex !min-w-0 !flex-col !gap-2">
            <span className="!text-[10px] !font-semibold !tracking-[0.08em] !text-[#A0A9B8]">YEAR HISTORY</span>
            <div className="!flex !flex-wrap !gap-2">
              {years.map((value) => (
                <button
                  key={value}
                  className={`!min-w-[62px] !border !px-3 !py-2 !text-xs !font-semibold ${year === value ? "selected !border-[#90D5FF] !bg-[#90D5FF] !text-[#22262E]" : "!border-[#414957] !bg-[#323845] !text-[#A0A9B8] hover:!text-[#D8DEE9]"}`}
                  onClick={() => setYear(value)}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="!mt-4 !min-w-0 !border !border-[#414957] !bg-[#323845] !p-4">
        <div className="!flex !items-center !justify-between !gap-3 max-[480px]:!flex-wrap">
          <div>
            <span className="!text-[10px] !font-semibold !tracking-[0.08em] !text-[#A0A9B8]">
              {mode === "monthly" ? "MONTHLY RESULT" : "YEARLY RESULT"}
            </span>
            <h4 className="!m-0 !mt-1 !text-lg !font-semibold !text-[#D8DEE9]">{title}</h4>
          </div>
          <button className="!inline-flex !items-center !gap-2 !border !border-[#4A5361] !bg-[#292E38] !px-3 !py-2 !text-xs !font-semibold !text-[#D8DEE9] hover:!border-[#90D5FF]" onClick={() => setPreview(true)}>
            Preview <FileText size={15} />
          </button>
        </div>
        <div className="!mt-4 !grid !grid-cols-3 !gap-1 max-[600px]:!grid-cols-1">
          <div className="!flex !min-w-0 !flex-col !gap-2 !border !border-[#414957] !bg-[#292E38] !p-3">
            <span className="!text-xs !text-[#A0A9B8]">Income</span>
            <strong className="currency-value !text-sm !font-semibold !text-[#D8DEE9]">BDT {plainAmount(income)}</strong>
          </div>
          <div className="!flex !min-w-0 !flex-col !gap-2 !border !border-[#414957] !bg-[#292E38] !p-3">
            <span className="!text-xs !text-[#A0A9B8]">Expenses</span>
            <strong className="currency-value !text-sm !font-semibold !text-[#D8DEE9]">BDT {plainAmount(expense)}</strong>
          </div>
          <div className="!flex !min-w-0 !flex-col !gap-2 !border !border-[#414957] !bg-[#292E38] !p-3">
            <span className="!text-xs !text-[#A0A9B8]">Net balance</span>
            <strong className="currency-value !text-sm !font-semibold !text-[#D8DEE9]">BDT {plainAmount(balance)}</strong>
          </div>
        </div>
        {mode === "monthly" && (
          <p className="!my-3 !text-xs !leading-[1.6] !text-[#A0A9B8]">
            Open Preview for the full transaction breakdown.
          </p>
        )}
        {mode === "yearly" && (
          <div className="!mt-4 !grid !grid-cols-3 !gap-1 max-[680px]:!grid-cols-2 max-[420px]:!grid-cols-1">
            <span className="!col-span-full !text-[10px] !font-semibold !tracking-[0.08em] !text-[#A0A9B8]">MONTH-BY-MONTH</span>
            {Array.from({ length: 12 }, (_, index) => index + 1).map(
              (value) => {
                const item = yearly.monthly?.[value] || {
                  income: 0,
                  expense: 0,
                };
                return (
                  <button
                    key={value}
                    className="!grid !min-w-0 !grid-cols-2 !gap-1 !border !border-[#414957] !bg-[#292E38] !p-3 !text-left hover:!border-[#90D5FF]"
                    onClick={() => {
                      setMonth(value);
                      setMode("monthly");
                    }}
                  >
                    <span className="!text-xs !font-semibold !text-[#D8DEE9]">{monthName(value)}</span>
                    <strong className="currency-value !text-xs !font-semibold !text-[#D8DEE9]">
                      BDT {plainAmount(item.income - item.expense)}
                    </strong>
                    <small className="!col-span-2 !text-[10px] !leading-[1.5] !text-[#A0A9B8]" style={{ fontVariantNumeric: "tabular-nums" }}>
                      Income BDT {plainAmount(item.income)} · Expense BDT{" "}
                      {plainAmount(item.expense)}
                    </small>
                  </button>
                );
              },
            )}
          </div>
        )}
        <div className="!mt-4 !flex !items-center !justify-between !gap-3 !border-t !border-[#414957] !pt-3 !text-xs max-[480px]:!flex-col max-[480px]:!items-start">
          <span className="!text-[#A0A9B8]">Summation</span>
          <strong className="!text-[#D8DEE9]" style={{ fontVariantNumeric: "tabular-nums" }}>Income − Expenses = BDT {plainAmount(balance)}</strong>
        </div>
      </div>
      {preview && (
        <div
          className="summary-preview-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPreview(false);
          }}
        >
          <div
            className="summary-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="A4 financial summary preview"
          >
            <div className="summary-preview-toolbar">
              <strong>Preview</strong>
              <div>
                <button className="secondary-button" onClick={downloadImage}>
                  <FileImage size={15} /> Export image
                </button>
                <button
                  className="secondary-button"
                  onClick={exportPdf}
                  disabled={pdfBusy}
                >
                  <Printer size={15} />{" "}
                  {pdfBusy ? "Preparing PDF…" : "Preview PDF"}
                </button>
                <button
                  className="icon-button"
                  onClick={() => setPreview(false)}
                  aria-label="Close preview"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="a4-report-pages" id="a4-summary" ref={a4PagesRef}>
              {rowChunks.map((rows, pageIndex) => (
                <article
                  className={`a4-summary ${mode === "monthly" && pageIndex > 0 && rows.length < 30 ? "a4-summary-continuation" : ""}`}
                  key={pageIndex}
                  style={{
                    "--report-row-count": Math.max(rows.length, 1),
                    zoom: previewScale,
                  }}
                >
                  <div className="a4-brand">
                    <div className="a4-brand-name">
                      <img src="/logo.svg" alt="" />
                      <strong>MoneyFlow</strong>
                    </div>
                    <span>PERSONAL FINANCE</span>
                  </div>
                  <div className="a4-rule" />
                  {pageIndex === 0 && (
                    <div className="a4-report-intro">
                      <p className="summary-overline">FINANCIAL SUMMARY</p>
                      <h1>{title}</h1>
                      <p className="a4-subtitle">
                        Income, expenses and net balance for the selected period.
                      </p>
                      <div className="a4-total-grid">
                        <div>
                          <span>Total income</span>
                          <strong>BDT {plainAmount(income)}</strong>
                        </div>
                        <div>
                          <span>Total expenses</span>
                          <strong>BDT {plainAmount(expense)}</strong>
                        </div>
                        <div>
                          <span>Net balance</span>
                          <strong>BDT {plainAmount(balance)}</strong>
                        </div>
                      </div>
                    </div>
                  )}
                  {pageIndex === 0 && (
                    <h2>
                      {mode === "monthly"
                        ? "Income & expense details"
                        : "Monthly breakdown"}
                    </h2>
                  )}
                  {mode === "monthly" ? (
                    <table className="a4-transactions-table ledger-7">
                      <thead>
                        <tr>
                          <th>No.</th>
                          <th>Date</th>
                          <th>Type</th>
                          <th>Title</th>
                          <th>Details</th>
                          <th>Payment method</th>
                          <th className="report-amount-cell">Amount (BDT)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row[0]}>
                            {row.map((cell, cellIndex) => (
                              <td
                                key={cellIndex}
                                className={
                                  mode === "monthly" && cellIndex === 6
                                    ? "report-amount-cell"
                                    : ""
                                }
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <table className="a4-yearly-table">
                      <thead>
                        <tr>
                          <th>Month</th>
                          <th>Income</th>
                          <th>Expenses</th>
                          <th>Net</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, index) => (
                          <tr key={index}>
                            {row.map((cell, cellIndex) => (
                              <td
                                key={cellIndex}
                                className={
                                  cellIndex > 0 ? "report-amount-cell" : ""
                                }
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {pageIndex === rowChunks.length - 1 && (
                    <div className="a4-report-ending">
                      <div className="a4-calculation">
                        <span className="!text-[#A0A9B8]">Summation</span>
                        <strong>
                          Income − Expenses = BDT {plainAmount(balance)}
                        </strong>
                      </div>
                      <footer className="a4-report-footer">
                        <span>Generated by MoneyFlow · {generatedAt()}</span>
                        <strong>Develop by: Abdur Rab</strong>
                      </footer>
                    </div>
                  )}
                  {rowChunks.length > 1 && (
                    <div className="a4-page-number">
                      {pageIndex + 1} / {rowChunks.length}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
      {pdfPreviewUrl && (
        <div
          className="pdf-preview-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              URL.revokeObjectURL(pdfPreviewUrl);
              setPdfPreviewUrl("");
            }
          }}
        >
          <div
            className="pdf-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="PDF report preview"
          >
            <div className="pdf-preview-toolbar">
              <strong>PDF Preview</strong>
              <div>
                <button className="primary-button" onClick={downloadPdf}>
                  <FileText size={15} /> Download PDF
                </button>
                <button
                  className="icon-button"
                  onClick={() => {
                    URL.revokeObjectURL(pdfPreviewUrl);
                    setPdfPreviewUrl("");
                  }}
                  aria-label="Close PDF preview"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <iframe title="MoneyFlow PDF preview" src={pdfPreviewUrl} />
          </div>
        </div>
      )}
    </section>
  );
}
