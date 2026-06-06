/**
 * 从粘贴的表格文本中解析学生数据
 * 支持 Tab 分隔、逗号分隔、空格分隔等常见格式
 */

import type { Student, ColumnMapping } from '../types';

/** 检测分隔符 */
function detectDelimiter(text: string): string {
  const lines = text.trim().split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return '\t';

  const firstLine = lines[0];
  const tabs = (firstLine.match(/\t/g) || []).length;
  const commas = (firstLine.match(/,/g) || []).length;
  const pipes = (firstLine.match(/\|/g) || []).length;

  if (tabs >= commas && tabs >= pipes) return '\t';
  if (commas >= tabs && commas >= pipes) return ',';
  if (pipes >= tabs && pipes >= commas) return '|';
  return '\t';
}

/** 分割行 */
function splitLine(line: string, delimiter: string): string[] {
  return line.split(delimiter).map(s => s.trim()).filter(s => s.length > 0);
}

/** 判断字符串是否是数字 */
function isNumeric(s: string): boolean {
  const trimmed = s.trim();
  if (trimmed === '') return false;
  return !isNaN(Number(trimmed)) && isFinite(Number(trimmed));
}

/** 判断字符串看起来像姓名（包含中文或字母，不包含数字） */
function looksLikeName(s: string): boolean {
  const trimmed = s.trim();
  if (trimmed === '') return false;
  // 包含中文字符
  if (/[一-鿿]/.test(trimmed)) return true;
  // 纯英文字母（可能带空格）
  if (/^[a-zA-Z\s]+$/.test(trimmed) && trimmed.length >= 2) return true;
  return false;
}

/** 判断字符串看起来像学号（纯数字或字母数字混合的短字符串） */
function looksLikeStudentId(s: string): boolean {
  const trimmed = s.trim();
  if (trimmed === '') return false;
  // 纯数字且长度适中（学号通常 4-15 位）
  if (/^\d{4,15}$/.test(trimmed)) return true;
  // 字母数字混合，长度适中
  if (/^[a-zA-Z0-9]{4,15}$/.test(trimmed)) return true;
  return false;
}

/** 判断是否是表头行 */
function isHeaderRow(cells: string[]): boolean {
  const headerKeywords = ['姓名', '名字', '学生', '学号', '总分', '成绩', '分数', 'name', 'score', 'total', 'id', '编号', '序号'];
  const lowerCells = cells.map(c => c.toLowerCase());
  return headerKeywords.some(kw => lowerCells.some(c => c.includes(kw)));
}

/** 自动识别列映射 */
export function detectColumns(headers: string[], sampleRow: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    studentIdCol: -1,
    nameCol: 0,
    scoreCol: 1,
  };

  // 使用表头 + 数据行综合判断
  const cells = headers.length >= sampleRow.length ? headers : sampleRow;

  let nameFound = false;
  let scoreFound = false;
  let idFound = false;

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i].trim();

    if (!nameFound && looksLikeName(cell)) {
      mapping.nameCol = i;
      nameFound = true;
    } else if (!scoreFound && isNumeric(cell)) {
      mapping.scoreCol = i;
      scoreFound = true;
    } else if (!idFound && looksLikeStudentId(cell)) {
      mapping.studentIdCol = i;
      idFound = true;
    }
  }

  // 如果表头有明确关键词，优先使用表头判断
  for (let i = 0; i < headers.length; i++) {
    const h = headers[i].toLowerCase();
    if (h.includes('姓名') || h.includes('名字') || h === 'name') {
      mapping.nameCol = i;
    } else if (h.includes('总分') || h.includes('成绩') || h.includes('分数') || h === 'score' || h === 'total') {
      mapping.scoreCol = i;
    } else if (h.includes('学号') || h.includes('编号') || h === 'id' || h === 'no') {
      mapping.studentIdCol = i;
    }
  }

  // 如果没找到姓名列，用第一个非数字列
  if (!nameFound) {
    for (let i = 0; i < cells.length; i++) {
      if (!isNumeric(cells[i]) && !looksLikeStudentId(cells[i])) {
        mapping.nameCol = i;
        break;
      }
    }
  }

  return mapping;
}

/** 解析粘贴的表格数据 */
export function parsePastedData(text: string): {
  students: Student[];
  headers: string[];
  delimiter: string;
} {
  const trimmed = text.trim();
  if (!trimmed) return { students: [], headers: [], delimiter: '\t' };

  const delimiter = detectDelimiter(trimmed);
  const lines = trimmed.split(/\r?\n/).filter(l => l.trim());
  const rows = lines.map(l => splitLine(l, delimiter));

  if (rows.length === 0) return { students: [], headers: [], delimiter };

  // 判断第一行是否是表头
  let dataStart = 0;
  let headers: string[] = [];
  const firstRow = rows[0];

  if (isHeaderRow(firstRow)) {
    headers = firstRow;
    dataStart = 1;
  }

  // 取数据行
  const dataRows = rows.slice(dataStart);
  if (dataRows.length === 0) return { students: [], headers, delimiter };

  // 自动识别列
  const mapping = detectColumns(headers.length > 0 ? headers : dataRows[0], dataRows[0]);

  // 解析学生数据
  const students: Student[] = [];
  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    if (row.length < 2) continue;

    const name = row[mapping.nameCol]?.trim();
    const scoreStr = row[mapping.scoreCol]?.trim();
    const studentId = mapping.studentIdCol != null && mapping.studentIdCol >= 0
      ? row[mapping.studentIdCol]?.trim()
      : undefined;

    if (!name || !scoreStr) continue;

    const totalScore = parseInt(scoreStr, 10);
    if (isNaN(totalScore)) continue;

    students.push({
      id: `student_${i}`,
      studentId,
      name,
      totalScore,
    });
  }

  return { students, headers, delimiter };
}
