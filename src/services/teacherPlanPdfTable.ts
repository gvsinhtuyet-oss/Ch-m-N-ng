export interface PdfText {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

type Line = { y: number; parts: PdfText[] };
type Column = { key: string; x: number; right: number };
type Header = { end: number; columns: Column[] };
const columnsByLabel: [string, RegExp][] = [
  ['Môn học', /^mon(?: hoc)?$/],
  ['Tuần', /^tuan/],
  ['Khối', /^(khoi|lop)(?: lop)?$/],
  ['Tên bài', /^(ten bai|bai hoc|ten chu de|ten tiet)/],
  ['Nội dung tích hợp', /^(noi dung|chu de gddp)/],
  ['Địa chỉ tích hợp', /^(dia chi|vi tri|hoat dong)/],
  ['Hình thức', /^(muc do|hinh thuc)/],
  ['Yêu cầu cần đạt', /^yeu cau/],
  ['Gợi ý tổ chức', /^goi y/],
  ['Ghi chú', /^ghi chu/],
  ['STT', /^(stt|tt|so thu tu)$/],
];
const essential = ['Môn học', 'Tên bài', 'Nội dung tích hợp'];
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();

function linesFromText(parts: PdfText[]): Line[] {
  const lines: Line[] = [];
  for (const part of [...parts].sort((a,b) => b.y - a.y || a.x - b.x)) {
    if (!part.text.trim()) continue;
    const line = lines[lines.length - 1];
    if (line && Math.abs(part.y - line.y) <= 2.5) line.parts.push(part);
    else lines.push({ y: part.y, parts: [part] });
  }

  for (const line of lines) {
    line.parts.sort((a,b) => a.x - b.x);
    const cells: PdfText[] = [];
    for (const part of line.parts) {
      const previous = cells[cells.length - 1];
      if (previous && part.x - previous.x - previous.width <= Math.max(3.5, part.height * 0.38)) {
        previous.text += ' ' + part.text;
        previous.width = Math.max(previous.width, part.x + part.width - previous.x);
      } else cells.push({ ...part });
    }
    line.parts = cells;
  }
  return lines;
}

function columnsOn(line: Line): Column[] {
  return line.parts.flatMap(part => {
    const label = normalize(part.text);
    const key = columnsByLabel.find(([, pattern]) => pattern.test(label))?.[0];
    return key ? [{ key, x: part.x, right: part.x + part.width }] : [];
  });
}

function isHeader(columns: Column[]) {
  const keys = columns.map(column => column.key);
  return essential.every(key => keys.includes(key)) && new Set(keys).size === keys.length;
}

function findHeader(lines: Line[]): Header | undefined {
  for (const [index, line] of lines.entries()) {
    const columns = columnsOn(line);
    const next = lines[index + 1];
    if (next && line.y - next.y <= 16 && line.parts.length >= 3) {
      const continued = line.parts.flatMap(part => {
        const below = next.parts.find(item => Math.abs(item.x - part.x) < 6);
        const label = normalize(part.text + ' ' + (below?.text || ''));
        const key = columnsByLabel.find(([, pattern]) => pattern.test(label))?.[0];
        return key ? [{ key, x: part.x, right: part.x + part.width }] : columnsOn({ ...line, parts: [part] });
      });
      if (!isHeader(columns) && isHeader(continued)) return { end: index + 1, columns: continued };
    }
    if (isHeader(columns)) return { end: index, columns };
  }
}

function columnBounds(columns: Column[], body: Line[]) {
  // Centered headings can be much farther right than the starts of body cells.
  const aligned = body.find(line => line.parts.length === columns.length
    && line.parts.every((part, index) => {
      const column = columns[index];
      const previous = columns[index - 1];
      if (part.x > column.right + 5 || (previous && part.x <= previous.x)) return false;
      if (column.key === 'STT') return /^\d+[.)]?$/.test(part.text.trim());
      if (column.key === 'Tuần') return /^(?:tuần\s*)?\d{1,2}(?:\s|[–/-]|$)/i.test(part.text.trim());
      return true;
    }));
  if (aligned) return aligned.parts.map(part => part.x - Math.max(4, part.height / 2));

  return columns.map((column, index) => {
    if (!index) return column.x - 25;
    const previous = columns[index - 1];
    return Math.min(column.x - 2, (previous.right + column.x) / 2);
  });
}

function rowFromLine(line: Line, bounds: number[]) {
  const cells = bounds.map(() => '');
  for (const part of line.parts) {
    let index = bounds.length - 1;
    while (index >= 0 && part.x < bounds[index]) index--;
    if (index >= 0) cells[index] = [cells[index], part.text.trim()].filter(Boolean).join(' ');
  }
  return cells;
}

export function readPlanTable(pages: PdfText[][]) {
  const rows: string[][] = [];
  const skippedPages: number[] = [];
  let columns: Column[] = [];
  let unconfirmed = 0;
  for (const [pageIndex, parts] of pages.entries()) {
    const lines = linesFromText(parts);
    const header = findHeader(lines);
    if (header) {
      const found = header.columns;
      if (!columns.length) columns = found;
      if (found.map(column => column.key).join('|') !== columns.map(column => column.key).join('|')) {
        skippedPages.push(pageIndex + 1);
        continue;
      }
    }
    if (!lines.length || !columns.length) {
      skippedPages.push(pageIndex + 1);
      continue;
    }
    const body = lines.slice((header?.end ?? -1) + 1);
    const bounds = columnBounds(header?.columns ?? columns, body);
    const col = (key: string) => columns.findIndex(column => column.key === key);
    const subject = col('Môn học'), lesson = col('Tên bài'), content = col('Nội dung tích hợp');
    const serial = col('STT'), week = col('Tuần');
    let current: string[] | undefined;
    let previousY: number | undefined;
    let previousSubject = '';
    const before = rows.length;
    const finish = () => {
      if (!current) return;
      if (current[subject] && current[lesson] && current[content]) {
        rows.push(current);
        previousSubject = current[subject];
      } else unconfirmed++;
      current = undefined;
    };
    for (const line of body) {
      if (line.parts.length === 1 && /^\s*(?:trang\s*)?\d+\s*$/i.test(line.parts[0].text)) continue;
      const cells = rowFromLine(line, bounds);
      if (!cells.some(Boolean)) continue;
      const hasSubject = Boolean(cells[subject]);
      const hasLesson = Boolean(cells[lesson]);
      const hasContent = Boolean(cells[content]);
      const hasMarker = /^\d+[.)]?$/.test(cells[serial] || '') || /^(?:tuần\s*)?\d{1,2}$/i.test(cells[week] || '');
      const rowGap = previousY !== undefined && previousY - line.y > Math.max(16, line.parts[0].height * 1.65);
      const hasRowStart = hasMarker || (hasSubject && (hasLesson || hasContent))
        || (hasLesson && hasContent && rowGap);
      if (hasRowStart) {
        finish();
        current = cells;
        current[subject] ||= previousSubject;
      } else if (current && !rowGap) {
        cells.forEach((cell,index) => {
          if (cell) current![index] = [current![index], cell].filter(Boolean).join(' ');
        });
      } else if (hasLesson && hasContent) {
        finish();
        current = cells;
        current[subject] ||= previousSubject;
      } else if (current) {
        if (hasLesson || hasContent) unconfirmed++;
        finish();
      }
      previousY = line.y;
    }
    finish();
    if (before === rows.length) skippedPages.push(pageIndex + 1);
  }

  return {
    rows: [columns.map(column => column.key), ...rows],
    skippedPages,
    unconfirmed,
  };
}
