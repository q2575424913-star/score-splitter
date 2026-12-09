import React, { useState, useCallback } from 'react';
import type { StudentResult, ScoreComponent } from '../types';
import { recalculateForStudent } from '../algorithm/generator';
import { exportToExcel, toTSV } from '../utils/excel';
import { copyToClipboard } from '../utils/clipboard';
import NumericInput from './NumericInput';

interface Props {
  results: StudentResult[];
  onResultsChange: (results: StudentResult[]) => void;
  components: ScoreComponent[];
  seed: number;
  roundTotal: boolean;
  onBack: () => void;
}

const Step4Results: React.FC<Props> = ({
  results, onResultsChange, components, seed, roundTotal, onBack,
}) => {
  const [copyMsg, setCopyMsg] = useState('');
  const [editingCell, setEditingCell] = useState<{ studentIdx: number; compIdx: number } | null>(null);

  // 手动编辑小分（接收已验证的数字）
  const handleSubScoreEdit = useCallback((studentIdx: number, compIdx: number, value: number) => {
    const updated = [...results];
    const student = { ...updated[studentIdx] };
    const newSubScores = [...student.subScores];
    newSubScores[compIdx] = Math.min(value, components[compIdx].maxScore);
    student.subScores = newSubScores;

    // 统一公式重新计算
    const recalc = recalculateForStudent(
      newSubScores, components, student.originalTotal, roundTotal,
    );
    student.calculatedTotal = recalc.calculatedTotal;
    student.error = recalc.error;
    student.status = recalc.status;
    student.warning = recalc.error > 0 ? `误差 ${recalc.error} 分` : undefined;

    updated[studentIdx] = student;
    onResultsChange(updated);
  }, [results, components, roundTotal, onResultsChange]);

  // 导出 Excel
  const handleExport = useCallback(() => {
    exportToExcel(results, components);
  }, [results, components]);

  // 复制 TSV
  const handleCopy = useCallback(async () => {
    const tsv = toTSV(results, components);
    const success = await copyToClipboard(tsv);
    if (success) {
      setCopyMsg('已复制到剪贴板！可直接粘贴到 Excel。');
      setTimeout(() => setCopyMsg(''), 3000);
    } else {
      setCopyMsg('复制失败，请手动选择表格复制。');
    }
  }, [results, components]);

  // 统计
  const okCount = results.filter(r => r.status === 'ok').length;
  const warnCount = results.filter(r => r.status === 'warning').length;

  const hasStudentId = results.some(r => r.studentId);

  return (
    <div className="step">
      <h2>步骤 4：结果检查与导出</h2>

      <div className="result-summary">
        <span className="summary-item">生成结果：{results.length} 名学生</span>
        <span className="summary-item ok">✅ 完全匹配：{okCount}</span>
        {warnCount > 0 && <span className="summary-item warn">⚠️ 有误差：{warnCount}</span>}
        <span className="summary-item">随机种子：{seed}</span>
      </div>

      <div className="export-actions">
        <button className="btn btn-success" onClick={handleExport}>
          📥 导出 Excel (.xlsx)
        </button>
        <button className="btn btn-outline" onClick={handleCopy}>
          📋 复制结果（可直接粘贴到 Excel）
        </button>
        {copyMsg && <span className="copy-msg">{copyMsg}</span>}
      </div>

      <div className="result-table-wrap">
        <table className="result-table">
          <thead>
            <tr>
              {hasStudentId && <th>学号</th>}
              <th>姓名</th>
              <th>原始总分</th>
              {components.map(c => <th key={c.id}>{c.name}<br/><small>满分 {c.maxScore}</small></th>)}
              <th>重新计算总分</th>
              <th>误差</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, si) => (
              <tr key={si} className={r.status === 'warning' ? 'row-warning' : ''}>
                {hasStudentId && <td>{r.studentId}</td>}
                <td className="name-cell">{r.name}</td>
                <td className="score-cell original">{r.originalTotal}</td>
                {r.subScores.map((score, ci) => (
                  <td key={ci} className="score-cell editable">
                    <NumericInput
                      value={score}
                      onChange={v => handleSubScoreEdit(si, ci, v)}
                      className="score-edit-input"
                      integer
                      min={0}
                      max={components[ci].maxScore}
                      title={`${components[ci].name}: 0-${components[ci].maxScore}`}
                    />
                  </td>
                ))}
                <td className={`score-cell ${r.calculatedTotal === r.originalTotal ? 'match' : 'mismatch'}`}>
                  {r.calculatedTotal}
                </td>
                <td className={`score-cell ${r.error === 0 ? 'match' : 'mismatch'}`}>
                  {r.error}
                </td>
                <td>
                  {r.status === 'ok' ? (
                    <span className="status-ok">正常</span>
                  ) : (
                    <span className="status-warn" title={r.warning}>⚠ 警告</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="edit-hint">
        <p>💡 点击表格中的小分数字即可编辑。编辑后会自动重新计算总分和误差。</p>
      </div>

      <div className="safety-notice">
        <p>
          ⚠️ <strong>重要提示：</strong>
          本工具用于根据总成绩和评分规则生成小分拆分建议。生成结果应由教师根据实际教学情况审核确认后使用。
        </p>
      </div>

      <div className="step-actions">
        <button className="btn btn-outline" onClick={onBack}>← 返回上一步</button>
      </div>
    </div>
  );
};

export default Step4Results;
