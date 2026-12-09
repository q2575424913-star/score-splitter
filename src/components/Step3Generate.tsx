import React, { useState, useCallback } from 'react';
import type { GenStyle } from '../types';

interface Props {
  style: GenStyle;
  onStyleChange: (s: GenStyle) => void;
  tolerance: number;
  onToleranceChange: (t: number) => void;
  roundTotal: boolean;
  onRoundTotalChange: (roundTotal: boolean) => void;
  seed: string;
  onSeedChange: (s: string) => void;
  onGenerate: () => void;
  onBack: () => void;
  hasResults: boolean;
  onNext: () => void;
}

const Step3Generate: React.FC<Props> = ({
  style, onStyleChange,
  tolerance, onToleranceChange,
  roundTotal, onRoundTotalChange,
  seed, onSeedChange,
  onGenerate, onBack, hasResults, onNext,
}) => {
  const [seedInput, setSeedInput] = useState(seed);

  const handleGenerate = useCallback(() => {
    // 如果用户输入了种子，传递它
    const seedNum = seedInput.trim() ? parseInt(seedInput, 10) : undefined;
    if (seedInput.trim() && (isNaN(seedNum as number) || (seedNum as number) < 0)) {
      // 无效种子，用 undefined
      onSeedChange('');
    } else {
      onSeedChange(seedInput.trim());
    }
    onGenerate();
  }, [seedInput, onSeedChange, onGenerate]);

  const handleRandomSeed = useCallback(() => {
    const randomSeed = Math.floor(Math.random() * 2147483647).toString();
    setSeedInput(randomSeed);
    onSeedChange(randomSeed);
  }, [onSeedChange]);

  // 默认种子设置提示
  const seedIsSet = seedInput.trim().length > 0;

  return (
    <div className="step">
      <h2>步骤 3：生成设置</h2>

      <div className="generate-settings">
        <div className="form-row">
          <label className="form-label">生成风格：</label>
          <div className="radio-group">
            <label className="radio-label">
              <input
                type="radio"
                value="balanced"
                checked={style === 'balanced'}
                onChange={() => onStyleChange('balanced')}
              />
              平均模式
              <span className="radio-desc">各项得分率尽量接近，避免极端</span>
            </label>
            <label className="radio-label">
              <input
                type="radio"
                value="varied"
                checked={style === 'varied'}
                onChange={() => onStyleChange('varied')}
              />
              差异模式
              <span className="radio-desc">允许一定差异，更自然多样</span>
            </label>
          </div>
        </div>

        <div className="form-row">
          <label className="form-label">
            加权总分是否四舍五入：
            <select
              value={roundTotal ? 'round' : 'exact'}
              onChange={e => onRoundTotalChange(e.target.value === 'round')}
              className="form-select"
            >
              <option value="round">是，四舍五入到整数</option>
              <option value="exact">否，要求加权总分精确匹配</option>
            </select>
          </label>
        </div>

        <div className="form-row">
          <label className="form-label">
            误差容忍度：
            <select
              value={roundTotal ? tolerance : 0}
              disabled={!roundTotal}
              onChange={e => onToleranceChange(parseInt(e.target.value))}
              className="form-select"
            >
              <option value={0}>0 分（严格要求完全匹配）</option>
              <option value={1}>1 分（允许 1 分误差）</option>
            </select>
          </label>
          <span className="hint">
            {roundTotal
              ? '如果无法完全匹配，可放宽到 1 分误差。生成结果中的误差会被标记提醒。'
              : '精确匹配模式的容忍度为 0 分。未找到精确匹配的成绩会标记警告。'}
          </span>
        </div>

        <div className="form-row">
          <label className="form-label">
            随机种子（可选）：
            <input
              type="text"
              value={seedInput}
              onChange={e => setSeedInput(e.target.value)}
              className="form-input narrow"
              placeholder="留空则随机生成"
            />
          </label>
          <button className="btn btn-outline btn-sm" onClick={handleRandomSeed}>
            随机生成种子
          </button>
          <span className="hint">
            {seedIsSet
              ? '输入相同种子可复现生成结果。'
              : '留空则每次生成结果不同。输入数字可复现结果。'}
          </span>
        </div>

        <div className="generate-btn-area">
          <button className="btn btn-primary btn-xl" onClick={handleGenerate}>
            🎲 生成小分
          </button>
        </div>

        {hasResults && (
          <div className="regenerate-hint">
            <p>已生成结果。您可以点击"重新生成"来获得不同的分配方案。</p>
          </div>
        )}
      </div>

      <div className="step-actions">
        <button className="btn btn-outline" onClick={onBack}>← 上一步</button>
        {hasResults && (
          <button className="btn btn-primary btn-lg" onClick={onNext}>
            查看结果 →
          </button>
        )}
      </div>
    </div>
  );
};

export default Step3Generate;
