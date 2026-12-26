import { BRAND_LOCKUP } from "./site-config";
import type { ReportImageData } from "./report-image-data";

const WIDTH = 896;
const MARGIN = 36;
const CONTENT_WIDTH = WIDTH - MARGIN * 2;
const SCALE = 2;
const BREAKDOWN_TOP = 296;
const WORKLOADS_TOP = 614;

export async function saveReportScreenshot(report: ReportImageData) {
  await document.fonts.ready;

  const canvas = document.createElement("canvas");
  const drawingContext = canvas.getContext("2d");
  if (!drawingContext) throw new Error("Canvas is unavailable");
  const context = drawingContext;

  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) => styles.getPropertyValue(name).trim();
  const colors = {
    canvas: color("--sidebar"),
    card: color("--card"),
    foreground: color("--foreground"),
    muted: color("--muted-foreground"),
    border: color("--border"),
    signal: color("--primary"),
    positive: color("--savings-text"),
    caution: color("--note-foreground"),
    ink: color("--audit-ink"),
    trace: color("--audit-trace"),
    paper: color("--audit-paper"),
    paperMuted: color("--audit-paper-muted"),
    inkSavings: color("--audit-savings-bright"),
  };
  const fontFamily = getComputedStyle(document.body).fontFamily || "sans-serif";
  const font = (size: number, weight: number) =>
    `${weight} ${size}px ${fontFamily}`;
  context.font = font(15, 400);

  function wrap(value: string, width: number) {
    const lines: string[] = [];
    let line = "";
    for (const word of value.trim().split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && context.measureText(candidate).width > width) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  const workloads = report.workloads.map((entry) => {
    const explanation = wrap(
      [entry.reason, entry.routing].filter(Boolean).join(" "),
      CONTENT_WIDTH - 40,
    );
    return { ...entry, explanation, height: 99 + explanation.length * 21 };
  });
  const footerTop =
    WORKLOADS_TOP +
    41 +
    workloads.reduce((total, workload) => total + workload.height + 10, 0);
  const height = footerTop + 88;
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  context.scale(SCALE, SCALE);
  context.textBaseline = "middle";

  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    fill: string,
    options: {
      weight?: number;
      align?: CanvasTextAlign;
      maxWidth?: number;
    } = {},
  ) {
    context.font = font(size, options.weight ?? 400);
    context.textAlign = options.align ?? "left";
    context.fillStyle = fill;
    if (options.maxWidth === undefined) {
      context.fillText(value, x, y);
    } else {
      context.fillText(value, x, y, options.maxWidth);
    }
  }

  function panel(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string | CanvasGradient,
  ) {
    context.beginPath();
    context.roundRect(x, y, w, h, 14);
    context.fillStyle = fill;
    context.fill();
  }

  function rule(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    stroke = colors.border,
  ) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = stroke;
    context.stroke();
  }

  context.fillStyle = colors.canvas;
  context.fillRect(0, 0, WIDTH, height);
  rule(MARGIN, 0, MARGIN, height);
  rule(WIDTH - MARGIN, 0, WIDTH - MARGIN, height);

  context.save();
  context.translate(MARGIN + 14, 24);
  context.scale(20 / 256, 20 / 256);
  context.beginPath();
  context.moveTo(60, 24);
  context.lineTo(220, 24);
  context.lineTo(220, 64);
  context.lineTo(76, 64);
  context.lineTo(76, 108);
  context.lineTo(128, 108);
  context.lineTo(88, 148);
  context.lineTo(36, 148);
  context.lineTo(36, 48);
  context.closePath();
  context.fillStyle = colors.foreground;
  context.fill();
  context.beginPath();
  context.moveTo(196, 232);
  context.lineTo(36, 232);
  context.lineTo(36, 192);
  context.lineTo(180, 192);
  context.lineTo(180, 148);
  context.lineTo(128, 148);
  context.lineTo(168, 108);
  context.lineTo(220, 108);
  context.lineTo(220, 208);
  context.closePath();
  context.fillStyle = colors.signal;
  context.fill();
  context.restore();

  text(BRAND_LOCKUP, MARGIN + 42, 34, 15, colors.muted, { weight: 600 });
  text(
    report.saved ? "Saved report" : "Estimate preview",
    WIDTH - MARGIN - 14,
    34,
    14,
    colors.muted,
    { align: "right" },
  );
  text("LLM cost savings report", MARGIN + 14, 83, 38, colors.foreground, {
    weight: 700,
  });

  const savingsWidth = 468;
  const spendingX = MARGIN + savingsWidth + 12;
  const gradient = context.createLinearGradient(
    MARGIN,
    114,
    MARGIN + savingsWidth,
    266,
  );
  gradient.addColorStop(0.46, colors.ink);
  gradient.addColorStop(
    1,
    `color-mix(in oklab, ${colors.ink} 55%, ${colors.signal})`,
  );
  panel(MARGIN, 114, savingsWidth, 154, gradient);
  panel(spendingX, 114, CONTENT_WIDTH - savingsWidth - 12, 154, colors.card);
  context.save();
  context.globalAlpha = 0.25;
  for (let index = 0; index < 7; index += 1) {
    const x = MARGIN + savingsWidth - 18 - index * 22;
    rule(x, 130, x, 251, colors.trace);
  }
  rule(
    MARGIN + savingsWidth - 150,
    202,
    MARGIN + savingsWidth - 18,
    202,
    colors.trace,
  );
  rule(
    MARGIN + savingsWidth - 150,
    224,
    MARGIN + savingsWidth - 18,
    224,
    colors.trace,
  );
  context.restore();
  text("Estimated annual savings", MARGIN + 22, 143, 15, colors.paperMuted, {
    weight: 600,
  });
  text(
    report.annualSavings,
    MARGIN + 22,
    188,
    46,
    report.hasSavings ? colors.inkSavings : colors.paper,
    { weight: 700, maxWidth: savingsWidth - 44 },
  );
  const monthly = `${report.monthlySavings}/mo saved${report.hasSavings ? ` · ${report.savingsPercent} lower` : ""}`;
  text(monthly, MARGIN + 22, 237, 15, colors.paper, {
    maxWidth: savingsWidth - 44,
  });

  const amountX = WIDTH - MARGIN - 20;
  text("Monthly spend", spendingX + 20, 145, 15, colors.foreground, {
    weight: 600,
  });
  text("Current · list rates", spendingX + 20, 188, 14, colors.muted);
  text(report.currentSpend, amountX, 188, 20, colors.foreground, {
    align: "right",
    weight: 650,
    maxWidth: 170,
  });
  rule(spendingX + 20, 211, amountX, 211);
  text("Optimized", spendingX + 20, 235, 14, colors.muted);
  text(
    report.optimizedSpend,
    amountX,
    235,
    20,
    report.hasSavings ? colors.positive : colors.foreground,
    { align: "right", weight: 650, maxWidth: 170 },
  );

  panel(MARGIN, BREAKDOWN_TOP, CONTENT_WIDTH, 292, colors.card);
  const chartX = MARGIN + 20;
  text(
    "What changed your bill",
    chartX,
    BREAKDOWN_TOP + 28,
    22,
    colors.foreground,
    { weight: 700 },
  );
  text("Monthly costs in USD", chartX, BREAKDOWN_TOP + 52, 13, colors.muted);
  const plotWidth = 365;
  const plotTop = BREAKDOWN_TOP + 76;
  const plotHeight = 154;
  const plotBottom = plotTop + plotHeight;
  const peak = Math.max(
    1,
    ...report.stages.map(({ offset, span }) => offset + span),
  );
  const columnWidth = plotWidth / Math.max(report.stages.length, 1);
  const valueX = MARGIN + 408;

  for (let step = 0; step <= 3; step += 1) {
    const y = plotTop + (plotHeight * step) / 3;
    rule(chartX, y, chartX + plotWidth, y);
  }
  rule(valueX, BREAKDOWN_TOP + 64, valueX, BREAKDOWN_TOP + 269);
  text("Stage", valueX + 18, BREAKDOWN_TOP + 76, 13, colors.muted, {
    weight: 600,
  });
  text("Change", amountX - 106, BREAKDOWN_TOP + 76, 13, colors.muted, {
    align: "right",
    weight: 600,
  });
  text("Total / mo", amountX, BREAKDOWN_TOP + 76, 13, colors.muted, {
    align: "right",
    weight: 600,
  });
  report.stages.forEach((stage, index) => {
    const midpoint = chartX + columnWidth * (index + 0.5);
    const height = Math.max(2, (stage.span / peak) * plotHeight);
    const bottom = plotBottom - (stage.offset / peak) * plotHeight;
    const fill = {
      baseline: colors.foreground,
      final: colors.signal,
      savings: colors.positive,
      increase: colors.caution,
      neutral: colors.muted,
    }[stage.kind];
    context.fillStyle = fill;
    context.fillRect(
      midpoint - 15,
      Math.max(plotTop, bottom - height),
      30,
      height,
    );
    text(stage.shortLabel, midpoint, plotBottom + 19, 12, colors.muted, {
      align: "center",
      maxWidth: columnWidth,
    });
    const y = BREAKDOWN_TOP + 104 + index * 27;
    rule(valueX + 18, y - 13, amountX, y - 13);
    text(stage.label, valueX + 18, y, 13, colors.foreground, { maxWidth: 165 });
    text(stage.change, amountX - 106, y, 13, fill, {
      align: "right",
      maxWidth: 96,
    });
    text(stage.total, amountX, y, 13, colors.foreground, {
      align: "right",
      weight: 600,
      maxWidth: 96,
    });
  });
  text(
    "Changes are applied in order. Displayed values are rounded.",
    chartX,
    BREAKDOWN_TOP + 270,
    12,
    colors.muted,
  );

  text(
    "Workload recommendations",
    MARGIN + 14,
    WORKLOADS_TOP + 13,
    23,
    colors.foreground,
    { weight: 700 },
  );
  let y = WORKLOADS_TOP + 41;
  for (const workload of workloads) {
    panel(MARGIN, y, CONTENT_WIDTH, workload.height, colors.card);
    text(
      `Workload ${workload.number} · ${workload.task} · ${workload.quality}`,
      MARGIN + 20,
      y + 23,
      13,
      colors.muted,
      { maxWidth: CONTENT_WIDTH - 40 },
    );
    text(workload.current, MARGIN + 20, y + 49, 17, colors.foreground, {
      weight: 650,
      maxWidth: 460,
    });
    text(
      `${workload.before} → ${workload.after}/mo`,
      amountX,
      y + 49,
      15,
      colors.foreground,
      { weight: 600, align: "right", maxWidth: 280 },
    );
    text(`${workload.calls} calls/mo`, MARGIN + 20, y + 72, 13, colors.muted);
    workload.explanation.forEach((part, index) => {
      text(part, MARGIN + 20, y + 94 + index * 21, 15, colors.foreground, {
        maxWidth: CONTENT_WIDTH - 40,
      });
    });
    y += workload.height + 10;
  }
  rule(MARGIN + 14, footerTop + 12, WIDTH - MARGIN - 14, footerTop + 12);
  text(
    `Official list rates checked ${report.catalogCheckedOn}`,
    MARGIN + 14,
    footerTop + 35,
    13,
    colors.muted,
  );
  text(
    "Annual savings assume 12 months at the same usage.",
    MARGIN + 14,
    footerTop + 57,
    13,
    colors.muted,
  );

  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG encoding failed"));
    }, "image/png");
  });
  const url = URL.createObjectURL(png);
  const download = document.createElement("a");
  download.href = url;
  download.download = "submeter-report.png";
  document.body.append(download);
  try {
    download.click();
  } finally {
    download.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}
