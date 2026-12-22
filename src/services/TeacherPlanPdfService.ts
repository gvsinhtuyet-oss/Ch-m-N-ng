import { readPlanTable, type PdfText } from './teacherPlanPdfTable';

const maxPages = 20;
const maxParts = 24_000;

export async function readTeacherPlanPdf(buffer: ArrayBuffer) {
  if(buffer.byteLength>5*1024*1024)throw Error('Chọn file không quá 5 MB, chỉ chứa bảng kế hoạch.');
  if(!buffer.byteLength)throw Error('Tệp PDF trống.');
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  // Only extract text. There is no viewer, document scripting, image rendering or upload.
  const task = pdfjs.getDocument({ data: buffer, disableFontFace: true, stopAtErrors: true });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > maxPages) throw Error('PDF có hơn 20 trang. Hãy xuất riêng các trang bảng kế hoạch cần nhập.');
    const pages: PdfText[][] = [];
    let partCount = 0;
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      partCount += items.length;
      if (partCount > maxParts) throw Error('PDF chứa quá nhiều nội dung. Hãy xuất riêng bảng kế hoạch cần nhập.');
      const viewport = page.getViewport({ scale: 1 });
      pages.push(items.flatMap(item => {
        if (!('str' in item)) return [];
        const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
        return [{ text: item.str, x, y: -y, width: item.width, height: item.height }];
      }));
      page.cleanup();
    }
    if (!pages.some(page => page.some(part => part.text.trim()))) {
      throw Error('PDF có thể là bản scan hoặc ảnh. Hãy xuất PDF có chữ chọn được từ Word/Excel, hoặc nhập file gốc.');
    }
    const result = readPlanTable(pages);
    if (result.rows.length < 2) {
      throw Error('Chưa đọc được bảng trong PDF. Hãy dùng bảng có cột Môn học, Tên bài, Nội dung tích hợp, hoặc nhập file Word/Excel gốc.');
    }
    const warnings: string[] = [];
    if (result.skippedPages.length) warnings.push('Không lấy được bài từ trang ' + result.skippedPages.join(', ') + '. Hãy đối chiếu với file gốc.');
    if (result.unconfirmed) warnings.push('Có ' + result.unconfirmed + ' dòng chưa xác định đủ thông tin. Hãy đối chiếu trước khi dùng bảng.');
    return { rows: result.rows, warnings };
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') throw Error('PDF có mật khẩu. Hãy chọn bản PDF mở được hoặc nhập file Word/Excel gốc.');
    if (error instanceof pdfjs.InvalidPDFException) throw Error('File PDF không hợp lệ. Hãy mở kiểm tra rồi xuất lại PDF.');
    throw error;
  } finally {
    await task.destroy();
  }
}

