import React, { useState, useCallback } from 'react';
import type { Student } from '../types';
import { parsePastedData } from '../utils/parser';
import { samplePasteText } from '../data/samples';
import NumericInput from './NumericInput';

interface Props {
  students: Student[];
  onStudentsChange: (students: Student[]) => void;
  onNext: () => void;
}

const Step1Import: React.FC<Props> = ({ students, onStudentsChange, onNext }) => {
  const [pasteText, setPasteText] = useState('');
  const [message, setMessage] = useState('');

  // 处理粘贴解析
  const handleParse = useCallback(() => {
    if (!pasteText.trim()) {
      setMessage('请先粘贴表格数据');
      return;
    }
    const { students: parsed } = parsePastedData(pasteText);
    if (parsed.length === 0) {
      setMessage('未能识别出学生数据，请检查格式（需要包含姓名和总分）');
      return;
    }
    onStudentsChange(parsed);
    setMessage(`成功识别 ${parsed.length} 名学生`);
  }, [pasteText, onStudentsChange]);

  // 加载示例数据
  const handleLoadSample = useCallback(() => {
    setPasteText(samplePasteText);
    const { students: parsed } = parsePastedData(samplePasteText);
    onStudentsChange(parsed);
    setMessage(`已加载 ${parsed.length} 名示例学生`);
  }, [onStudentsChange]);

  // 编辑学生文本字段
  const handleCellEdit = useCallback((row: number, field: keyof Student, value: string) => {
    const updated = [...students];
    (updated[row] as any)[field] = value;
    onStudentsChange(updated);
  }, [students, onStudentsChange]);

  // 编辑学生总分（数字）
  const handleScoreEdit = useCallback((row: number, value: number) => {
    const updated = [...students];
    updated[row] = { ...updated[row], totalScore: value };
    onStudentsChange(updated);
  }, [students, onStudentsChange]);

  // 删除学生
  const handleDelete = useCallback((row: number) => {
    const updated = students.filter((_, i) => i !== row);
    onStudentsChange(updated);
  }, [students, onStudentsChange]);

  // 添加空行
  const handleAddRow = useCallback(() => {
    onStudentsChange([
      ...students,
      { id: `student_${Date.now()}`, studentId: '', name: '', totalScore: 0 },
    ]);
  }, [students, onStudentsChange]);

  return (
    <div className="step">
      <h2>步骤 1：导入学生总成绩</h2>

      <div className="import-section">
        <h3>从 Excel 复制表格粘贴</h3>
        <textarea
          className="paste-area"
          value={pasteText}
          onChange={e => setPasteText(e.target.value)}
          placeholder="从 Excel 复制姓名和总分列，粘贴到这里...&#10;例如：&#10;姓名  总分&#10;张三  86&#10;李四  92"
          rows={8}
        />
        <div className="btn-row">
          <button className="btn btn-primary" onClick={handleParse}>解析数据</button>
          <button className="btn btn-outline" onClick={handleLoadSample}>加载示例数据</button>
        </div>
      </div>

      {message && <div className="message">{message}</div>}

      {students.length > 0 && (
        <div className="student-table-container">
          <h3>学生列表（可编辑）</h3>
          <table className="student-table">
            <thead>
              <tr>
                <th>序号</th>
                <th>学号</th>
                <th>姓名</th>
                <th>总分</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s, i) => (
                <tr key={s.id}>
                  <td>{i + 1}</td>
                  <td>
                    <input
                      type="text"
                      value={s.studentId || ''}
                      onChange={e => handleCellEdit(i, 'studentId', e.target.value)}
                      className="cell-input"
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      value={s.name}
                      onChange={e => handleCellEdit(i, 'name', e.target.value)}
                      className="cell-input"
                    />
                  </td>
                  <td>
                    <NumericInput
                      value={s.totalScore}
                      onChange={v => handleScoreEdit(i, v)}
                      className="cell-input score-input"
                      integer
                      min={0}
                    />
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(i)}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="btn-row">
            <button className="btn btn-outline btn-sm" onClick={handleAddRow}>添加学生</button>
            <span className="student-count">共 {students.length} 名学生</span>
          </div>
        </div>
      )}

      {students.length > 0 && (
        <div className="step-actions">
          <button className="btn btn-primary btn-lg" onClick={onNext}>
            下一步：设置规则 →
          </button>
        </div>
      )}
    </div>
  );
};

export default Step1Import;
