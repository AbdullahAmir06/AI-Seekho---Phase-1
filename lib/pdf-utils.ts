'use client';

import * as pdfjs from 'pdfjs-dist';

// Match the version in package.json
const PDFJS_VERSION = '5.7.284';
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;

export async function extractTextFromPDF(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items.map((item: any) => {
        if ('str' in item) return item.str;
        return '';
      });
      fullText += strings.join(' ') + ' ';
    }

    if (!fullText.trim()) {
      throw new Error('This PDF seems to be empty or contains only images (OCR is not supported).');
    }

    return fullText;
  } catch (error) {
    console.error('PDF extraction failed:', error);
    throw error;
  }
}
