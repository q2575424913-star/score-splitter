/**
 * Excel 读写工具
 * 使用 xlsx (SheetJS) 库处理 .xlsx 和 .csv 文件
 */

import * as XLSX from 'xlsx';
import type { Student, StudentResult, ScoreComponent, ColumnMapping } from '../types';

/** 读取 Excel 文件并返回原始数据 */
export function readExcelFile(file: File): Promise<{ headers: string[]; rows: string[][] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];

        // 转为二维数组，raw: true 保留原始值
        const json = XLSX.utils.sheet_to_json<string[]>(sheet, {
          header: 1,
          raw: true,
          defval: '',
        });

        if (json.length === 0) {
          resolve({ headers: [], rows: [] });
          return;
        }

        // 第一行作为表头
        const headers = json[0].map(c => String(c).trim());
        const rows = json.slice(1).map(row =>
          row.map(c => String(c).trim())
        ).filter(row => row.some(c => c.length > 0));

        resolve({ headers, rows });
      } catch (err) {
        reject(new Error(`无法解析文件: ${err}`));
      }
    };

    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsArrayBuffer(file);
  });
}

/** 从行列数据解析学生列表 */
export function parseStudentsFromGrid(
  headers: string[],
  rows: string[][],
  mapping?: ColumnMapping,
): { students: Student[]; mapping: ColumnMapping } {
  // 如果没有映射，自动检测
  let finalMapping = mapping;
  if (!finalMapping) {
    // 用表头检测
    const nameIdx = headers.findIndex(h =>
      h.includes('姓名') || h.includes('名字') || h.toLowerCase() === 'name'
    );
    const scoreIdx = headers.findIndex(h =>
      h.includes('总分') || h.includes('成绩') || h.includes('分数') ||
      h.toLowerCase() === 'score' || h.toLowerCase() === 'total'
    );
    const idIdx = headers.findIndex(h =>
      h.includes('学号') || h.includes('编号') ||
      h.toLowerCase() === 'id' || h.toLowerCase() === 'no'
    );

    finalMapping = {
      studentIdCol: idIdx >= 0 ? idIdx : -1,
      nameCol: nameIdx >= 0 ? nameIdx : 0,
      scoreCol: scoreIdx >= 0 ? scoreIdx : (nameIdx === 0 ? 1 : 0),
    };
  }

  const students: Student[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (row.length < 2) continue;

    const name = row[finalMapping.nameCol]?.trim();
    const scoreStr = row[finalMapping.scoreCol]?.trim();
    const studentId = finalMapping.studentIdCol != null && finalMapping.studentIdCol >= 0
      ? row[finalMapping.studentIdCol]?.trim()
      : undefined;

    if (!name) continue;
    const totalScore = parseInt(scoreStr, 10);
    if (isNaN(totalScore)) continue;

    students.push({
      id: `student_${i}`,
      studentId: studentId || undefined,
      name,
      totalScore,
    });
  }

  return { students, mapping: finalMapping };
}

/** 导出结果为 Excel 文件并触发下载 */
export function exportToExcel(
  results: StudentResult[],
  components: ScoreComponent[],
  filename: string = '成绩拆分结果.xlsx',
): void {
  // 构建表头
  const headers: string[] = [];
  if (results.some(r => r.studentId)) headers.push('学号');
  headers.push('姓名');
  headers.push('原始总分');
  components.forEach(c => headers.push(c.name));
  headers.push('重新计算总分');
  headers.push('误差');
  headers.push('状态');

  // 构建数据行
  const rows: (string | number)[][] = results.map(r => {
    const row: (string | number)[] = [];
    if (results.some(res => res.studentId)) row.push(r.studentId || '');
    row.push(r.name);
    row.push(r.originalTotal);
    r.subScores.forEach(s => row.push(s));
    row.push(r.calculatedTotal);
    row.push(r.error);
    row.push(r.warning || (r.status === 'ok' ? '正常' : '警告'));
    return row;
  });

  // 创建工作簿
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '成绩拆分');

  // 下载
  XLSX.writeFile(wb, filename);
}

/** 生成 TSV 格式文本（可直接粘贴到 Excel） */
export function toTSV(
  results: StudentResult[],
  components: ScoreComponent[],
): string {
  // 表头
  const headers: string[] = [];
  if (results.some(r => r.studentId)) headers.push('学号');
  headers.push('姓名');
  headers.push('原始总分');
  components.forEach(c => headers.push(c.name));
  headers.push('重新计算总分');
  headers.push('误差');
  headers.push('状态');

  // 数据行
  const rows = results.map(r => {
    const row: string[] = [];
    if (results.some(res => res.studentId)) row.push(r.studentId || '');
    row.push(r.name);
    row.push(String(r.originalTotal));
    r.subScores.forEach(s => row.push(String(s)));
    row.push(String(r.calculatedTotal));
    row.push(String(r.error));
    row.push(r.warning || (r.status === 'ok' ? '正常' : '警告'));
    return row;
  });

  // Tab 分隔
  return [headers.join('\t'), ...rows.map(r => r.join('\t'))].join('\n');
}
