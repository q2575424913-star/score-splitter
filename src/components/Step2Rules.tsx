import React, { useCallback } from 'react';
import type { ScoreComponent } from '../types';
import { sampleAdditiveComponents, sampleWeightedComponents } from '../data/samples';
import NumericInput from './NumericInput';

interface Props {
  components: ScoreComponent[];
  onComponentsChange: (components: ScoreComponent[]) => void;
  totalFullScore: number;
  onTotalFullScoreChange: (score: number) => void;
  onBack: () => void;
  onNext: () => void;
}

let idCounter = Date.now();
function genId(): string {
  return `comp_${idCounter++}`;
}

const Step2Rules: React.FC<Props> = ({
  components, onComponentsChange,
  totalFullScore, onTotalFullScoreChange,
  onBack, onNext,
}) => {
  // 更新名称
  const updateName = useCallback((index: number, name: string) => {
    const updated = [...components];
    updated[index] = { ...updated[index], name };
    onComponentsChange(updated);
  }, [components, onComponentsChange]);

  // 更新满分（整数）
  const updateMaxScore = useCallback((index: number, value: number) => {
    const updated = [...components];
    updated[index] = { ...updated[index], maxScore: value };
    onComponentsChange(updated);
  }, [components, onComponentsChange]);

  // 更新比例（权重小数）
  const updateRatio = useCallback((index: number, ratio: number) => {
    const updated = [...components];
    updated[index] = { ...updated[index], ratio };
    onComponentsChange(updated);
  }, [components, onComponentsChange]);

  // 添加小分项
  const addComponent = useCallback(() => {
    const newComp: ScoreComponent = {
      id: genId(),
      name: `小分项 ${components.length + 1}`,
      maxScore: 100,
      ratio: 1,
    };
    onComponentsChange([...components, newComp]);
  }, [components, onComponentsChange]);

  // 删除小分项
  const removeComponent = useCallback((index: number) => {
    if (components.length <= 1) return;
    onComponentsChange(components.filter((_, i) => i !== index));
  }, [components, onComponentsChange]);

  // 加载普通相加示例
  const loadAdditiveSample = useCallback(() => {
    onComponentsChange(sampleAdditiveComponents.map(c => ({ ...c, id: genId() })));
  }, [onComponentsChange]);

  // 加载折算比例示例
  const loadWeightedSample = useCallback(() => {
    onComponentsChange(sampleWeightedComponents.map(c => ({ ...c, id: genId() })));
  }, [onComponentsChange]);

  // 合法性检查：Σ(maxScore × ratio) 应等于 totalFullScore
  const maxContribSum = components.reduce((s, c) => s + c.maxScore * c.ratio, 0);
  const roundedContribSum = Math.round(maxContribSum * 100) / 100;
  const isRuleValid = Math.abs(maxContribSum - totalFullScore) <= 0.01;
  const validationMessage = isRuleValid
    ? `当前小分最大贡献合计：${roundedContribSum} / 总分满分：${totalFullScore} ✅`
    : `当前小分最大贡献合计：${roundedContribSum} / 总分满分：${totalFullScore} ⚠️ 不等于满分，请检查各项满分和比例`;

  return (
    <div className="step">
      <h2>步骤 2：设置小分规则</h2>

      <div className="rule-section">
        <div className="form-row">
          <label className="form-label">
            总分满分：
            <NumericInput
              value={totalFullScore}
              onChange={onTotalFullScoreChange}
              className="form-input narrow"
              integer
              min={1}
            />
          </label>
        </div>

        <div className="formula-hint">
          <strong>公式：</strong>总分 = Σ（小分 × 比例）
          <br />
          <small>💡 如果只是普通相加，请把每项比例设为 1。比例可以是小数（如 0.5、1.5、2）。</small>
        </div>

        <div className="components-header">
          <h3>小分项列表</h3>
          <div className="btn-row">
            <button className="btn btn-outline btn-sm" onClick={addComponent}>+ 添加小分项</button>
            <button className="btn btn-outline btn-sm" onClick={loadAdditiveSample}>📋 普通相加示例</button>
            <button className="btn btn-outline btn-sm" onClick={loadWeightedSample}>📋 折算比例示例</button>
          </div>
        </div>

        <div className="components-table-wrap">
          <table className="components-table">
            <thead>
              <tr>
                <th>名称</th>
                <th>满分</th>
                <th>比例</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {components.map((comp, i) => (
                <tr key={comp.id}>
                  <td>
                    <input
                      type="text"
                      value={comp.name}
                      onChange={e => updateName(i, e.target.value)}
                      className="cell-input"
                    />
                  </td>
                  <td>
                    <NumericInput
                      value={comp.maxScore}
                      onChange={v => updateMaxScore(i, v)}
                      className="cell-input narrow-input"
                      integer
                      min={1}
                    />
                  </td>
                  <td>
                    <NumericInput
                      value={comp.ratio}
                      onChange={v => updateRatio(i, v)}
                      className="cell-input narrow-input"
                      min={0.01}
                      title="权重比例，最大贡献 = 满分 × 比例"
                    />
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => removeComponent(i)}
                      disabled={components.length <= 1}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={`validation-msg ${isRuleValid ? 'valid' : 'invalid'}`}>
          {validationMessage}
        </div>
      </div>

      <div className="step-actions">
        <button className="btn btn-outline" onClick={onBack}>← 上一步</button>
        <button className="btn btn-primary btn-lg" onClick={onNext}>
          下一步：生成设置 →
        </button>
      </div>
    </div>
  );
};

export default Step2Rules;
